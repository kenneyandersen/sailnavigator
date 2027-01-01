// Day and night: sky, light and the lights of marks, beacons, lighthouses and the boat.
// Every light is a small glowing sprite of fixed screen size, switched on and off by its fyrkarakter.

import * as THREE from 'three';
import { parseLight, isOn, lightColour, lightsFor, sectorColour, colourAt, lightRange, lanternRange, lightLook } from './lights.js';

const SKY_DAY = new THREE.Color(0xaccde8); // at the horizon (the sky dome is bluer higher up)
const SKY_DUSK = new THREE.Color(0xd99a7a);
// How light the night is, 0–4, since screens differ a lot: 0 is a dark night without a moon, 2 is normal.
// Each step has its own night sky and the light that is left on land and water; in between they are mixed.
const NIGHT_LEVELS = [
  { sky: new THREE.Color(0x010205), ambient: 0.012 },
  { sky: new THREE.Color(0x03060d), ambient: 0.05 },
  { sky: new THREE.Color(0x060c18), ambient: 0.12 },
  { sky: new THREE.Color(0x12213a), ambient: 0.32 },
  { sky: new THREE.Color(0x243c5c), ambient: 0.7 },
];
const nightSky = new THREE.Color();

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Sun height for the time of day: 1 at noon, 0 at 06 and 18, −1 at midnight. */
export function sunHeight(hours) {
  return Math.sin(((hours - 6) / 12) * Math.PI);
}

/** 0 by day, 1 at night, in between at dusk and dawn. */
export function darkness(hours) {
  return smoothstep(0.12, -0.1, sunHeight(hours));
}

let glowTexture = null;
/** A round light that fades out towards the edge. */
export function glow() {
  if (glowTexture) return glowTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.25)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  glowTexture = new THREE.CanvasTexture(c);
  return glowTexture;
}

function makeSprite(size) {
  const mat = new THREE.SpriteMaterial({
    map: glow(),
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: false,
    fog: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  s.renderOrder = 3;
  return s;
}

/** Height of the light above the waterline or ground for each kind of object. */
function lightHeight(item) {
  if (item.kind === 'cardinal') return 6.9;
  if (item.kind === 'lateral' || item.kind === 'preferred' || item.kind === 'special') return 4.6;
  if (item.kind === 'isolated') return 6.9;
  if (item.kind === 'safewater' || item.kind === 'wreck') return 6.2;
  if (item.kind === 'sector') return 7.5;
  if (item.kind === 'landmark') return item.lightHeight ?? 15.1 * (item.scale || 1);
  return 0; // beacons: set from their pole
}

/**
 * opts: { scene, hemi, sun, items: [{ item, getPos() -> {x, y, z} }], boatModel }
 * Returns { update(hours, seconds, camera, boat) } that sets sky, light and blinking lights.
 */
export function createNight({ scene, hemi, sun, items, unlitDaymarks = [] }) {
  const lights = [];
  for (const { item, getPos } of items) {
    const texts = lightsFor(item);
    texts.forEach((text, i) => {
      const light = parseLight(text);
      const size = item.kind === 'landmark' && !item.lightHeight ? 0.045 : 0.035;
      const sprite = makeSprite(size);
      sprite.material.color.setHex(lightColour(light.colours[0]));
      scene.add(sprite);
      lights.push({
        item,
        light,
        sprite,
        size,
        range: lightRange(item),
        getPos,
        // A small buoy carries its light lower (its model is drawn at 0.75 / 1.3 of the large one).
        dy: lightHeight(item) * (item.size === 'small' ? 0.75 / 1.3 : 1) - i * 1.6, // a second light hangs below the first
        // Neighbouring marks do not blink in step, but a pair of ledefyr does.
        phase: item.arc ? 0 : (Math.abs(Math.sin((item.x * 12.9898 + item.z * 78.233) * 0.01)) * 1000) % light.period,
      });
    });
  }

  // Lanterns of vessels (own boat and traffic), each seen only inside its sector:
  // masthead 225° ahead, sidelights 112.5° each side (red port, green starboard), stern 135° aft.
  const vessels = [];
  let nowDark = 0;
  function addVessel({ model, lights, lanterns: given = null, length, beam, airDraft = 16, getHeading, active = () => true, own = false }) {
    const L = length;
    const B = beam;
    const W = 0xfff6d8;
    let set;
    if (given) {
      // Placed one by one (js/lesson-ships.js).
      const hex = { white: W, red: 0xff2a2a, green: 0x22ff66, yellow: 0xffb000 };
      set = given.map((l) => ({ colour: hex[l.c], arc: l.arc, offset: l.at, size: l.arc === 'masthead' ? 0.024 : 0.021 }));
    } else if (lights === 'ship') {
      set = [
        // Heights in proportion to the ship (airDraft 16 m for a coaster).
        { colour: W, arc: 'masthead', offset: [0, airDraft * 0.76, -L * 0.3], size: 0.03 },
        { colour: W, arc: 'masthead', offset: [0, airDraft * 1.0, L * 0.3], size: 0.03 },
        { colour: 0xff2a2a, arc: 'port', offset: [-B * 0.48, airDraft * 0.54, L * 0.28], size: 0.026 },
        { colour: 0x22ff66, arc: 'starboard', offset: [B * 0.48, airDraft * 0.54, L * 0.28], size: 0.026 },
        { colour: W, arc: 'stern', offset: [0, airDraft * 0.25, L / 2], size: 0.026 },
      ];
    } else if (lights === 'trawler' || lights === 'fishing') {
      // Engaged in fishing (regel 26): all-round green over white (trawling) or red over white (other
      // fishing), and sidelights and a sternlight when making way through the water.
      const top = lights === 'trawler' ? 0x22ff66 : 0xff2a2a;
      const h = airDraft;
      set = [
        { colour: top, arc: 'all', offset: [0, h, -L * 0.1], size: 0.022 },
        { colour: W, arc: 'all', offset: [0, h - 1.6, -L * 0.1], size: 0.022 },
        { colour: 0xff2a2a, arc: 'port', offset: [-B * 0.48, h * 0.4, -L * 0.15], size: 0.018 },
        { colour: 0x22ff66, arc: 'starboard', offset: [B * 0.48, h * 0.4, -L * 0.15], size: 0.018 },
        { colour: W, arc: 'stern', offset: [0, h * 0.25, L / 2], size: 0.018 },
      ];
    } else if (lights === 'sail') {
      set = [
        { colour: 0xff2a2a, arc: 'port', offset: [-B * 0.45, 1.2, -L * 0.35], size: 0.018 },
        { colour: 0x22ff66, arc: 'starboard', offset: [B * 0.45, 1.2, -L * 0.35], size: 0.018 },
        { colour: W, arc: 'stern', offset: [0, 1.1, L / 2], size: 0.018 },
      ];
    } else {
      set = [
        { colour: W, arc: 'masthead', offset: [0, 3.4, L * 0.02], size: 0.02 },
        { colour: 0xff2a2a, arc: 'port', offset: [-B * 0.48, 1.4, -L * 0.19], size: 0.016 },
        { colour: 0x22ff66, arc: 'starboard', offset: [B * 0.48, 1.4, -L * 0.19], size: 0.016 },
        { colour: W, arc: 'stern', offset: [0, 1.2, L / 2], size: 0.018 },
      ];
    }
    const lanterns = set.map((l) => {
      const s = makeSprite(l.size);
      s.material.color.setHex(l.colour);
      scene.add(s);
      return { ...l, sprite: s, range: lanternRange(length, l.arc) };
    });
    vessels.push({ model, getHeading, lanterns, active, own, studied: !!given });
  }
  /**
   * From here on the lanterns of this vessel (its model) are drawn `factor` times as large, and all other
   * lights are too small to see: for the binoculars. They also gather the light, so a weak lantern far off is
   * as clear as a strong one. back: true undoes it.
   */
  function scaleLanterns(model, factor, back = false) {
    for (const l of lights) l.sprite.scale.multiplyScalar(back ? 1e6 : 1e-6);
    for (const v of vessels) {
      for (const l of v.lanterns) {
        if (back) {
          l.sprite.scale.setScalar(l.seen.scale);
          l.sprite.material.opacity = l.seen.opacity;
          continue;
        }
        l.seen = { scale: l.sprite.scale.x, opacity: l.sprite.material.opacity };
        l.sprite.scale.setScalar(v.model === model ? l.size * factor : 1e-6);
        l.sprite.material.opacity = Math.max(l.seen.opacity, 0.95 * nowDark);
      }
    }
  }
  const inArc = (arc, rel) => {
    const a = Math.abs(rel);
    if (arc === 'all') return true;
    if (arc === 'masthead') return a <= 112.5;
    if (arc === 'stern') return a >= 112.5;
    if (arc === 'starboard') return rel >= 0 && rel <= 112.5;
    return rel <= 0 && rel >= -112.5; // port
  };

  const sky = new THREE.Color();
  const toCamera = new THREE.Vector3();
  return {
    lastDark: 0,
    /** camera: the light is moved a little towards it, so a buoy's own topmark never hides its light. */
    addVessel,
    scaleLanterns,
    /** The time a light's pattern is counted in: `seconds` moved by its own phase. */
    clockOf: (id, seconds) => seconds + (lights.find((l) => l.item.id === id)?.phase ?? 0),
    /** visibility: how far one can see (m) in fog and rain; lights reach a little further. */
    update(hours, seconds, boat, boatModel, camera, level = 2, visibility = Infinity) {
      const lo = NIGHT_LEVELS[Math.floor(level)];
      const hi = NIGHT_LEVELS[Math.ceil(level)];
      const between = level - Math.floor(level);
      nightSky.copy(lo.sky).lerp(hi.sky, between);
      const dark = darkness(hours);
      const h = sunHeight(hours);
      // Sky: day, then a warm dusk near sunset and sunrise, then night.
      const duskAmount = Math.max(0, 1 - Math.abs(h) / 0.18);
      sky.copy(SKY_DAY).lerp(nightSky, dark).lerp(SKY_DUSK, duskAmount * 0.45 * (1 - dark));
      scene.background.copy(sky);
      scene.fog.color.copy(sky);
      hemi.intensity = 1.4 * (1 - dark) + lo.ambient + (hi.ambient - lo.ambient) * between;
      // Unlit båker fade into the dark; lit ones keep their colour.
      const f = Math.max(0.004, 1 - dark); // colours are linear: at night only a faint silhouette is left
      for (const m of unlitDaymarks) m.color.copy(m.userData.base).multiplyScalar(f);
      sun.intensity = 1.8 * (1 - dark);

      for (const l of lights) {
        const p = l.getPos();
        l.sprite.position.set(p.x, p.y + l.dy, p.z);
        let look = { brightness: 1, size: 1 };
        if (camera) {
          toCamera.copy(camera.position).sub(l.sprite.position);
          const d = toCamera.length();
          if (d > 3) l.sprite.position.addScaledVector(toCamera, 2.2 / d);
          look = lightLook(d, l.range, visibility);
        }
        l.sprite.scale.setScalar(l.size * look.size);
        let on = isOn(l.light, seconds, l.phase);
        if (l.light.intervalColours) {
          const c = colourAt(l.light, seconds, l.phase);
          if (c) l.sprite.material.color.setHex(lightColour(c));
        }
        if (l.item.arc) {
          // Ledefyr are shielded: seen only near their line, from the sea.
          const to = (Math.atan2(l.item.x - boat.x, boat.z - l.item.z) * 180) / Math.PI;
          on = on && Math.abs(((to - l.item.line.bearing + 900) % 360) - 180) <= l.item.arc;
        }
        if (l.item.kind === 'sector') {
          const c = sectorColour(l.item, boat.x, boat.z);
          on = on && c !== null;
          if (c) l.sprite.material.color.setHex(lightColour(c));
        }
        l.sprite.visible = dark > 0.05 && on && look.brightness > 0.01;
        l.sprite.material.opacity = dark * look.brightness;
      }

      for (const v of vessels) {
        v.model.updateMatrixWorld();
        // Where the viewer is, seen from the vessel's bow (degrees, + to starboard).
        const heading = v.getHeading();
        const cam = camera ? camera.position : v.model.position;
        const toViewer = ((Math.atan2(cam.x - v.model.position.x, -(cam.z - v.model.position.z)) * 180) / Math.PI + 360) % 360;
        const rel = ((toViewer - heading + 540) % 360) - 180;
        for (const l of v.lanterns) {
          l.sprite.position.set(...l.offset);
          v.model.localToWorld(l.sprite.position);
          // The mast a light stands on does not hide it.
          if (!v.own && camera) l.sprite.position.addScaledVector(toCamera.copy(cam).sub(l.sprite.position).normalize(), 0.8);
          // The own boat's lanterns are seen from close by; others fade with distance and fog.
          const look = v.own || !camera ? { brightness: 1, size: 1 } : lightLook(cam.distanceTo(l.sprite.position), l.range, visibility);
          // A strong masthead light must not drown the coloured ones beside it.
          l.sprite.scale.setScalar(l.size * (v.studied ? Math.min(look.size, lightLook(cam.distanceTo(l.sprite.position), 2).size) : look.size));
          l.sprite.visible = dark > 0.05 && v.model.visible && v.active() && inArc(l.arc, rel) && look.brightness > 0.01;
          // The ships of the lessons are there to be read, so their lanterns weaken less with distance.
          l.sprite.material.opacity = dark * (v.studied ? look.brightness ** 0.4 : look.brightness);
        }
      }
      nowDark = dark;
      this.lastDark = dark;
      return dark;
    },
  };
}
