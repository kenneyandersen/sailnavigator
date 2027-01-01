import * as THREE from 'three';
import { BOATS } from './config.js';
import { MAPS } from './maps.js';
import { generateTerrain, findStart } from './terrain.js';
import { tssAt, tssRemark } from './marks.js';
import { placeMarks, placeLandmarks, placeBeacons, placeSectorLights, updateAreas, updateWrongSide, nearest, activeLeadingLine, leadingStatus } from './marks.js';
import { Boat, rescuePosition } from './boat.js';
import { createInput } from './input.js';
import { createHud } from './hud.js';
import { initI18n, toggleLang, onLangChange, t, formatNumber } from './i18n.js';
import { buildTerrainMesh, buildRain, buildWater, buildBoatModel, buildMarkModel, buildLandmarkModel, buildBeaconModel, buildSectorLightModel, buildShipModel, buildSailboatModel, buildBridgeModel, buildHarbourModel, buildSkyDome, buildWreckModel, UNLIT_DAYMARKS } from './scene.js';
import { createNight } from './night.js';
import { sectorColour } from './lights.js';
import { buildScenery } from './scenery.js';
import { createSound } from './sound.js';
import { buildChartRaster, buildSoundings, setChartTextScale } from './chart.js';
import { createChartView, createMinimap, printChart } from './chart-ui.js';
import { createInfoPanel, shortName, leadingItem, encounterItem } from './info.js';
import { courseSchema, compassFromTrue, deviationForCompass, norm360, toLatLon, fromLatLon, degMin } from './nav.js';
import { createSchemaPanel } from './schema-ui.js';
import { createPejling } from './pejling.js';
import { createPlotting } from './plotting.js';
import { createTraffic } from './traffic.js';
import { createBridge } from './bridge.js';
import { assess } from './colregs.js';
import { distToPolyline } from './terrain.js';
import { findTask, TASKS } from './tasks.js';
import { getLang } from './i18n.js';
import { createWeather, PACE, cloudMix, SKIES } from './weather.js';
import { buildClouds } from './clouds.js';
import { drawWeatherMap } from './weathermap.js';
import { createToolbar, icon } from './toolbar.js';
import { createMainMenu } from './mainmenu.js';
import { createCurrentField } from './current.js';
import { harbourAt, harbourCell, WALL } from './harbour.js';
import { waveAmp, waveField, floatPose } from './waves.js';

const params = new URLSearchParams(location.search);
// ?lesson=<id> opens a lesson (js/lessons.js) on the lesson map, a small world of its own.
// What only lessons use is loaded only then; index.html asks for the same files early.
const lessonCode = params.get('lesson')
  ? Object.assign({}, ...await Promise.all([import('./lessons.js'), import('./lesson-world.js'), import('./lesson-coast.js'), import('./lesson-ships.js'), import('./lesson.js'), import('./mark-picture.js'), import('./binoculars.js'), import('./distress.js')]))
  : null;
let lessonData = lessonCode?.findLesson(params.get('lesson')) || null;
const onCoast = lessonData && lessonCode.LESSON_TITLES[lessonData.lesson].map === 'coast'; // the second lesson map
// ?map=<id>: free sailing on another map than the main one (js/maps.js).
const mapId = !lessonData && Object.hasOwn(MAPS, params.get('map') || '') ? params.get('map') : 'main';
const map = lessonData ? { world: onCoast ? lessonCode.COAST_WORLD : lessonCode.LESSON_WORLD, features: onCoast ? lessonCode.COAST_FEATURES : lessonCode.LESSON_FEATURES } : await MAPS[mapId]();
const { world } = map;
const seed = (!lessonData && mapId === 'main' && Number.parseInt(params.get('seed'), 10)) || world.seed;
// It changes when the student sails on into the next part.
// What a lesson shows on the screen ('compass', 'minimap' ...); everything outside a lesson.
const shows = (id) => !lessonData || lessonData.show.includes(id);
initI18n(params.get('lang'));

// ---------- World ----------
// The hand-placed features belong to the default seed; another seed gives a map without them.
// Anything but the language in the address asks for something particular: then the main menu is skipped.
const hasStartParams = [...params.keys()].some((k) => k !== 'lang' && k !== 'debug');
// ?debug=1: diagnostics for development (js/debug.js). It stays on when the page loads again.
const debugOn = params.get('debug') === '1';
let debug = null;
function loadPage(q) {
  if (debugOn) q.set('debug', '1');
  location.search = q.toString();
}
// The clock for remarks, signals etc. (ms): real time, plus what the diagnostics have skipped.
let skippedMs = 0;
const gameNow = () => performance.now() + skippedMs;
const features = seed === world.seed ? map.features : null;
const terrain = generateTerrain({ ...world, seed, features });
const marks = features ? placeMarks(terrain, features) : [];
// Mole lights stand where js/harbour.js puts them (on the head of each mole), so they are not moved.
const landmarks = features ? [...placeLandmarks(terrain, features.landmarks), ...terrain.harbours.flatMap((h) => h.lights)] : [];
const { beacons, lines: leadingLines } = features ? placeBeacons(terrain, features) : { beacons: [], lines: [] };
const areas = features?.areas || [];
const sectorLights = features ? placeSectorLights(terrain, features) : [];
const traffic = lessonData ? lessonCode.createLessonShips() : createTraffic(features?.traffic || []);
if (lessonData) traffic.show([lessonData.id]);
const tss = features?.tss || [];
const bridges = (features?.bridges || []).map(createBridge);
// ?task=<id> opens an exercise from js/tasks.js; it sets the start and some settings for this visit.
const task = features && !lessonData && mapId === 'main' ? findTask(params.get('task')) : null;
// ?place=<id> starts free sailing at one of the viewpoints in js/world-data.js.
const place = features?.viewpoints.find((v) => v.id === params.get('place')) || null;
// ?start=x,z,heading overrides the start (used for links to exercises and for testing).
const startParam = (params.get('start') || '').split(',').map(Number);
const start = startParam.length === 3 && startParam.every(Number.isFinite)
  ? { x: startParam[0], z: startParam[1], heading: startParam[2] }
  : lessonData?.start || task?.start || place || features?.start || findStart(terrain);

// ---------- Settings kept between visits ----------
const SETTINGS_KEY = 'sailnavigator.settings';
const settings = {
  markInfo: true,
  minimap: 'north',
  variation: 4, // degrees, East +
  timeFlows: true,
  timeSpeed: 1, // 1 = real time; 10 or 60 = faster
  nightLight: 2, // how light the night is on this screen, 0–4 (NIGHT_LEVELS in js/night.js)
  windFrom: 270, // degrees the wind comes from
  windMs: 0, // m/s
  currentTo: 90, // degrees the current sets towards
  currentKn: 0, // knots
  bestik: false,
  schemaShow: true,
  schemaDir: 'chartToCompass', // or 'compassToChart'
  boat: 'motorboat', // or 'sailboat'
  seeBottom: true, // the bottom shows through the water
  bearingSelfCalc: false, // the student works out Pejl.rv; the answer comes with facit
  showCurrent: true, // current arrows on the chart and minimap
  showWind: true, // wind arrows on the chart and minimap
  currentMode: 'water', // 'water': follows the water (narrow sounds, bays); 'uniform': the same everywhere
  fog: 'none', // 'none', 'light' or 'thick'
  rain: 'none', // 'none', 'light' or 'heavy' (fixed weather)
  sky: 'cloudy', // fixed weather: 'sun', 'cloudy', 'overcast' or 'storm' (see SKIES in weather.js)
  weather: 'static', // 'static': wind, fog and rain as set; 'dynamic': lows with fronts pass over
  sound: false,
  textSize: 1, // 1, 1.2 or 1.4
};
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch { /* ignore */ }
// Older saved settings had one switch for both arrows.
if (settings.showFlow === false) { settings.showCurrent = false; settings.showWind = false; }
delete settings.showFlow;
// The night used to have three fixed levels.
if (settings.nightLevel) { settings.nightLight = { darkest: 0, darker: 1 }[settings.nightLevel] ?? 2; delete settings.nightLevel; }
settings.nightLight = Math.min(4, Math.max(0, Number(settings.nightLight) || 0));
// A lesson starts from calm, clear weather (at noon, or in the dark with `night`), whatever the student has set for free sailing
// (saveSettings does nothing in a lesson, so those settings are still there afterwards).
if (lessonData) {
  Object.assign(settings, {
    timeFlows: false, timeSpeed: 1, windMs: 0, currentKn: 0, bestik: false, seeBottom: true, minimap: 'north',
    variation: 4, // the lessons count with it in their texts
    fog: 'none', rain: 'none', sky: 'sun', weather: 'static',
    currentMode: 'uniform',
  });
}
// ?mv=3W or ?mv=4E sets the variation for this visit (for links to exercises).
const mvParam = /^(\d{1,2}(?:\.\d)?)([EeØøWwVv])$/.exec(params.get('mv') || '');
if (mvParam && !lessonData) settings.variation = Number(mvParam[1]) * (/[WwVv]/.test(mvParam[2]) ? -1 : 1);
// A task's own settings apply for this visit (they are saved only if the student saves Settings).
if (task) {
  const m = /^(\d{1,2}(?:\.\d)?)([EeØøWwVv])$/.exec(task.mv || '');
  if (m) settings.variation = Number(m[1]) * (/[WwVv]/.test(m[2]) ? -1 : 1);
  if (task.bestik !== undefined) settings.bestik = task.bestik;
  if (task.timeFlows !== undefined) settings.timeFlows = task.timeFlows;
  if (task.fog) settings.fog = task.fog;
  if (task.weather) settings.weather = task.weather;
  if (task.current) settings.currentMode = task.currentMode || 'uniform';
  if (task.rain) settings.rain = task.rain;
  if (task.sky) settings.sky = task.sky;
}
// Wind and current from a task or the address: ?wind=270/8 (from, m/s) and ?current=90/1.5 (towards, knots).
function readPair(text) {
  const m = /^(\d{1,3}(?:\.\d+)?)\/(\d{1,2}(?:\.\d+)?)$/.exec(String(text || ''));
  return m ? [Number(m[1]) % 360, Number(m[2])] : null;
}
for (const [wind, current] of [[task?.wind, task?.current], [params.get('wind'), params.get('current')]]) {
  const w = readPair(wind);
  if (w) [settings.windFrom, settings.windMs] = w;
  const c = readPair(current);
  if (c) [settings.currentTo, settings.currentKn] = c;
}
// What the steering compass shows: st.K.dv, or st.K.mv in a lesson that has not come to deviation yet.
const compassNow = () => (lessonData?.compass === 'mv' ? norm360(boat.heading - settings.variation) : compassFromTrue(boat.heading, settings.variation));
// The wind this moment: as set in Settings, or from the dynamic weather (with small gusts).
const weather = createWeather(seed);
// Weather time in hours (runs PACE times faster than the clock). It starts before a warm front.
let weatherT = Number.isFinite(Number(params.get('wxt'))) && params.get('wxt') !== null ? Number(params.get('wxt')) : -22;
let wx = null;
const windNow = { from: settings.windFrom, ms: settings.windMs };
function updateWeather(elapsedS) {
  if (settings.weather === 'dynamic') {
    wx = weather.at(weatherT);
    const gust = 1 + 0.1 * Math.sin(elapsedS * 0.21) + 0.06 * Math.sin(elapsedS * 0.53 + 1);
    windNow.from = (wx.windFrom + 4 * Math.sin(elapsedS * 0.13) + 360) % 360;
    windNow.ms = wx.windMs * gust;
  } else {
    wx = null;
    windNow.from = settings.windFrom;
    windNow.ms = settings.windMs;
  }
}
// Current: the setting is the current in open water; with currentMode 'water' it follows the water.
const currentField = features ? createCurrentField(terrain, world.bounds) : null;
const isWater = (x, z) => terrain.depthAt(x, z) > 0.3;
function currentAt(x, z) {
  if (!isWater(x, z)) return { to: settings.currentTo, kn: 0 }; // no current on land
  if (settings.currentMode === 'uniform' || !currentField) return { to: settings.currentTo, kn: settings.currentKn };
  return currentField.at(x, z, settings.currentTo, settings.currentKn);
}
const environment = () => {
  const c = currentAt(boat.x, boat.z);
  return { windFrom: windNow.from, windMs: windNow.ms, currentTo: c.to, currentKn: c.kn };
};
// Which boat: Settings, a task (boat: 'sail') or the address (?boat=sail / ?boat=motor).
const boatWish = lessonData ? lessonData.boat || 'motor' : params.get('boat') || task?.boat;
if (boatWish) settings.boat = /^sail/.test(boatWish) ? 'sailboat' : 'motorboat';
if (!BOATS[settings.boat]) settings.boat = 'motorboat';
// A sailboat needs wind: without any, it gets a moderate breeze for this visit.
if (settings.boat === 'sailboat' && !(settings.windMs > 0)) settings.windMs = 6;
const boat = new Boat(BOATS[settings.boat], start.x, start.z, start.heading);
const isSailboat = boat.spec.kind === 'sail';

// ?fog=light or ?fog=thick
if (['none', 'light', 'thick'].includes(params.get('fog'))) settings.fog = params.get('fog');
// ?weather=dynamic (lows passing) or ?weather=static; ?rain=light or ?rain=heavy
if (['static', 'dynamic'].includes(params.get('weather'))) settings.weather = params.get('weather');
if (['none', 'light', 'heavy'].includes(params.get('rain'))) settings.rain = params.get('rain');
// ?sky=sun, cloudy, overcast or storm
if (SKIES[params.get('sky')]) {
  settings.sky = params.get('sky');
  if (!params.get('weather')) settings.weather = 'static';
  // A storm brings rain and a strong wind, unless the address says otherwise.
  if (settings.sky === 'storm' && !params.get('rain')) settings.rain = 'light';
  if (settings.sky === 'storm' && !params.get('wind') && settings.windMs < 13) settings.windMs = 14;
}
if (!SKIES[settings.sky]) settings.sky = 'cloudy';
// ?bestik=1 starts in bestiksejlads (no GPS); ?bestik=0 turns it off.
if (params.get('bestik') !== null) settings.bestik = params.get('bestik') === '1';

// Solved exercises are remembered in this browser.
const PROGRESS_KEY = 'sailnavigator.progress';
let progress = {};
try { progress = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}'); } catch { /* ignore */ }
function markSolved(id) {
  progress[id] = new Date().toISOString();
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch { /* storage unavailable */ }
}

function saveSettings() {
  if (lessonData) return;
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* storage unavailable */ }
}

function toggleSound() {
  settings.sound = !settings.sound;
  sound.setEnabled(settings.sound);
  if (!lessonData) { saveSettings(); return; }
  keepSetting('sound');
}
// Sound and text size are remembered from a lesson too; the student's other settings stay as they were.
function keepSetting(key) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'), [key]: settings[key] }));
  } catch { /* storage unavailable */ }
}

// Text size: chosen in the main menu or the menu (☰).
function applyTextSize() {
  if (![1, 1.2, 1.4].includes(settings.textSize)) settings.textSize = 1;
  document.documentElement.style.setProperty('--user-ts', settings.textSize);
  setChartTextScale(settings.textSize);
  for (const b of document.querySelectorAll('[data-ts]')) {
    const on = Number(b.dataset.ts) === settings.textSize;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  }
}
for (const b of document.querySelectorAll('[data-ts]')) b.addEventListener('click', () => { settings.textSize = Number(b.dataset.ts); keepSetting('textSize'); applyTextSize(); });
applyTextSize();

// ---------- 3D scene ----------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const SKY = 0xbcd8ea;
const scene = new THREE.Scene();
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 400, 2200);
// Sky dome: blue overhead, the haze colour at the horizon.
const skyDome = buildSkyDome();
scene.add(skyDome);
const ZENITH_DAY = new THREE.Color(0x3f7fc6);
// Clouds; ?clouds=cu, cb, st or ci shows only that kind (for testing).
const clouds = buildClouds(seed);
scene.add(clouds);
const cloudTest = params.get('clouds');
const hemi = new THREE.HemisphereLight(0xe8f4ff, 0x3a5a40, 1.4);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4dd, 1.8);
sun.position.set(-600, 900, -300);
scene.add(sun);

scene.add(buildTerrainMesh(terrain));
const water = buildWater(3500, terrain);
const rain = buildRain();
scene.add(rain);
scene.add(water);
const boatModel = isSailboat ? buildSailboatModel(boat.spec) : buildBoatModel(boat.spec);
boatModel.rotation.order = 'YXZ';
scene.add(boatModel);

// Marks bob on the water; landmarks stand on the ground. Both can be clicked for info.
const pickables = [];
const markModels = marks.map((m, i) => {
  const model = buildMarkModel(m);
  model.position.set(m.x, 0, m.z);
  model.userData = { item: m, phase: i * 1.7 };
  scene.add(model);
  pickables.push(model);
  return model;
});
// Wrecks on the bottom (seen through the water, the mast above it).
for (const s of features?.shoals || []) {
  if (!s.wreck) continue;
  const wreck = buildWreckModel(s.wreck.heading || 0);
  wreck.position.set(s.x, 0, s.z);
  scene.add(wreck);
}
const spinners = [];
for (const lm of landmarks) {
  const { group, spin } = buildLandmarkModel(lm);
  let ground = Infinity;
  for (let a = 0; a < 6; a++) {
    ground = Math.min(ground, terrain.heightAt(lm.x + Math.cos(a) * 5, lm.z + Math.sin(a) * 5));
  }
  group.position.set(lm.x, lm.base ?? Math.max(0.2, ground) - 0.3, lm.z);
  if (lm.base === undefined) group.rotation.y = (lm.x * 0.013 + lm.z * 0.007) % Math.PI;
  if (lm.scale) group.scale.setScalar(lm.scale);
  group.userData = { item: lm };
  scene.add(group);
  pickables.push(group);
  if (spin) spinners.push(spin);
}

// Where each lit object's light sits (beacons and towers stand still; marks bob, see below).
const lightPositions = new Map();

// Båker: the rear beacon's daymark must stand clearly above the front one, seen from the water.
for (const line of leadingLines) {
  // The lowest ground under the base, so the beacon does not hang over a slope.
  const groundAt = (b) => {
    let h = Infinity;
    for (const [dx, dz] of [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) h = Math.min(h, terrain.heightAt(b.x + dx, b.z + dz));
    return Math.max(0.2, h);
  };
  const frontGround = groundAt(line.front);
  const rearGround = groundAt(line.rear);
  const frontPole = 8;
  const rearPole = Math.max(12, frontGround + frontPole + (line.rear.light ? 16 : 7) - rearGround); // ledefyr need a clear gap
  for (const [b, pole, ground] of [[line.front, frontPole, frontGround], [line.rear, rearPole, rearGround]]) {
    const model = buildBeaconModel(b, pole);
    model.position.set(b.x, ground - 0.3, b.z);
    lightPositions.set(b.id, { x: b.x, y: ground - 0.3 + pole + (b.light ? 5 : 0.6), z: b.z }); // a ledefyr's lamp is above the daymark
    model.userData = { item: b };
    scene.add(model);
    pickables.push(model);
  }
}

// Forest and towns, kept clear of landmarks, beacons and towers.
const scenery = buildScenery(terrain, seed, features?.towns || [], [
  ...landmarks.map((l) => ({ x: l.x, z: l.z, r: 22 * (l.scale || 1) })),
  ...beacons.map((b) => ({ x: b.x, z: b.z, r: 14 })),
  // ... and the view along each båkelinje, from the water to the rear beacon.
  ...leadingLines.flatMap(({ front, rear, dir }) => {
    const n = Math.ceil(Math.hypot(rear.x - front.x, rear.z - front.z) / 10) + 4;
    return Array.from({ length: n }, (_, i) => ({ x: rear.x - dir.x * i * 10, z: rear.z - dir.z * i * 10, r: 10 }));
  }),
  ...sectorLights.map((s) => ({ x: s.x, z: s.z, r: 14 })),
  ...bridges.flatMap((b) => [{ x: b.x1, z: b.z, r: 25 }, { x: b.x2, z: b.z, r: 25 }]),
]);
scene.add(scenery);

// Vinkelfyr towers
for (const sl of sectorLights) {
  const ground = Math.max(0.2, terrain.heightAt(sl.x, sl.z));
  const model = buildSectorLightModel();
  model.position.set(sl.x, ground - 0.3, sl.z);
  model.userData = { item: sl };
  scene.add(model);
  pickables.push(model);
  lightPositions.set(sl.id, { x: sl.x, y: ground - 0.3, z: sl.z });
}
for (const lm of landmarks) {
  lightPositions.set(lm.id, { x: lm.x, y: lm.base ?? Math.max(0.2, terrain.heightAt(lm.x, lm.z)) - 0.3, z: lm.z });
}

// Harbours: quays and moles
for (const hb of terrain.harbours) scene.add(buildHarbourModel(hb, WALL));

// Tutorial and lessons: a green column marks the next waypoint. It fades out upwards, so it has no
// hard top edge, and is drawn after the sea and the clouds, which are see-through too and would
// otherwise be painted over it (it then seemed to end in the air at the horizon).
let routeBeam = null;
if (task?.steps || lessonData) {
  const H = 110; // m
  const geometry = new THREE.CylinderGeometry(3, 3, H, 24, 16, true).translate(0, H / 2 - 0.3, 0);
  const pos = geometry.attributes.position;
  const rgba = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) rgba.set([1, 1, 1, (1 - Math.min(1, (pos.getY(i) + 0.3) / H)) ** 1.5], i * 4);
  geometry.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  routeBeam = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color: 0x22c55e, vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, fog: false }),
  );
  routeBeam.renderOrder = 2;
  scene.add(routeBeam);
}

// Bridges
const bridgeModels = bridges.map((b) => {
  const model = buildBridgeModel(b, (x, z) => terrain.heightAt(x, z));
  scene.add(model);
  pickables.push(model);
  return model;
});

// Other vessels: models that can be clicked for info.
const shipModels = traffic.ships.map((s) => {
  const model = buildShipModel(s);
  model.rotation.order = 'YXZ';
  model.userData = { item: s, dayShapes: model.userData.dayShapes, spray: model.userData.spray };
  scene.add(model);
  pickables.push(model);
  return model;
});

// Night: lights on marks (they bob with their buoy), beacons, towers and lighthouses.
const night = createNight({
  scene,
  hemi,
  sun,
  unlitDaymarks: UNLIT_DAYMARKS,
  items: [
    ...markModels.map((model) => ({ item: model.userData.item, getPos: () => model.position })),
    ...[...beacons, ...sectorLights, ...landmarks].map((item) => ({ item, getPos: () => lightPositions.get(item.id) })),
  ],
});
night.addVessel({ model: boatModel, lights: 'power', length: boat.spec.length, beam: boat.spec.beam, getHeading: () => boat.heading, active: () => !boat.isSailing, own: true });
if (isSailboat) night.addVessel({ model: boatModel, lights: 'sail', length: boat.spec.length, beam: boat.spec.beam, getHeading: () => boat.heading, active: () => boat.isSailing, own: true });
traffic.ships.forEach((s, i) => night.addVessel({ model: shipModels[i], lights: s.lights, lanterns: s.lanterns, length: s.length, beam: s.beam, airDraft: s.airDraft, getHeading: () => s.heading }));

// Time of day in hours. ?time=22 starts at 22:00. Time runs at real speed unless Settings says otherwise.
const clockText = (hours) => `${String(Math.floor(hours)).padStart(2, '0')}:${String(Math.floor((hours % 1) * 60)).padStart(2, '0')}`;
// In a lesson the sky stands still, so the time noted on the chart is counted by itself, from 12:00.
let lessonSeconds = 0;
const gameClock = () => clockText(lessonData ? (12 + lessonSeconds / 3600) % 24 : hours);
let hours = params.get('time') !== null && Number.isFinite(Number(params.get('time'))) ? Number(params.get('time')) % 24 : task?.time ?? (lessonData?.night ? 23 : 12);

const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 5000);
let camDistance = 22;
const camPos = new THREE.Vector3();
const camTarget = new THREE.Vector3();

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

canvas.addEventListener('wheel', (e) => {
  camDistance = Math.min(80, Math.max(10, camDistance * (e.deltaY > 0 ? 1.1 : 0.9)));
  e.preventDefault();
}, { passive: false });

// ---------- Interface ----------
const infoPanel = createInfoPanel(document.getElementById('info'));
const remarkEl = document.getElementById('remark');
let remarkUntil = 0;
function showRemark(text, now, ms = 5000) {
  remarkEl.textContent = text;
  remarkEl.classList.remove('hidden');
  remarkUntil = now + ms;
  debug?.remark(text);
}

const helpEl = document.getElementById('help');
const toggleHelp = () => { helpEl.classList.toggle('hidden'); closeMenu(); };
// Menu (☰)
const menuEl = document.getElementById('menu');
function closeMenu() { menuEl.classList.add('hidden'); }
document.getElementById('btn-menu').innerHTML = icon('menu');
document.getElementById('btn-menu-close').innerHTML = icon('close');
for (const el of document.querySelectorAll('.menu-icon[data-icon]')) el.innerHTML = icon(el.dataset.icon);
const openMenu = () => { menuEl.classList.remove('hidden'); menuEl.querySelector('.menu').scrollTop = 0; document.getElementById('btn-resume').focus({ preventScroll: true }); };
document.getElementById('btn-menu').addEventListener('click', openMenu);
document.getElementById('btn-resume').addEventListener('click', closeMenu);
document.getElementById('btn-restart-part').addEventListener('click', () => window.location.reload()); // the address holds the part under way
document.getElementById('btn-parts').addEventListener('click', () => { closeMenu(); mainMenu.open('lesson', lessonData.lesson); });
// The keys belong to the menu while it is open; Escape closes it (or first a dialog on top of it).
window.addEventListener('keydown', (e) => {
  if (menuEl.classList.contains('hidden') || mainMenu?.isOpen) return;
  e.stopPropagation();
  if (e.code !== 'Escape') return;
  const dialog = [...document.querySelectorAll('.overlay:not(.hidden)')].find((d) => d !== menuEl);
  (dialog || menuEl).classList.add('hidden');
}, true);
document.getElementById('btn-menu-close').addEventListener('click', closeMenu);
menuEl.addEventListener('click', (e) => { if (e.target === menuEl) closeMenu(); });
let toolbar = null;
const refreshToolbar = () => toolbar?.refresh();
document.getElementById('btn-help').addEventListener('click', toggleHelp);
document.getElementById('btn-help-close').addEventListener('click', toggleHelp);
document.getElementById('btn-lang').addEventListener('click', toggleLang);

function renderMarkInfoBtn() {
  refreshToolbar();
}
function toggleMarkInfo() {
  settings.markInfo = !settings.markInfo;
  saveSettings();
  if (!settings.markInfo) infoPanel.clear();
  renderMarkInfoBtn();
}

function pick(item) {
  if (settings.markInfo && shows('markInfo')) infoPanel.pin(item, gameNow());
}

// Charts
let chartRaster = null;
let chartSoundings = null;
const chartData = {
  // The map and the depth figures are made the first time a chart is drawn.
  get raster() { return (chartRaster ??= buildChartRaster(terrain, 1.75)); },
  get soundings() { return (chartSoundings ??= buildSoundings(terrain, marks, seed)); },
  marks,
  landmarks,
  harbours: terrain.harbours,
  beacons,
  lines: leadingLines,
  cables: features?.cables || [],
  bridges,
  tss,
  areas,
  sectorLights,
  ships: traffic.ships,
  route: task?.steps ? { points: task.steps, current: 0 } : null,
};
const boatOnChart = () => ({ x: boat.x, z: boat.z, heading: boat.heading });
// In bestiksejlads the boat and its track are hidden until facit is shown.
const boatIfAllowed = () => (plotting && !plotting.boatVisible() ? null : boatOnChart());
const flowOpts = () => (settings.showCurrent || settings.showWind
  ? {
    flow: {
      currentTo: settings.currentTo,
      currentKn: settings.showCurrent ? settings.currentKn : 0,
      currentAt,
      isWater,
      here: { x: boat.x, z: boat.z },
      windFrom: windNow.from,
      windMs: settings.showWind ? windNow.ms : 0,
    },
    flowLabels: {
      wind: t('flowWind', { ms: formatNumber(Math.round(windNow.ms)) }),
      current: t(settings.currentMode === 'uniform' ? 'flowCurrentUniform' : 'flowCurrent', { kn: formatNumber(settings.currentKn, 1) }),
      knots: (kn) => formatNumber(kn, 1),
    },
  }
  : {});
// Latitude and longitude: the made-up area lies at features.geo (or a default in the Kattegat).
const geo = features?.geo || { lat: 56 + 10 / 60, lon: 11.5 };
const comma = () => (getLang() === 'da' ? ',' : '.');
const fmtLat = (lat) => `${degMin(lat, 2, 2, comma())}${lat >= 0 ? t('north') : t('south')}`;
const fmtLon = (lon) => `${degMin(lon, 3, 2, comma())}${lon >= 0 ? t('east') : t('west')}`;
const fmtPos = (x, z) => { const p = toLatLon(x, z, geo); return `${fmtLat(p.lat)} ${fmtLon(p.lon)}`; };
const geoFns = {
  geo,
  toLatLon: (x, z) => toLatLon(x, z, geo),
  fromLatLon: (lat, lon) => fromLatLon(lat, lon, geo),
  fmtLat: (v) => fmtLat(v).replace(/,00'|\.00'/, "'"),
  fmtLon: (v) => fmtLon(v).replace(/,00'|\.00'/, "'"),
};
// The boat is not to be seen on the chart: in bestiksejlads, and where a lesson says so.
let lessonBlind = false;
const blindChart = () => settings.bestik || lessonBlind;
// Where the charts are centred then: the student's own place, but never where a lesson's boat really is.
const chartCentre = () => (lessonBlind ? chartData.userMarks.filter((m) => m.type !== 'wp').at(-1) || features.chartCentre || { x: 0, z: 0 } : plotting && plotting.minimapCentre());
const chartPosEl = document.getElementById('chart-pos');
let cursorPos = null;
function renderChartPos() {
  const parts = [];
  if (!blindChart()) parts.push(`${t('posBoat')}: ${fmtPos(boat.x, boat.z)}`);
  if (cursorPos) parts.push(`${t('posCursor')}: ${fmtPos(cursorPos[0], cursorPos[1])}`);
  chartPosEl.textContent = parts.join('   ');
}
const chartDrawOpts = () => ({
  ...flowOpts(),
  showTrack: !blindChart() || chartData.facitOn,
  trackTo: { x: boat.x, z: boat.z },
  legLabel: (m) => `${String(Math.round(m.course) % 360).padStart(3, '0')}° · ${formatNumber(m.nm, 2)} ${t('unitNm')}`,
  markLabel: (m) => (m.type === 'wp' ? `WP${m.n}` : t('markLabel', { time: m.time, log: formatNumber(m.log, 2) })),
});
let plotting = null;
const chartView = createChartView({
  overlay: document.getElementById('chart'),
  canvas: document.getElementById('chart-canvas'),
  data: chartData,
  getBoat: boatIfAllowed,
  getCentre: chartCentre,
  getSpan: () => (lessonData && shows('chartTools') && ((shows('legs') && features.legSpan) || features.chartSpan)) || null,
  drawOpts: chartDrawOpts,
  geoFns,
  onPointer: (x, z) => { cursorPos = [x, z]; },
  onPick: pick,
  onContext: (x, z, sx, sy) => openChartMenu(x, z, sx, sy),
  onDraw: (ctx, view) => debug?.drawChart(ctx, view),
  onTap: (view, sx, sy) => debug?.chartTap(view, sx, sy),
  onOpenChange: (open) => {
    if (open) infoPanel.clear(); // nearby-mark info is not shown over the chart
    else debug?.chartClosed();
    if (pejling) pejling.chartOpened(open);
    if (plotting) plotting.chartOpened(open);
  },
});
let pejling = null;
document.getElementById('btn-chart-close').addEventListener('click', () => chartView.close());
document.getElementById('btn-chart-centre').addEventListener('click', () => chartView.centreOnBoat());
// Current and wind arrows on/off, straight from the chart.
const flowBtn = document.getElementById('btn-flow');
const windBtn = document.getElementById('btn-flow-wind');
const renderFlowBtn = () => {
  flowBtn.classList.toggle('active', settings.showCurrent);
  flowBtn.setAttribute('aria-pressed', String(settings.showCurrent));
  windBtn.classList.toggle('active', settings.showWind);
  windBtn.setAttribute('aria-pressed', String(settings.showWind));
  refreshToolbar();
};
const toggleCurrentArrows = () => { settings.showCurrent = !settings.showCurrent; saveSettings(); renderFlowBtn(); chartView.render(); };
const toggleWindArrows = () => { settings.showWind = !settings.showWind; saveSettings(); renderFlowBtn(); chartView.render(); };
flowBtn.addEventListener('click', toggleCurrentArrows);
windBtn.addEventListener('click', toggleWindArrows);
renderFlowBtn();
document.getElementById('btn-print').addEventListener('click', () => printChart(chartData, terrain, geoFns, chartDrawOpts()));

const minimap = createMinimap({
  canvas: document.getElementById('minimap-canvas'),
  data: chartData,
  getBoat: boatIfAllowed,
  getCentre: chartCentre,
  getHeading: () => boat.heading,
  drawOpts: () => ({ ...chartDrawOpts(), flowCompact: true }),
  onTap: () => chartView.open(),
});
const minimapBtn = document.getElementById('btn-minimap-mode');
if (settings.minimap === 'course') minimap.toggleMode();
function renderMinimapBtn() {
  minimapBtn.textContent = t(minimap.mode === 'north' ? 'northUp' : 'courseUp');
}
minimapBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  settings.minimap = minimap.toggleMode();
  saveSettings();
  renderMinimapBtn();
});

renderMarkInfoBtn();
renderMinimapBtn();
onLangChange(() => {
  renderMarkInfoBtn();
  renderMinimapBtn();
  infoPanel.refresh();
  chartView.render();
});

let skyFree = false; // in a lesson: may the student choose day or night?
// In a lesson, keys for things it does not show do nothing (mark info, night, bridge, course table, bearings).
if (lessonData) {
  const needs = { KeyI: 'markInfo', KeyK: 'schema', KeyP: 'sight' };
  window.addEventListener('keydown', (e) => {
    if ((e.code === 'KeyB' && !lesson?.mayCallBridge) || (e.code === 'KeyN' && !skyFree) || (needs[e.code] && !shows(needs[e.code]))) e.stopPropagation();
  }, true);
}
const input = createInput({
  throttleEl: document.getElementById('throttle'),
  rudderEl: document.getElementById('rudder'),
  onHelp: toggleHelp,
});
window.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, select, form')) return; // typing in a field
  if (e.code === 'KeyM') chartView.toggle();
  if (e.code === 'KeyI') toggleMarkInfo();
  if (e.code === 'KeyN') toggleDayNight();
  if (e.code === 'KeyB') callBridge();
  if (e.code === 'KeyE') toggleMotor();
  if (e.code === 'KeyT' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggleTurbo();
  if (e.code === 'KeyV' && !e.repeat) toggleWatch();
  if (boat.isSailing && !e.repeat && (e.code === 'KeyW' || e.code === 'ArrowUp')) stepSail(1);
  if (boat.isSailing && !e.repeat && (e.code === 'KeyS' || e.code === 'ArrowDown')) stepSail(-1);
  if (e.code === 'KeyK') document.querySelector('#schema .schema-toggle').click();
  if (e.code === 'Escape') {
    if (chartView.isOpen) chartView.close();
    else infoPanel.clear();
  }
});
const hud = createHud();
const sound = createSound();
sound.setEnabled(settings.sound);
const FOG_GREY = new THREE.Color(0xaab4bc);
const OVERCAST_GREY = new THREE.Color(0x98a4ae);
queueMicrotask(() => renderBoatControls());
const clockEl = document.getElementById('val-clock');
const stopwatchEl = document.getElementById('val-stopwatch');
const stopwatch = { running: false, seconds: 0 };
const swStartBtn = document.getElementById('btn-sw-start');
function renderStopwatch() {
  swStartBtn.textContent = stopwatch.running ? '❚❚' : '▶';
  swStartBtn.title = t(stopwatch.running ? 'swStop' : 'swStart');
}
swStartBtn.addEventListener('click', () => { stopwatch.running = !stopwatch.running; renderStopwatch(); });
document.getElementById('btn-sw-reset').addEventListener('click', () => { stopwatch.seconds = 0; });
onLangChange(renderStopwatch);
renderStopwatch();
const windEl = document.getElementById('val-wind');
const weatherRow = document.getElementById('row-weather');
// Weather map: isobars, lows and fronts; redrawn every second while open.
const wxMapEl = document.getElementById('wxmap');
let wxMapNext = 0;
function renderWeatherMap() {
  if (!wx) return;
  drawWeatherMap(document.getElementById('wxmap-canvas'), weather, weatherT, windNow, { area: t('weatherMapArea'), low: t('weatherMapLow') });
  document.getElementById('wxmap-text').textContent = `${t(`wx.${wx.zone}`)} · ${Math.round(wx.pressure)} hPa · ${t('windValue', { ms: String(Math.round(windNow.ms)), from: String(Math.round(windNow.from / 5) * 5 % 360).padStart(3, '0') })}`;
}
const openWeatherMap = () => { wxMapEl.classList.remove('hidden'); renderWeatherMap(); };
document.getElementById('btn-wxmap-close').addEventListener('click', () => wxMapEl.classList.add('hidden'));
wxMapEl.addEventListener('click', (e) => { if (e.target === wxMapEl) wxMapEl.classList.add('hidden'); });
// The minimap sits just below the instruments, however many rows they show.
{
  const instr = document.getElementById('instruments');
  const place = () => document.documentElement.style.setProperty('--instr-h', `${instr.offsetHeight + 8}px`);
  if (window.ResizeObserver) new ResizeObserver(place).observe(instr);
  place();
}
const pressureEl = document.getElementById('val-pressure');
const weatherEl = document.getElementById('val-weather');
const twaEl = document.getElementById('val-twa');
const twaRow = document.getElementById('row-twa');
twaRow.classList.toggle('hidden', !isSailboat);
// Sailboat: the throttle is the sail; the engine can be started for calm weather or to back off.
const motorBtn = document.getElementById('btn-motor');
motorBtn.classList.toggle('hidden', !isSailboat);
// Sail levels: down, 2nd reef, 1st reef, full. ↑/W sets more sail, ↓/S takes sail in.
const SAIL_LEVELS = [0, 0.5, 0.75, 1];
const sailLabel = () => t({ 0: 'sailDown', 0.5: 'sailReef2', 0.75: 'sailReef1', 1: 'sailFull' }[boat.sail]);
const sailButtons = [...document.querySelectorAll('#sail-buttons button')];
function setSail(level) {
  boat.sail = level;
  renderBoatControls();
}
function stepSail(dir) {
  const i = SAIL_LEVELS.indexOf(boat.sail);
  setSail(SAIL_LEVELS[Math.min(SAIL_LEVELS.length - 1, Math.max(0, i + dir))]);
}
sailButtons.forEach((b) => b.addEventListener('click', () => setSail(Number(b.dataset.level))));
function renderBoatControls() {
  const sailing = boat.isSailing;
  document.querySelector('#throttle .label').textContent = t(sailing ? 'sail' : 'throttle');
  document.querySelector('#throttle .track').classList.toggle('hidden', sailing);
  document.getElementById('sail-buttons').classList.toggle('hidden', !sailing);
  sailButtons.forEach((b) => b.classList.toggle('active', Number(b.dataset.level) === boat.sail));
  motorBtn.textContent = t(boat.motor ? 'motorOn' : 'motorOff');
  motorBtn.setAttribute('aria-pressed', String(boat.motor));
}
function toggleMotor() {
  if (!isSailboat) return;
  boat.motor = !boat.motor;
  input.state.throttle = 0;
  if (boat.motor) boat.sail = 0; // sails down under engine
  else setTurbo(false);
  renderBoatControls();
}
motorBtn.addEventListener('click', toggleMotor);
// Turbo: the same boat, but very fast, to get around the map. It ends by itself at a waypoint.
const normalSpec = boat.spec;
const turboSpec = { ...normalSpec, maxSpeedKn: 80, reverseMaxKn: 25, accelKn: 40, turnRate: 50 };
let cruiseSpec = normalSpec; // slower in a part of a lesson with maxKn
const turboBtn = document.getElementById('btn-turbo');
function setTurbo(wish) {
  const on = wish && !turboBtn.disabled;
  if (on && boat.isSailing) toggleMotor();
  boat.spec = on ? turboSpec : cruiseSpec;
  const max = boat.spec.maxSpeedKn * 0.5144;
  boat.speed = Math.max(-max, Math.min(max, boat.speed)); // back to normal at once, not a long glide
  turboBtn.classList.toggle('active', on);
  turboBtn.setAttribute('aria-pressed', String(on));
  return on;
}
const toggleTurbo = () => setTurbo(boat.spec !== turboSpec);
turboBtn.addEventListener('click', () => { toggleTurbo(); turboBtn.blur(); }); // the keys steer again
onLangChange(renderBoatControls);
const isNight = () => !(hours >= 6 && hours < 18);
function renderDayNight() {
  refreshToolbar();
}
function toggleDayNight() {
  if (lessonData) { lesson.turnSky(); return; } // the lesson turns the sky
  hours = hours >= 6 && hours < 18 ? 22 : 12;
  renderDayNight();
}
onLangChange(renderDayNight);
renderDayNight();
const timeFlowsInput = document.getElementById('set-timeflows');
const schemaEl = document.getElementById('schema');
const schemaPanel = createSchemaPanel(schemaEl, {
  onFlip: () => {
    settings.schemaDir = settings.schemaDir === 'compassToChart' ? 'chartToCompass' : 'compassToChart';
    saveSettings();
  },
});
const renderSchemaShown = () => schemaEl.classList.toggle('hidden', !settings.schemaShow);
renderSchemaShown();
pejling = createPejling({
  boat,
  getVariation: () => settings.variation,
  getSelfCalc: () => !!lessonData || settings.bearingSelfCalc, // in the lessons the student always works out Pejl.rv
  items: [...marks, ...landmarks, ...beacons, ...sectorLights],
  chartView,
  chartData,
});
onLangChange(() => pejling.refresh());
if (params.get('view') === 'sight') pejling.toggle();
// The task panel and its goal.
const taskEl = document.getElementById('task');
let taskDone = false;
let stepIndex = 0;
let lastStepText = '';
function renderTask() {
  if (!task) return;
  const text = task[getLang()] || task.da;
  taskEl.querySelector('.task-title').textContent = text.title;
  taskEl.querySelector('.task-lines').replaceChildren(...text.text.map((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    return li;
  }));
  if (task.steps) {
    const st = task.steps[Math.min(stepIndex, task.steps.length - 1)];
    const lines = taskEl.querySelector('.task-lines');
    const li = document.createElement('li');
    li.className = 'task-step';
    li.textContent = taskDone ? '' : `${t('stepOf', { n: stepIndex + 1, total: task.steps.length })}${lastStepText ? ` · ${lastStepText}` : ''}`;
    if (!taskDone) lines.append(li);
    void st;
  }
  taskEl.querySelector('.task-status').textContent = taskDone ? t(task.steps ? 'tutorialDone' : 'taskDone') : '';
  taskEl.classList.remove('hidden');
}
taskEl.querySelector('.task-toggle').addEventListener('click', () => taskEl.classList.toggle('collapsed'));
// On small screens the task starts folded; tapping the title opens it.
if (window.matchMedia('(max-width: 900px), (max-height: 500px)').matches) taskEl.classList.add('collapsed');
renderTask();
onLangChange(renderTask);

// "Kopiér link": a link to this position and set-up, to send to students.
document.getElementById('btn-copy-link').addEventListener('click', async () => {
  let q = new URLSearchParams();
  if (mapId !== 'main') q.set('map', mapId);
  q.set('start', [Math.round(boat.x), Math.round(boat.z), Math.round(boat.heading)].join(','));
  const v = settings.variation;
  q.set('mv', `${Math.abs(v)}${v < 0 ? 'W' : 'E'}`);
  q.set('time', String(Math.round(hours * 10) / 10));
  if (settings.bestik) q.set('bestik', '1');
  if (isSailboat) q.set('boat', 'sail');
  if (settings.windMs > 0) q.set('wind', `${settings.windFrom}/${settings.windMs}`);
  if (settings.weather === 'dynamic') q.set('weather', 'dynamic');
  else if (settings.sky !== 'cloudy') q.set('sky', settings.sky);
  if (settings.currentKn > 0) q.set('current', `${settings.currentTo}/${settings.currentKn}`);
  q.set('lang', getLang());
  if (lessonData) q = new URLSearchParams({ lesson: lessonData.id, lang: getLang() });
  const url = `${location.origin}${location.pathname}?${q}`;
  const out = document.getElementById('link-out');
  out.value = url;
  out.classList.remove('hidden');
  out.select();
  try { await navigator.clipboard.writeText(url); out.title = t('linkCopied'); } catch { /* the field shows the link to copy by hand */ }
  document.getElementById('link-status').textContent = t('linkCopied');
});

plotting = createPlotting({
  boat,
  chartView,
  chartData,
  getClock: () => gameClock(),
  isBestik: blindChart,
});
if (window.matchMedia('(max-height: 500px)').matches) document.getElementById('schema').classList.add('collapsed');

// Settings: variation (misvisning)
const settingsEl = document.getElementById('settings');
const varInput = document.getElementById('set-variation');
const varDir = document.getElementById('set-variation-dir');
const settingsTabs = [...document.querySelectorAll('#settings .tab')];
function showSettingsTab(id) {
  for (const b of settingsTabs) b.classList.toggle('active', b.dataset.tab === id);
  for (const p of document.querySelectorAll('#settings .tab-page')) p.classList.toggle('active', p.dataset.tab === id);
}
for (const b of settingsTabs) b.addEventListener('click', () => showSettingsTab(b.dataset.tab));
// With changing weather, the fixed wind, fog and rain do not apply: hide them.
const weatherSelect = document.getElementById('set-weather');
const renderWeatherFields = () => {
  for (const el of document.querySelectorAll('#settings .static-only')) el.classList.toggle('hidden', weatherSelect.value === 'dynamic');
};
weatherSelect.addEventListener('change', renderWeatherFields);
let settingsTab = 'nav';
function openSettings(tabId) {
  if (typeof tabId === 'string') settingsTab = tabId;
  showSettingsTab(settingsTab);
  closeMenu();
  varInput.value = Math.abs(settings.variation);
  varDir.value = settings.variation < 0 ? 'W' : 'E';
  timeFlowsInput.checked = settings.timeFlows;
  document.getElementById('set-wind-from').value = settings.windFrom;
  document.getElementById('set-wind-ms').value = settings.windMs;
  document.getElementById('set-current-to').value = settings.currentTo;
  document.getElementById('set-current-kn').value = settings.currentKn;
  document.getElementById('set-current-mode').value = settings.currentMode;
  document.getElementById('set-fog').value = settings.fog;
  document.getElementById('set-rain').value = settings.rain;
  document.getElementById('set-sky').value = settings.sky;
  document.getElementById('set-weather').value = settings.weather;
  renderWeatherFields();
  document.getElementById('set-timespeed').value = String(settings.timeSpeed);
  document.getElementById('set-boat').value = settings.boat;
  document.getElementById('set-selfcalc').checked = settings.bearingSelfCalc;
  document.getElementById('set-schema-dir').value = settings.schemaDir;
  document.getElementById('set-bestik').checked = settings.bestik;
  settingsEl.classList.remove('hidden');
}
document.getElementById('btn-settings').addEventListener('click', () => openSettings());
document.getElementById('row-wind').addEventListener('click', () => openSettings('weather'));
for (const b of settingsTabs) b.addEventListener('click', () => { settingsTab = b.dataset.tab; });
document.getElementById('btn-settings-cancel').addEventListener('click', () => settingsEl.classList.add('hidden'));
document.getElementById('settings-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = Math.min(30, Math.max(0, Number(varInput.value) || 0));
  settings.variation = varDir.value === 'W' ? -v : v;
  settings.timeFlows = timeFlowsInput.checked;
  const num = (id, lo, hi) => Math.min(hi, Math.max(lo, Number(String(document.getElementById(id).value).replace(',', '.')) || 0));
  settings.windFrom = num('set-wind-from', 0, 359);
  settings.windMs = num('set-wind-ms', 0, 30);
  settings.currentTo = num('set-current-to', 0, 359);
  settings.currentKn = num('set-current-kn', 0, 6);
  settings.currentMode = document.getElementById('set-current-mode').value;
  settings.fog = document.getElementById('set-fog').value;
  settings.rain = document.getElementById('set-rain').value;
  settings.sky = document.getElementById('set-sky').value;
  settings.weather = document.getElementById('set-weather').value;
  settings.timeSpeed = Number(document.getElementById('set-timespeed').value) || 1;
  settings.bearingSelfCalc = document.getElementById('set-selfcalc').checked;
  const newBoat = document.getElementById('set-boat').value;
  if (newBoat !== settings.boat) {
    // A new boat starts again from the start position.
    settings.boat = newBoat;
    saveSettings();
    const q = new URLSearchParams(location.search);
    q.delete('boat');
    // Free sailing starts again at the same place; from the main menu, the menu comes back.
    if (!mainMenu?.isOpen && !task && !lessonData && !q.has('start')) q.set('place', lastPlace);
    loadPage(q);
    return;
  }
  settings.schemaDir = document.getElementById('set-schema-dir').value;
  renderSchemaShown();
  settings.bestik = document.getElementById('set-bestik').checked;
  saveSettings();
  settingsEl.classList.add('hidden');
  refreshToolbar();
});

// "Gå til": jump to a place to look at a particular thing.
const gotoEl = document.getElementById('goto');
function renderGoto() {
  const options = [new Option(t('goto'), '')];
  for (const vp of features?.viewpoints || []) options.push(new Option(t(vp.label), vp.id));
  if (features) {
    const group = document.createElement('optgroup');
    group.label = t('tasksGroup');
    for (const tk of TASKS) group.append(new Option(`${progress[tk.id] ? '✓ ' : ''}${tk[getLang()]?.title || tk.da.title}`, `task:${tk.id}`));
    options.push(group);
  }
  gotoEl.replaceChildren(...options);
  gotoEl.classList.toggle('hidden', options.length === 1);
}
gotoEl.addEventListener('change', () => {
  if (gotoEl.value.startsWith('task:')) {
    const q = new URLSearchParams({ task: gotoEl.value.slice(5), lang: getLang() });
    loadPage(q);
    return;
  }
  const vp = (features?.viewpoints || []).find((v) => v.id === gotoEl.value);
  gotoEl.value = '';
  gotoEl.blur();
  closeMenu();
  if (vp) { lastPlace = vp.id; teleport(vp); }
});
renderGoto();
onLangChange(renderGoto);

// Weather picker: one click for a simple kind of weather (fixed), or the changing weather.
// Each choice sets the sky, rain and fog; a storm also brings a strong wind, and the fair choices
// calm a storm's wind again. The details are still in Settings → Weather.
const WEATHER_CHOICES = [
  { id: 'sun', icon: 'sun' },
  { id: 'cloudy', icon: 'cloud' },
  { id: 'overcast', icon: 'overcast' },
  { id: 'storm', icon: 'storm' },
  { id: 'dynamic', icon: 'weatherMap' },
];
const wxPickEl = document.getElementById('wxpick');
const wxPickButtons = document.getElementById('wxpick-buttons');
function renderWeatherPicker() {
  const current = settings.weather === 'dynamic' ? 'dynamic' : settings.sky;
  wxPickButtons.replaceChildren(...WEATHER_CHOICES.map((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn tool wxpick-btn${c.id === current ? ' active' : ''}`;
    b.innerHTML = `${icon(c.icon)}<span></span>`;
    b.querySelector('span').textContent = t(`wx.${c.id}`);
    b.addEventListener('click', () => chooseWeather(c.id));
    return b;
  }));
}
function chooseWeather(id) {
  if (id === 'dynamic') {
    settings.weather = 'dynamic';
  } else {
    settings.weather = 'static';
    settings.sky = id;
    settings.fog = 'none';
    settings.rain = id === 'storm' ? 'light' : 'none';
    if (id === 'storm' && settings.windMs < 13) settings.windMs = 14;
    if (id !== 'storm' && settings.windMs >= 13) settings.windMs = 6;
  }
  saveSettings();
  renderWeatherPicker();
  refreshToolbar();
}
function openWeatherPicker() { renderWeatherPicker(); wxPickEl.classList.remove('hidden'); }
document.getElementById('btn-wxpick-close').addEventListener('click', () => wxPickEl.classList.add('hidden'));
document.getElementById('btn-wxpick-more').addEventListener('click', () => { wxPickEl.classList.add('hidden'); openSettings('weather'); });
wxPickEl.addEventListener('click', (e) => { if (e.target === wxPickEl) wxPickEl.classList.add('hidden'); });
onLangChange(renderWeatherPicker);

// Light at night: a small panel with a slider, so the scene can be seen while it is set.
const nightPanel = document.getElementById('night-panel');
const nightSlider = document.getElementById('night-light');
nightSlider.value = settings.nightLight;
nightSlider.addEventListener('input', () => { settings.nightLight = Number(nightSlider.value); });
nightSlider.addEventListener('change', () => { keepSetting('nightLight'); nightSlider.blur(); }); // the arrow keys steer again
document.getElementById('btn-night-done').addEventListener('click', () => nightPanel.classList.add('hidden'));

// Toolbar: quick switches in the top bar (the most used also on a phone) and in the menu.
toolbar = createToolbar(document.getElementById('toolbar'), document.getElementById('menu-toggles'), [
  { id: 'chart', icon: 'chart', phone: true, label: () => t('tb.chart'), onClick: () => { closeMenu(); chartView.toggle(); } },
  { id: 'weather', icon: 'weather', phone: true, label: () => t('tb.weather'), onClick: () => { closeMenu(); openWeatherPicker(); } },
  { id: 'markInfo', icon: 'markInfo', phone: true, label: () => t('tb.markInfo'), isOn: () => settings.markInfo, onClick: toggleMarkInfo },
  { id: 'night', icon: 'night', phone: !!lessonData, label: () => t('tb.night'), isOn: isNight, visible: () => !lessonData || skyFree, onClick: toggleDayNight },
  { id: 'seeBottom', icon: 'seeBottom', label: () => t('tb.seeBottom'), isOn: () => settings.seeBottom, onClick: () => { settings.seeBottom = !settings.seeBottom; saveSettings(); } },
  { id: 'current', icon: 'current', label: () => t('tb.current'), isOn: () => settings.showCurrent, onClick: toggleCurrentArrows },
  { id: 'wind', icon: 'wind', label: () => t('tb.wind'), isOn: () => settings.showWind, onClick: toggleWindArrows },
  { id: 'schema', icon: 'schema', label: () => t('tb.schema'), isOn: () => settings.schemaShow, onClick: () => { settings.schemaShow = !settings.schemaShow; saveSettings(); renderSchemaShown(); } },
  { id: 'sound', icon: 'sound', iconOff: 'soundOff', phone: !!lessonData, label: () => t('tb.sound'), isOn: () => settings.sound, onClick: toggleSound },
  { id: 'fullscreen', icon: 'fullscreen', menuOnly: !!lessonData, label: () => t('tb.fullscreen'), isOn: () => !!document.fullscreenElement, visible: () => !!document.fullscreenEnabled,
    onClick: () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); } },
  // Last the buttons that come and go, so the others stay where they are.
  { id: 'nightLight', icon: 'sun', phone: !!lessonData, label: () => t('tb.nightLight'), visible: isNight, onClick: () => { closeMenu(); nightPanel.classList.toggle('hidden'); } },
  { id: 'weatherMap', icon: 'weatherMap', phone: true, label: () => t('tb.weatherMap'), visible: () => settings.weather === 'dynamic', onClick: () => { closeMenu(); openWeatherMap(); } },
].filter((b) => !lessonData || ['sound', 'night', 'fullscreen', 'nightLight'].includes(b.id))
  .sort((a, b) => (lessonData ? (b.id === 'sound') - (a.id === 'sound') : 0)));
document.addEventListener('fullscreenchange', refreshToolbar);
onLangChange(refreshToolbar);
if (params.get('view') === 'chart') chartView.open();
if (params.get('view') === 'weather') wxMapEl.classList.remove('hidden'); // drawn once the weather is known
if (params.get('view') === 'wxpick') openWeatherPicker();
if (params.get('view') === 'menu') openMenu();
if (params.get('view') === 'settings') openSettings(params.get('tab') || 'nav');

// ---------- Lesson ----------
// Hides what the part under way does not use.
function showLessonParts() {
  document.body.classList.toggle('card-above', !!lessonData.cardAbove);
  document.body.classList.toggle('only-legs', shows('legs')); // the chart tools for bearings are not used there
  const label = document.querySelector('#compass-wrap .compass-label');
  label.dataset.i18n = lessonData.compass === 'mv' ? 'compassLabelMv' : 'compassLabel'; // follows the language from here on
  label.textContent = t(label.dataset.i18n);
  for (const [id, el] of [['instruments', '#instruments'], ['schema', '#schema'], ['sight', '#btn-sight'], ['sight', '#bearings'], ['compass', '#compass-wrap'], ['minimap', '#minimap'],
    ['chartTools', '.chart-tools'], ['chartTools', '#btn-print'], ['position', '#chart-pos'], ['legs', '#btn-leg']]) {
    document.querySelector(el).classList.toggle('lesson-off', !shows(id));
  }
}
if (lessonData) {
  document.body.classList.add('in-lesson');
  showLessonParts();
  const link = document.querySelector('#btn-copy-link .menu-label');
  link.dataset.i18n = 'lesson.copyLink'; // follows the language from here on
  link.textContent = t('lesson.copyLink');
}
const binoculars = lessonData ? lessonCode.createBinoculars({ renderer, scene, hemi }) : null;
// The student's own boat can smoke too.
const ownShip = { id: 'own', get x() { return boat.x; }, get z() { return boat.z; }, length: boat.spec.length, beam: boat.spec.beam };
const distress = lessonData ? lessonCode.createDistress({ scene, ships: [...traffic.ships, ownShip], models: [...shipModels, boatModel], sound }) : null;
let lessonNight = !!lessonData?.night; // what the lesson last asked for
let skyTurning = false; // night is falling, or day coming
// Aground, or almost at the edge of the map.
// Metres to starboard (+) or port (−) of the middle of that channel, the way the boat is going; null outside it.
function fromMiddle(id, b) {
  const { points, width } = features.channels.find((c) => c.id === id);
  let best = null;
  for (let i = 0; i < points.length - 1; i++) {
    const [[ax, az], [bx, bz]] = [points[i], points[i + 1]];
    const d = distToPolyline(b.x, b.z, [points[i], points[i + 1]]);
    if (best && d >= best.d) continue;
    const l = Math.hypot(bx - ax, bz - az);
    const right = ((b.x - ax) * -(bz - az) + (b.z - az) * (bx - ax)) / l;
    const r = (b.heading * Math.PI) / 180;
    best = { d, off: right * Math.sign((bx - ax) * Math.sin(r) - (bz - az) * Math.cos(r)) };
  }
  return best.d > width / 2 + 5 ? null : best.off;
}
const noRoom = () => boat.grounded || terrain.toEdge(boat.x, boat.z) < 100;
const lesson = lessonData ? lessonCode.createLesson({
  lesson: lessonData,
  picture: lessonCode.createMarkPictures(renderer),
  shipView: (id, aim) => binoculars.look(traffic.ships.find((s) => s.id === id), aim),
  shipName: (id) => traffic.ships.find((s) => s.id === id).name,
  onStudy: (on) => setWatching(on),
  sound,
  // Too close to land or the edge of the map for the meeting: back to where the part began. Returns true then.
  placeShip: (id) => {
    const room = !noRoom() && traffic.hasRoom(id, boat, (x, z) => (terrain.toEdge(x, z) < 60 ? 0 : terrain.depthAt(x, z)));
    if (!room) teleport(lessonData.start);
    traffic.place(id, boat);
    return !room;
  },
  lightClock: (id) => night.clockOf(id, elapsed),
  inView: (at) => {
    const p = new THREE.Vector3(at.x, 4, at.z).project(camera);
    return p.z < 1 && Math.abs(p.x) < 0.95;
  },
  lineBearing: (id) => leadingLines.find((l) => l.id === id).bearing,
  offLine: (id, b) => leadingStatus(leadingLines.find((l) => l.id === id), b.x, b.z).cross,
  pastLine: (id, b) => {
    const l = leadingLines.find((n) => n.id === id);
    return leadingStatus(l, b.x, b.z).along - Math.hypot(l.end.x - l.start.x, l.end.z - l.start.z);
  },
  onWrong: (text) => showRemark(text, gameNow(), 9000),
  getNext: lessonCode.nextPart,
  getNextLesson: lessonCode.nextLesson,
  onLesson: (id) => loadPage(new URLSearchParams({ lesson: id, lang: getLang() })),
  onPart: (part) => {
    lessonData = part;
    showLessonParts();
    pejling.clear();
    chartData.userMarks.length = 0;
    const q = new URLSearchParams(window.location.search); // loading the page again starts this part
    q.set('lesson', part.id);
    window.history.replaceState(null, '', `?${q}`);
  },
  onArrive: () => { remarkEl.classList.add('hidden'); setTurbo(false); pejling.close(); },
  place: (id) => focusItems.get(id),
  moveBoat: teleport,
  markPlace: (fixed) => plotting.markPlace(fixed),
  boatPos: () => fmtPos(boat.x, boat.z),
  stopBoat: () => { boat.speed = 0; boat.groundVel = { x: 0, z: 0 }; input.state.throttle = 0; input.state.rudder = 0; },
  askBridge: (id) => { const b = bridges.find((n) => n.id === id); b.request(b.sideOf(boat.z), gameNow()); },
  onDone: (part) => markSolved(part.id),
  onMenu: () => mainMenu.open('lesson', lessonData.lesson),
  blocked: () => !!document.querySelector('.overlay:not(.hidden)'),
}) : null;

// ---------- Main menu ----------
// Opens at the start, unless the address asks for something particular (a task, a place, a view ...).
// The game is paused while it is open.
let lastPlace = place?.id || features?.viewpoints[0]?.id || 'start';
let underWay = false; // a game has been started, so the menu offers "Fortsæt"
// Its small chart shows the map picked there. Only the one sailed on is loaded, so the others are made when needed.
async function menuMap(id) {
  const m = await MAPS[id]();
  const { viewpoints: places, bridges: b = [], tss: schemes = [], areas: zones = [] } = m.features;
  return {
    places,
    chart() {
      if (!lessonData && id === mapId && features) return chartData;
      const ground = generateTerrain({ ...m.world, features: m.features });
      return { raster: buildChartRaster(ground, 1.75), soundings: [], marks: [], landmarks: [], harbours: ground.harbours, bridges: b.map(createBridge), tss: schemes, areas: zones };
    },
  };
}
const mainMenu = features ? createMainMenu({
  root: document.getElementById('mainmenu'),
  maps: Object.keys(MAPS),
  mapId: lessonData ? 'main' : mapId,
  getMap: menuMap,
  tasks: TASKS,
  loadLessons: () => lessonCode || import('./lessons.js'),
  loadQuiz: async (where) => {
    const { createQuiz } = await import('./quiz.js');
    return createQuiz({ ...where, renderer, play: (p) => sound.play(p), check: debugOn || params.get('view') === 'quizcheck' });
  },
  isSolved: (id) => !!progress[id],
  getBoatKind: () => settings.boat,
  canContinue: () => underWay,
  onTask: (id) => loadPage(new URLSearchParams({ task: id, lang: getLang() })),
  onLesson: (id) => loadPage(new URLSearchParams({ lesson: id, lang: getLang() })),
  onSail: (vp, boatKind, onMap) => {
    // Same boat and no task or special address: just move the boat. Otherwise load the page again.
    if (!hasStartParams && onMap === mapId && boatKind === settings.boat) {
      lastPlace = vp.id;
      teleport(vp);
      mainMenu.close();
      return;
    }
    // Save only the boat: the other settings may belong to the task that is open.
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...saved, boat: boatKind }));
    } catch { /* storage unavailable */ }
    loadPage(new URLSearchParams({ ...(onMap !== 'main' && { map: onMap }), place: vp.id, boat: boatKind === 'sailboat' ? 'sail' : 'motor', lang: getLang() }));
  },
  onOpen: () => {
    closeMenu();
    if (chartView.isOpen) chartView.close();
    if (pejling.state.active) pejling.toggle();
    sound.setEnabled(false);
  },
  onClose: () => {
    underWay = true;
    lookYaw = 0;
    updateCamera(0, true);
    sound.setEnabled(settings.sound);
  },
}) : null;
document.getElementById('btn-mainmenu').classList.toggle('hidden', !mainMenu);
document.getElementById('btn-mainmenu').addEventListener('click', () => { closeMenu(); mainMenu.open(); });
document.getElementById('mm-settings').addEventListener('click', () => openSettings());
for (const id of ['mm-about', 'btn-about-close']) document.getElementById(id).addEventListener('click', () => document.getElementById('about').classList.toggle('hidden'));
document.getElementById('mm-lang').addEventListener('click', toggleLang);

// Click or tap on a mark or landmark in 3D.
const raycaster = new THREE.Raycaster();
let pressAt = null;
canvas.addEventListener('pointerdown', (e) => { pressAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (!pressAt || Math.hypot(e.clientX - pressAt[0], e.clientY - pressAt[1]) > 6) return;
  pressAt = null;
  const r = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(pickables, true)[0];
  if (!hit) return;
  let o = hit.object;
  while (o && !o.userData.item) o = o.parent;
  if (o) pick(o.userData.item);
});

// ---------- Loop ----------
const heaveNow = () => boatModel.userData.ride?.heave ?? 0;
// Camera follows behind the boat and turns with it.
function updateCamera(dt, snap) {
  // lookYaw turns the view around the boat (kig til siden); it is 0 when looking ahead.
  const rad = ((boat.heading + lookYaw) * Math.PI) / 180;
  const fx = Math.sin(rad);
  const fz = -Math.cos(rad);
  // The sailboat's camera sits a little higher and to port, so the mast is not in the middle of the view.
  const side = isSailboat ? 3.5 : 0;
  const lift = isSailboat ? 3 : 0;
  const wantPos = new THREE.Vector3(
    boat.x - fx * camDistance + fz * side,
    camDistance * 0.38 + 2 + lift + heaveNow() * 0.5, // follow the boat half way up and down the waves
    boat.z - fz * camDistance - fx * side,
  );
  const wantTarget = new THREE.Vector3(boat.x + fx * 12, 1 + lift * 0.5 + heaveNow() * 0.7, boat.z + fz * 12);
  const k = snap ? 1 : 1 - Math.exp(-dt * 4);
  camPos.lerp(wantPos, k);
  camTarget.lerp(wantTarget, k);
  camera.position.copy(camPos);
  camera.lookAt(camTarget);
}

// What the lesson is about right now (lesson.focus): the camera turns to it while a card tells about it, and
// while sailing if the eye button is on (watching).
const focusItems = new Map([...marks, ...beacons, ...sectorLights, ...landmarks, ...(lessonData ? traffic.ships : [])].map((i) => [i.id, i]));
const watchBtn = document.getElementById('btn-watch');
let watching = false;
let turnedByFocus = false; // the view was turned here, so it is also turned back
function toggleWatch() {
  if (lesson?.focus && !lesson.paused) setWatching(!watching);
}
function setWatching(on) {
  watching = on;
  lookIdleSince = -Infinity;
  watchBtn.classList.toggle('on', watching);
  watchBtn.setAttribute('aria-pressed', String(watching));
}
watchBtn.addEventListener('click', () => { toggleWatch(); watchBtn.blur(); });
/** The angle from the bow to look in, or null to leave the view as it is. */
function wantedYaw(paused) {
  const f = lesson?.focus;
  const at = typeof f === 'string' ? focusItems.get(f) : f;
  watchBtn.classList.toggle('hidden', !at);
  if (at && (watching || paused)) {
    const rel = (((Math.atan2(at.x - boat.x, boat.z - at.z) * 180) / Math.PI - boat.heading + 540) % 360 + 360) % 360 - 180;
    // On a card the view stays ahead when the thing can be seen from there: then left on the screen is port.
    const seen = (Math.atan(Math.tan(Math.PI / 6) * camera.aspect) * 180 / Math.PI) * 0.65;
    if (watching && !paused) { turnedByFocus = true; return rel; }
    if (Math.abs(rel) > seen) { turnedByFocus = true; return rel; }
  }
  return !paused || turnedByFocus ? 0 : null;
}

// Kig til siden: drag in the 3D view to look around the boat; the view glides back after a while.
let lookYaw = 0;
let lookDrag = null;
let lookIdleSince = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (pejling.state.active) return;
  lookDrag = { id: e.pointerId, x: e.clientX };
});
canvas.addEventListener('pointermove', (e) => {
  if (!lookDrag || lookDrag.id !== e.pointerId) return;
  lookYaw = (((lookYaw + (e.clientX - lookDrag.x) * 0.35) + 540) % 360) - 180;
  lookDrag.x = e.clientX;
  lookIdleSince = gameNow();
});
const endLook = () => { lookDrag = null; lookIdleSince = gameNow(); };
canvas.addEventListener('pointerup', endLook);
canvas.addEventListener('pointercancel', endLook);

const clock = new THREE.Clock();
let elapsed = 0;
const wrongSide = new Set();
let bridgeQuietUntil = 0;
let nearestBridge = null;
const bridgeBtn = document.getElementById('btn-bridge');
function callBridge() {
  if (!nearestBridge) return;
  nearestBridge.request(nearestBridge.sideOf(boat.z), gameNow());
  showRemark(t('bridgeCalled', { name: nearestBridge.name }), gameNow(), 3500);
}
bridgeBtn.addEventListener('click', callBridge);
// "Red mig": after some seconds aground, a tow can pull the boat out to deep water. The track and log
// are kept, so the chart shows where it went wrong.
const rescueBtn = document.getElementById('btn-rescue');
let groundedSince = null;
function rescue() {
  const p = rescuePosition(terrain, boat);
  const now = gameNow();
  if (!p) { showRemark(t('rescueNone'), now, 6000); return; }
  boat.x = p.x;
  boat.z = p.z;
  boat.heading = p.heading;
  boat.speed = 0;
  boat.groundVel = { x: 0, z: 0 };
  boat.grounded = false;
  input.state.throttle = 0;
  input.state.rudder = 0;
  groundedSince = null;
  rescueBtn.classList.add('hidden');
  updateCamera(0, true);
  showRemark(t('rescued'), now, 7000);
}
rescueBtn.addEventListener('click', rescue);
let collisionQuietUntil = 0;
// A large ship in Sydrenden can only navigate in the channel (regel 9).
const narrowChannels = (features?.channels || []).filter((c) => c.lateralMarks !== false);
// Returns 'tss' for a ship following a lane, true in a narrow channel, otherwise false.
const inNarrowChannel = (s) => (tssAt(tss, s.x, s.z)?.lane ? 'tss' : narrowChannels.some((c) => distToPolyline(s.x, s.z, c.points) < c.width / 2 + 25));
let tssRemarkKey = null;
const inAreas = new Set();
updateWrongSide(marks, boat.x, boat.z, wrongSide); // no remark for where the boat starts
updateAreas(areas, boat.x, boat.z, inAreas);
updateCamera(0, true);

// Right click (or a long press) on the chart: "Teleportér hertil" moves the boat there, keeping its
// heading, if the water is deep enough (handy for testing and for the teacher).
const chartCtxEl = document.getElementById('chart-ctx');
let chartCtxAt = null;
function openChartMenu(x, z, sx, sy) {
  if (lessonData && !debug) return; // a student sails the lesson; the teacher can jump with ?debug=1
  chartCtxAt = [x, z];
  debug?.chartMenuAt(x, z);
  chartCtxEl.classList.remove('hidden');
  chartCtxEl.style.left = `${Math.max(0, Math.min(sx, window.innerWidth - chartCtxEl.offsetWidth - 8))}px`;
  chartCtxEl.style.top = `${Math.max(0, Math.min(sy, window.innerHeight - chartCtxEl.offsetHeight - 8))}px`;
}
const closeChartMenu = () => chartCtxEl.classList.add('hidden');
document.getElementById('chart-canvas').addEventListener('pointerdown', closeChartMenu);
document.getElementById('btn-teleport').addEventListener('click', () => {
  closeChartMenu();
  if (!chartCtxAt) return;
  const [x, z] = chartCtxAt;
  if (terrain.depthAt(x, z) < boat.spec.draft + 0.5) {
    // Shown in the chart's banner (the chart stays open to pick another place).
    const banner = document.getElementById('chart-banner');
    const text = t('teleportShallow');
    banner.textContent = text;
    banner.classList.remove('hidden');
    setTimeout(() => { if (banner.textContent === text) banner.classList.add('hidden'); }, 3000);
    return;
  }
  teleport({ x, z, heading: boat.heading });
});

function teleport({ x, z, heading }) {
  boat.x = x;
  boat.z = z;
  boat.heading = heading;
  boat.speed = 0;
  boat.grounded = false;
  input.state.throttle = 0;
  input.state.rudder = 0;
  wrongSide.clear();
  updateWrongSide(marks, boat.x, boat.z, wrongSide);
  inAreas.clear();
  updateAreas(areas, boat.x, boat.z, inAreas);
  remarkEl.classList.add('hidden');
  infoPanel.clear();
  if (chartView.isOpen) chartView.close();
  chartCtxEl.classList.add('hidden');
  if (plotting) plotting.resetTrack();
  updateCamera(0, true);
}

// Harbours: a remark on the way in, and one if the boat goes faster than the limit (over ground) for a
// few seconds. The same harbour does not repeat the speed remark for 20 s.
let inHarbour = null;
let fastSince = null;
let fastQuietUntil = 0;
function updateHarbour(now) {
  const hb = harbourAt(terrain.harbours, boat.x, boat.z);
  if (hb !== inHarbour) {
    if (hb) showRemark(t(hb.kind === 'canal' ? 'canalEnter' : 'harbourEnter', { name: hb.name, kn: formatNumber(hb.speedKn, 0) }), now, 6000);
    inHarbour = hb;
    fastSince = null;
  }
  if (!hb || boat.speedOverGroundKn <= hb.speedKn + 0.4) { fastSince = null; return; }
  fastSince ??= now;
  if (now - fastSince > 3000 && now > fastQuietUntil) {
    showRemark(t('harbourTooFast', { name: hb.name, kn: formatNumber(hb.speedKn, 0), speed: formatNumber(boat.speedOverGroundKn, 1) }), now, 6000);
    fastQuietUntil = now + 20000;
  }
}

// Sound signals from the other vessels (regel 34 and 35). The remark explains the first one heard
// from each kind, and then again after a while, so the student learns what they mean.
const signalRemarkAt = {};
function signalRemark(key, name, now) {
  if (now < (signalRemarkAt[key] || 0)) return;
  signalRemarkAt[key] = now + 90000;
  showRemark(t(key, { name }), now, 6000);
}
function shipSignals(now, fogLevel) {
  for (const s of traffic.ships) {
    if (s.away) { s.nextFogSignal = undefined; s.wasAvoiding = false; continue; }
    const dist = Math.hypot(s.x - boat.x, s.z - boat.z);
    // In sight of each other (not in thick fog), a ship turning to starboard to keep clear gives one
    // short blast (regel 34 a).
    const turning = (s.avoid || 0) > 0 || !!s.meeting?.turning;
    if (turning && !s.wasAvoiding && fogLevel !== 'thick' && dist < 1000) {
      sound.signal('s', dist, s.length);
      if (s.meet) showRemark(t('shipStarboard', { name: s.name }), now, 6000);
      else if (dist < 700) signalRemark('shipStarboard', s.name, now);
    }
    s.wasAvoiding = turning;
    // In fog (nedsat sigtbarhed), at most every 2 minutes: one prolonged blast from a power-driven
    // vessel making way, one prolonged and two short from a sailing vessel (regel 35 a and c).
    if (fogLevel === 'none' || s.silent) { s.nextFogSignal = undefined; continue; }
    s.nextFogSignal ??= now + 3000 + s.phase * 9000;
    if (now > s.nextFogSignal) {
      s.nextFogSignal = now + 120000;
      const pattern = s.fogSignal || (s.sailing ? 'lss' : 'l');
      sound.signal(pattern, dist, s.length);
      if (dist < 1500 && !s.meet) signalRemark(s.sailing ? 'shipFogSail' : 'shipFogPower', s.name, now);
    }
  }
}

let frozen = false; // set by the diagnostics
let framesLeft = 2; // the load screen (index.html) goes when the first picture is on the screen
function frame() {
  if (framesLeft && !--framesLeft) window.loadingDone();
  const dt = Math.min(0.05, clock.getDelta());
  step(frozen ? 0 : dt, true);
  requestAnimationFrame(frame);
}
// One step of the game. draw is false when the diagnostics run it ahead without showing it.
function step(realDt, draw) {
  // Paused behind the main menu: the sea still moves, but boats and clock stand still.
  const inMenu = !!mainMenu?.isOpen;
  const paused = inMenu || !menuEl.classList.contains('hidden') || !!lesson?.paused || !!lesson?.helping; // the menu (☰), or a lesson explains something
  const dt = paused ? 0 : realDt;
  const now = gameNow();
  elapsed += realDt;

  if (settings.timeFlows) {
    const before = hours;
    hours = (hours + (dt * settings.timeSpeed) / 3600) % 24;
    weatherT += (dt * settings.timeSpeed * PACE) / 3600;
    if ((before < 6) !== (hours < 6) || (before < 18) !== (hours < 18)) renderDayNight();
  }
  updateWeather(elapsed);
  input.update(dt, { arrowsForSight: pejling.state.active });
  pejling.update(dt, now);
  boat.throttle = input.state.throttle;
  boat.rudder = input.state.rudder;
  boat.update(dt, terrain, environment());
  // Ran into a quay or mole rather than the bottom: say so.
  if (boat.grounded && boat.hitWall === undefined) {
    const r = (boat.heading * Math.PI) / 180;
    const half = boat.spec.length / 2 + 1;
    boat.hitWall = terrain.harbours.some((hb) => [1, -1].some((s) => harbourCell(hb, boat.x + Math.sin(r) * half * s, boat.z - Math.cos(r) * half * s) === 'wall'));
  } else if (!boat.grounded) boat.hitWall = undefined;
  updateHarbour(now);
  // Aground for 8 s: offer "Red mig".
  if (boat.grounded) groundedSince ??= now;
  else groundedSince = null;
  rescueBtn.classList.toggle('hidden', !(groundedSince !== null && now - groundedSince > 8000));
  if (lesson) {
    if (!paused) lessonSeconds += dt;
    // The ships of the part under way. The one a card tells about sails on while the card is read.
    traffic.show(lesson.partsInSight);
    if (lesson.told) traffic.wake(lesson.told, boat);
    traffic.update(lesson.paused && !inMenu && menuEl.classList.contains('hidden') ? realDt : dt, lesson.paused ? null : boat);
    if (lesson.skyFree !== skyFree) { skyFree = lesson.skyFree; refreshToolbar(); }
    // Night falls, or day comes, in a couple of seconds.
    settings.fog = lesson.fog;
    [settings.currentTo, settings.currentKn] = lesson.drift?.current || [0, 0];
    [settings.windFrom, settings.windMs] = lesson.drift?.wind || [0, 0];
    if (lesson.night !== lessonNight) { lessonNight = lesson.night; skyTurning = true; }
    if (skyTurning) {
      const to = lesson.night ? 23 : 12;
      const wasNight = isNight();
      hours += Math.sign(to - hours) * Math.min(Math.abs(to - hours), realDt * 5);
      if (hours === to) skyTurning = false;
      if (wasNight !== isNight()) renderDayNight();
    }
  } else traffic.update(dt, boat, bridges, now);
  // Bridges: lift the leaf, show the signal, and see whether the boat fits.
  bridges.forEach((b, i) => {
    b.update(dt, now);
    const m = bridgeModels[i].userData;
    m.leaf.rotation.z = (b.angle * 80 * Math.PI) / 180;
    const sig = b.signal();
    const lit = !sig.flashing || Math.floor(elapsed * 1.5) % 2 === 0;
    m.signal.forEach((lamp, j) => lamp.material.color.setHex(j < sig.count && lit ? 0xff2020 : 0x3a0a0a));
    // Which side it came from, so that it does not count as coming the wrong way once it is past the middle.
    if (!b.inOpening(boat.x, boat.z, 8)) b.boatFrom = b.sideOf(boat.z);
    const result = b.check(boat.x, boat.z, boat.spec.airDraft ?? 3.5);
    if (result !== 'ok') {
      boat.speed = Math.min(0, boat.speed);
      boat.groundVel = { x: 0, z: 0 };
      if (now > bridgeQuietUntil) {
        showRemark(t(result === 'hitPier' ? 'bridgeHitPier' : 'bridgeHitSpan', { name: b.name }), now, 5000);
        bridgeQuietUntil = now + 6000;
      }
      // Back out of the bridge line
      const back = b.sideOf(boat.z) === 'north' ? -1 : 1;
      boat.z = b.z + back * 5.2;
    } else if (b.inOpening(boat.x, boat.z, 8) && b.state === 'open' && !b.mayPass(b.boatFrom ?? b.sideOf(boat.z)) && now > bridgeQuietUntil) {
      showRemark(t('bridgeWrongWay', { name: b.name }), now, 4000);
      bridgeQuietUntil = now + 6000;
    }
  });
  // The call button shows when a boat that is too tall for the bridge is near it.
  const nearBridge = bridges.find((b) => (boat.spec.airDraft ?? 3.5) > b.clearance
    && Math.abs(boat.z - b.z) < 500 && boat.x > b.x1 - 100 && boat.x < b.x2 + 100);
  bridgeBtn.classList.toggle('hidden', !nearBridge || (!!lesson && !lesson.mayCallBridge));
  nearestBridge = nearBridge || null;
  // Waves: everything afloat rides on the same waves the water surface is drawn with (js/waves.js).
  // Waves travel with the wind; with no wind a gentle swell from the south-west.
  const waveAmpNow = waveAmp(windNow.ms);
  const windTo = (((windNow.ms > 0.5 ? windNow.from : 225) + 180) * Math.PI) / 180;
  const waveDir = { x: Math.sin(windTo), z: -Math.cos(windTo) };
  const sea = waveField(elapsed, waveAmpNow, waveDir);
  traffic.ships.forEach((s, i) => {
    const model = shipModels[i];
    // Long hulls average out the waves: they hardly pitch.
    const pose = floatPose(sea, s.x, s.z, s.heading, s.length, s.beam);
    model.position.set(s.x, pose.heave, s.z);
    model.rotation.y = (-s.heading * Math.PI) / 180;
    model.rotation.x = pose.pitch;
    if (model.userData.spray) { // it planes: bow up, and white water behind it
      model.rotation.x += 0.05 * Math.min(1, s.speed / 12);
      model.userData.spray.visible = s.speed > 5;
    }
    model.rotation.z = (s.sailing && s.sails !== false ? -0.12 : 0) + pose.roll * 0.6;
    if (s.aground) { model.position.y = 0.5; model.rotation.x = 0.015; model.rotation.z = 0.05; }
    model.visible = !s.away;
    if (model.userData.dayShapes) model.userData.dayShapes.visible = night.lastDark < 0.6; // taken down at sunset
  });
  const hit = traffic.collision(boat, boat.spec.length);
  if (hit && now > collisionQuietUntil) {
    showRemark(t('collision', { name: hit.name }), now, 5000);
    collisionQuietUntil = now + 6000;
  }
  if (hit) boat.speed = Math.min(boat.speed, 0);

  // The boat rides the waves (heave, pitch and roll from the surface under it), the bow lifts with
  // speed and the boat leans into turns. The hull answers with a little lag, as a real hull has mass.
  const speedFrac = boat.speed / (boat.spec.maxSpeedKn * 0.5144);
  const pose = floatPose(sea, boat.x, boat.z, boat.heading, boat.spec.length, boat.spec.beam);
  const ride = boatModel.userData.ride ??= { heave: pose.heave, pitch: pose.pitch, roll: pose.roll };
  const follow = Math.min(1, realDt * 6);
  ride.heave += (pose.heave - ride.heave) * follow;
  ride.pitch += (pose.pitch - ride.pitch) * follow;
  ride.roll += (pose.roll - ride.roll) * follow;
  boatModel.position.set(boat.x, ride.heave, boat.z);
  boatModel.rotation.y = (-boat.heading * Math.PI) / 180;
  boatModel.rotation.x = ride.pitch + speedFrac * 0.06;
  boatModel.rotation.z = ride.roll + (isSailboat
    ? (-boat.heel * Math.PI) / 180
    : -boat.rudder * Math.max(0, speedFrac) * 0.09);
  if (isSailboat) {
    // Sails out to leeward, about half the wind angle; down under motor.
    const sails = boatModel.userData.sails;
    sails.main.visible = sails.jib.visible = boat.isSailing && boat.sail > 0;
    // Reefed: the mainsail is lower (scaled from the boom up) and the jib partly furled.
    const reef = 0.45 + 0.55 * boat.sail;
    sails.main.children[0].scale.y = reef;
    sails.jib.children[0].scale.set(0.5 + 0.5 * boat.sail, 0.6 + 0.4 * boat.sail, 1);
    const angle = (Math.min(85, Math.max(8, boat.twa / 2)) * Math.PI) / 180 * -boat.windSide;
    sails.main.rotation.y += (angle - sails.main.rotation.y) * Math.min(1, dt * 2);
    sails.jib.rotation.y += (angle * 0.8 - sails.jib.rotation.y) * Math.min(1, dt * 2);
  }

  // Buoys rise with the waves and tilt with the slope of the water (only near the camera matters).
  for (const m of markModels) {
    const p = m.userData.phase;
    const near = Math.abs(m.position.x - camera.position.x) < 400 && Math.abs(m.position.z - camera.position.z) < 400;
    const pose = near ? floatPose(sea, m.position.x, m.position.z, 0, 2.4, 2.4) : { heave: 0, pitch: 0, roll: 0 };
    m.position.y = pose.heave;
    m.rotation.x = pose.pitch * 1.2 + Math.sin(elapsed * 1.1 + p) * 0.02;
    m.rotation.z = pose.roll * 1.2 + Math.cos(elapsed * 0.9 + p) * 0.02;
  }
  for (const s of spinners) s.rotation.z -= dt * 0.6;

  // Remarks when passing on the unsafe side of a mark. The water depth alone decides grounding.
  for (const m of updateWrongSide(marks, boat.x, boat.z, wrongSide)) {
    showRemark(t(m.kind === 'isolated' || m.kind === 'wreck' ? 'tooClose' : 'wrongSide', { mark: shortName(m) }), now);
  }
  if (task?.goal && !taskDone && Math.hypot(boat.x - task.goal.x, boat.z - task.goal.z) < task.goal.radius) {
    taskDone = true;
    setTurbo(false);
    markSolved(task.id);
    renderTask();
    showRemark(t('taskDone'), now, 8000);
  }
  // Tutorial: reach each waypoint in turn; its explanation is shown on arrival.
  if (task?.steps && !taskDone) {
    const st = task.steps[stepIndex];
    if (Math.hypot(boat.x - st.x, boat.z - st.z) < st.r) {
      lastStepText = st[getLang()] || st.da;
      stepIndex++;
      setTurbo(false);
      if (stepIndex >= task.steps.length) {
        taskDone = true;
        markSolved(task.id);
        stepIndex = task.steps.length - 1;
      }
      chartData.route.current = taskDone ? -1 : stepIndex;
      taskEl.classList.remove('collapsed');
      renderTask();
      showRemark(taskDone ? t('tutorialDone') : t('stepNext', { n: stepIndex + 1 }), now, 3500);
    }
  }
  if (lesson) {
    // Not while meeting another ship, which could not keep up, or where the lesson counts on a certain speed.
    const noTurbo = lesson.meeting || !!lesson.maxKn;
    if (turboBtn.disabled !== noTurbo) {
      if (noTurbo) setTurbo(false);
      turboBtn.disabled = noTurbo;
    }
    if (cruiseSpec.maxSpeedKn !== (lesson.maxKn || normalSpec.maxSpeedKn)) {
      const old = cruiseSpec;
      cruiseSpec = lesson.maxKn ? { ...normalSpec, maxSpeedKn: lesson.maxKn } : normalSpec;
      if (boat.spec === old) boat.spec = cruiseSpec;
    }
    if (!paused) lesson.update(boat, dt, { compass: compassNow(), meeting: (id) => traffic.meeting(id, boat), noRoom: noRoom(), variation: settings.variation, deviation: deviationForCompass(compassNow()), chartOpen: chartView.isOpen, bearings: pejling.bearings, chart: chartData, fromMiddle, bridge: (id) => bridges.find((b) => b.id === id), tssAt: (x, z) => tssAt(tss, x, z), impeded: traffic.impeded, sectorAt: (id) => sectorColour(sectorLights.find((s) => s.id === id), boat.x, boat.z) });
    lessonBlind = lesson.blind;
    const at = lesson.chartTarget?.hidden ? null : lesson.chartTarget; // hidden: the student finds the way by the båker
    routeBeam.visible = !!at && !at.chartOnly;
    if (at) {
      routeBeam.position.set(at.x, 0, at.z);
      routeBeam.material.color.set(at.part ? 0xfacc15 : 0x22c55e); // yellow: the next part begins there
    }
    chartData.route = at ? { points: [at], current: 0, label: at.part, colour: at.part ? '161, 98, 7' : undefined } : null;
  } else if (routeBeam) {
    const st = task.steps[stepIndex];
    routeBeam.visible = !taskDone;
    routeBeam.position.set(st.x, 0, st.z);
  }
  // Regel 10: going against a lane or into the separation zone gives a remark (once per visit).
  const tr = tssRemark(tss, boat.x, boat.z, boat.courseOverGround ?? boat.heading);
  const trKey = tr ? `${tr.tss.id}:${tr.key}` : null;
  if (trKey && trKey !== tssRemarkKey) showRemark(t(tr.key, { name: tr.tss.name }), now, 6000);
  tssRemarkKey = trKey;
  // Entering a firing range gives a longer warning.
  for (const area of updateAreas(areas, boat.x, boat.z, inAreas)) {
    if (area.type === 'firing') showRemark(t('firing.enter', { name: area.name }), now, 9000);
  }
  if (now > remarkUntil) remarkEl.classList.add('hidden');

  if (settings.markInfo && shows('markInfo') && !chartView.isOpen && !pejling.state.active) {
    // Vigeregler first: an encounter with risk of collision matters more than the nearest mark.
    const encounter = assess(
      {
        x: boat.x,
        z: boat.z,
        course: boat.courseOverGround ?? boat.heading,
        speed: boat.speedOverGroundKn * (1852 / 3600),
        sailing: boat.isSailing,
        windSide: boat.windSide,
      },
      traffic.ships,
      inNarrowChannel,
      windNow.from,
    );
    let item = encounter ? encounterItem(encounter) : nearest(marks, boat.x, boat.z, 70);
    if (!item) {
      const line = activeLeadingLine(leadingLines, boat.x, boat.z);
      if (line) item = leadingItem(line, leadingStatus(line, boat.x, boat.z).cross);
    }
    infoPanel.follow(item, now);
  }

  if (pejling.state.active) {
    // On board, looking along the sight line of the hand compass.
    const yaw = (pejling.state.yaw * Math.PI) / 180;
    camera.position.set(boat.x, 2.6 + heaveNow(), boat.z);
    camera.lookAt(boat.x + Math.sin(yaw) * 100, 2.2 + heaveNow(), boat.z - Math.cos(yaw) * 100);
    if (camera.fov !== pejling.state.fov) { camera.fov = pejling.state.fov; camera.updateProjectionMatrix(); }
    boatModel.visible = false;
  } else {
    if (camera.fov !== 60) { camera.fov = 60; camera.updateProjectionMatrix(); }
    boatModel.visible = true;
    const want = inMenu ? null : wantedYaw(!!lesson?.paused);
    if (want !== null && !lookDrag && now - lookIdleSince > 2500 && (dt > 0 || lesson?.paused)) {
      const left = ((want - lookYaw + 540) % 360 + 360) % 360 - 180; // the short way round
      lookYaw = ((lookYaw + left * (1 - Math.exp(-realDt * 2.5)) + 540) % 360) - 180;
      if (want === 0 && Math.abs(lookYaw) < 0.5) turnedByFocus = false;
    }
    if (inMenu) lookYaw = ((lookYaw + realDt * 3 + 540) % 360) - 180; // a slow look around the boat
    updateCamera(realDt, inMenu);
  }
  // Afdrift and strøm from the boat's courses (BB −, SB +). Only meaningful when moving through the water.
  const signedDiff = (a, b) => Math.round(((b - a + 540) % 360) - 180);
  const moving = Math.abs(boat.speedKn) > 0.5;
  const sejl = boat.courseThroughWater;
  const beh = boat.courseOverGround;
  const leeway = moving && sejl !== null ? signedDiff(boat.heading, sejl) : 0;
  const current = moving && sejl !== null && beh !== null ? signedDiff(sejl, beh) : 0;
  const schema = courseSchema({ trueHeading: boat.heading, variation: settings.variation, leeway, current });
  schemaPanel.update(schema, settings.schemaDir);
  hud.update(now, boat, terrain.depthAt(boat.x, boat.z), input.state, {
    card: compassNow(),
    readout: lessonData?.compass === 'mv' ? schema.stKmv : schema.stKdv,
    topKn: boat.isSailing ? 9 : Math.max(10, boat.spec.maxSpeedKn), // the end of the speedometer's scale
    hideSog: blindChart(),
    sailing: boat.isSailing,
    sailLabel: sailLabel(),
  });
  if (draw && !inMenu && shows('minimap')) minimap.render(now);
  if (draw && chartView.isOpen) {
    chartView.render();
    renderChartPos();
  }
  const waves = water.userData.waves.uniforms;
  waves.uTime.value = elapsed;
  waves.uAmp.value = waveAmpNow;
  waves.uDir.value.set(waveDir.x, waveDir.z);
  waves.uFoam.value = Math.min(1, Math.max(0, (windNow.ms - 7) / 6)); // white caps from about 7 m/s
  const surface = water.userData.surface;
  const snap = surface.userData.snap || 5;
  surface.position.set(Math.round(camera.position.x / snap) * snap, 0, Math.round(camera.position.z / snap) * snap);
  for (const m of surface.children) m.material.opacity = settings.seeBottom ? 0.55 : 0.94;
  // Fog (tåge) and rain: the visible distance shrinks; lights still shine through a little further.
  const fogLevel = wx ? ['none', 'light', 'thick'][wx.fog] : settings.fog;
  const baseRain = wx ? wx.rain : { none: 0, light: 0.35, heavy: 0.9 }[settings.rain] || 0;
  // Clouds, and the showers falling from cumulonimbus: behind a cold front the rain comes as local
  // showers that can be seen coming and sailed out of, not as rain everywhere at once.
  const mix = cloudTest ? { cu: 0, cb: 0, st: 0, ci: 0, [cloudTest]: 1 } : cloudMix(wx, baseRain, settings.sky);
  const windToRad = ((windNow.from + 180) * Math.PI) / 180;
  const cloudVis = { none: 1, light: 0.35, thick: 0 }[wx ? ['none', 'light', 'thick'][wx.fog] : settings.fog] ?? 1;
  clouds.userData.update(realDt, camera, mix, windToRad, windNow.ms, night.lastDark, cloudVis * (1 - baseRain * 0.5));
  const showery = wx && (wx.zone === 'shower' || wx.zone === 'behindCold');
  const rainNow = Math.max(showery ? 0 : baseRain, clouds.userData.showerAt(boat.x, boat.z) * 0.85);
  const cloudNow = wx ? wx.cloud : Math.max(mix.st, Math.min(1, rainNow * 1.4));
  const FOG = { none: [400, 2200], light: [120, 700], thick: [30, 220] };
  const [fogNear, fogFar] = FOG[fogLevel] || FOG.none;
  scene.fog.near = Math.min(fogNear, 400 - 330 * rainNow);
  scene.fog.far = Math.min(fogFar, 2200 - 1650 * rainNow);
  // Visibility (sigt) for the lights: fog and rain shorten how far they reach.
  const fogVis = { none: Infinity, light: 700, thick: 200 }[fogLevel] ?? Infinity;
  const rainVis = rainNow > 0.02 ? 9000 - 7000 * Math.min(1, rainNow) : Infinity;
  night.update(hours, elapsed, boat, boatModel, camera, settings.nightLight, Math.min(fogVis, rainVis));
  distress?.update(inMenu ? 0 : realDt, lesson.distress, { eye: camera.position, dark: night.lastDark, boat });
  // An overcast sky is grey; in fog, a fog grey sky blends in.
  if (cloudNow > 0.3) scene.background.lerp(OVERCAST_GREY, (cloudNow - 0.3) * 0.75 * (1 - night.lastDark));
  if (fogLevel !== 'none') scene.background.lerp(FOG_GREY, fogLevel === 'thick' ? 0.75 : 0.45 * (1 - night.lastDark));
  scene.fog.color.copy(scene.background);
  // The sky overhead: deep blue by day, greyer with cloud and fog, as dark as the rest at night.
  const su = skyDome.material.uniforms;
  su.horizon.value.copy(scene.background);
  su.zenith.value.copy(ZENITH_DAY).lerp(scene.background, Math.min(1, Math.max(0, cloudNow - 0.2) * 1.2 + (fogLevel !== 'none' ? 0.8 : 0)));
  su.zenith.value.lerp(scene.background, night.lastDark);
  skyDome.position.copy(camera.position);
  // The water mirrors the same sky.
  water.userData.waves.uniforms.uHorizon.value.copy(su.horizon.value);
  water.userData.waves.uniforms.uZenith.value.copy(su.zenith.value);
  const rainTo = ((windNow.from + 180) * Math.PI) / 180;
  rain.userData.update(realDt, camera.position, rainNow, Math.sin(rainTo) * windNow.ms, -Math.cos(rainTo) * windNow.ms);
  // Sound: the engine follows the throttle; in fog, ships sound one prolonged blast every 2 minutes (regel 35).
  sound.engine(Math.abs(boat.throttle), !boat.isSailing);
  sound.ambient(windNow.ms, boat.speedKn);
  // A big ship with the boat close ahead sounds five short blasts (at most every 20 s).
  for (const s of traffic.ships) {
    if (!s.warnPlayer || now < (s.nextDoubt || 0)) continue;
    s.nextDoubt = now + 20000;
    sound.signal('sssss', Math.hypot(s.x - boat.x, s.z - boat.z), s.length);
    showRemark(t('shipDoubt', { name: s.name }), now, 5000);
  }
  shipSignals(now, fogLevel);
  clockEl.textContent = gameClock();
  // Stopwatch (for bestiksejlads): counts game time while running.
  if (stopwatch.running && settings.timeFlows) stopwatch.seconds += dt * settings.timeSpeed;
  const sw = Math.floor(stopwatch.seconds);
  stopwatchEl.textContent = `${String(Math.floor(sw / 3600)).padStart(2, '0')}:${String(Math.floor((sw % 3600) / 60)).padStart(2, '0')}:${String(sw % 60).padStart(2, '0')}`;
  if (isSailboat) {
    const inNoGo = boat.isSailing && boat.twa < boat.spec.noGo;
    twaEl.textContent = `${Math.round(boat.twa)}° ${boat.windSide > 0 ? t('sb') : t('bb')}${inNoGo ? ` · ${t('noGo')}` : ''}`;
    twaRow.classList.toggle('warn', inNoGo);
  }
  const msShown = wx ? Math.round(windNow.ms) : windNow.ms;
  windEl.textContent = windNow.ms > 0.4
    ? t('windValue', { ms: formatNumber(msShown, msShown % 1 ? 1 : 0), from: String(Math.round(windNow.from / (wx ? 5 : 1)) * (wx ? 5 : 1) % 360).padStart(3, '0') })
    : t('windCalm');
  weatherRow.classList.toggle('hidden', !wx);
  if (wx && !wxMapEl.classList.contains('hidden') && now > wxMapNext) { renderWeatherMap(); wxMapNext = now + 1000; }
  if (wx) {
    pressureEl.textContent = `${Math.round(wx.pressure)} hPa`;
    weatherEl.textContent = t(`wx.${wx.zone}`);
  }
  // The pennant streams with the apparent wind: the true wind minus the boat's own motion.
  const pennant = boatModel.userData.pennant;
  const to = ((windNow.from + 180) * Math.PI) / 180;
  const ax = Math.sin(to) * windNow.ms - boat.waterVel.x;
  const az = -Math.cos(to) * windNow.ms - boat.waterVel.z;
  pennant.visible = Math.hypot(ax, az) > 0.3;
  if (pennant.visible) {
    const apparentTo = (Math.atan2(ax, -az) * 180) / Math.PI;
    // Pennant points along +z (aft) at rotation 0; aft is the bearing heading + 180.
    pennant.rotation.y = (-(apparentTo - boat.heading - 180) * Math.PI) / 180;
  }
  plotting.update();
  if (draw && !chartView.isOpen) {
    if (binoculars?.wanted) {
      // Seen from on board; the lanterns grow less than the rest, or they would run together.
      const eye = { x: boat.x, y: 3 + heaveNow(), z: boat.z };
      // Only the ship the card is about: another one behind it would only confuse.
      const model = shipModels[traffic.ships.indexOf(binoculars.ship)];
      const hidden = [boatModel, ...shipModels].filter((m) => m !== model && m.visible);
      for (const m of hidden) m.visible = false;
      binoculars.render(eye, night.lastDark, (factor, back) => { night.scaleLanterns(model, factor, back); distress.near(!back); });
      for (const m of hidden) m.visible = true;
    }
    renderer.render(scene, camera);
  }
}
if (mainMenu && (!hasStartParams || params.get('view') === 'main')) mainMenu.open();
if (mainMenu && /^quiz/.test(params.get('view') || '')) {
  mainMenu.open('quiz');
  if (params.get('view') === 'quizcheck') mainMenu.openQuiz('check');
}
else underWay = true;
if (debugOn) {
  const { createDebug } = await import('./debug.js');
  debug = createDebug({
    boat, traffic, terrain, marks, features, mapId, settings, sound, renderer, task,
    input: input.state,
    wind: windNow,
    wx: () => wx,
    elapsed: () => elapsed,
    get hours() { return hours; },
    set hours(h) { hours = ((h % 24) + 24) % 24; renderDayNight(); },
    get frozen() { return frozen; },
    set frozen(on) { frozen = on; },
    paused: () => !!mainMenu?.isOpen,
    lesson,
    closeMainMenu: () => { if (mainMenu?.isOpen) mainMenu.close(); },
    step: (dt) => { skippedMs += dt * 1000; step(dt, false); },
    look: (yaw) => { lookYaw = yaw; lookIdleSince = yaw ? Infinity : gameNow(); },
    teleport,
    setTurbo,
    chooseWeather,
    closeChartMenu,
    openChart: (open) => { if (open !== chartView.isOpen) chartView.toggle(); },
    chartPoint: (sx, sy) => chartView.worldAt(sx, sy),
  });
}
requestAnimationFrame(frame);
