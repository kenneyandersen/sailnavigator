// Distress signals (nødsignaler) out on the water, for the lesson about them: a red parachute rocket, a hand flare,
// orange smoke, flags, arms raised and lowered, SOS with a light, and a foghorn without a break.
// The lesson says which vessel shows what (`distress` on its cards, see js/lessons.js).

import * as THREE from 'three';
import { glow } from './night.js';
import { drawFlag, sosOn } from './distress-picture.js';

const WIND = [2.2, 0, -0.6]; // m/s: how the smoke drifts
// The rocket: seconds on the way up, seconds it burns, and then a pause before the next one. A real one goes about
// 300 m up; here it is lower, so it is not above the edge of the screen.
const UP = 2.5;
const BURN = 40;
const PAUSE = 4;
const TOP = 190;

let puffTexture = null;
function puff() {
  if (puffTexture) return puffTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  puffTexture = new THREE.CanvasTexture(c);
  return puffTexture;
}

const material = (colour) => new THREE.MeshLambertMaterial({ color: colour, side: THREE.DoubleSide });

/** A flag, with the line it hangs on along x = 0. */
function flag(letter, size, y) {
  const c = document.createElement('canvas');
  c.width = c.height = 80;
  drawFlag(c.getContext('2d'), letter, 0, 0, 80);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
  m.position.set(size / 2 + 0.05, y, 0);
  return m;
}

/** A person standing with feet at the origin. userData.arms: the pivots at the shoulders, [port, starboard]. */
function person() {
  const g = new THREE.Group();
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.8, 0.22), material(0x22313f));
  legs.position.y = 0.4;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.3), material(0xe8642b)); // a life jacket
  body.position.y = 1.1;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), material(0xf0c8a0));
  head.position.y = 1.6;
  g.add(legs, body, head);
  g.userData.arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.13, 0.13), material(0xe8642b));
    m.position.x = side * 0.36;
    arm.position.set(side * 0.25, 1.35, 0);
    arm.add(m);
    g.add(arm);
    return arm;
  });
  return g;
}

/** ships and models: the vessels of the lesson and what they look like, in the same order. */
export function createDistress({ scene, ships, models, sound }) {
  const shown = new Map(); // ship => { key, seconds, parts }
  const lamps = []; // all that shines: { sprite, real (m), far (share of the distance) }, so it can be seen far away
  const at = new THREE.Vector3();

  function light(list, colour, real, far, blending = THREE.NormalBlending) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: colour, transparent: true, depthWrite: false, fog: false, blending }));
    sprite.renderOrder = 3;
    scene.add(sprite);
    const lamp = { sprite, real, far };
    lamps.push(lamp);
    list.push(() => { scene.remove(sprite); sprite.material.dispose(); lamps.splice(lamps.indexOf(lamp), 1); });
    return sprite;
  }
  /** A light with a white core, as a flare has. */
  function burning(list, colour, real, far) {
    const halo = light(list, colour, real * 3.4, far * 2.6);
    const core = light(list, colour, real, far);
    const white = light(list, 0xffffff, real * 0.4, far * 0.4);
    return (x, y, z, strength, dark) => {
      for (const s of [halo, core, white]) { s.position.set(x, y, z); s.visible = strength > 0; }
      halo.material.opacity = (0.45 + 0.15 * dark) * strength;
      core.material.opacity = white.material.opacity = strength;
    };
  }
  /** Smoke that is worked out from the time alone: each puff has an age, drifts with the wind and grows. */
  function smoke(list, colour, { n, life, size, rise, thick }) {
    const puffs = Array.from({ length: n }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: colour, transparent: true, depthWrite: false }));
      s.renderOrder = 2;
      scene.add(s);
      list.push(() => { scene.remove(s); s.material.dispose(); });
      return s;
    });
    const base = new THREE.Color(colour);
    return (from, seconds, dark) => puffs.forEach((s, i) => {
      const t = seconds - (i / n) * life;
      const age = t < 0 ? -1 : (t % life) / life;
      s.visible = age >= 0;
      if (age < 0) return;
      const d = age * life;
      const wave = Math.sin(i * 2.4 + Math.floor(t / life));
      // It rises at first, then lies down along the wind, rolling a little.
      const gust = 0.75 + 0.25 * Math.sin(seconds * 0.5 - d * 0.35);
      s.position.set(from.x + WIND[0] * d * (0.35 + 0.65 * age) * gust + wave * d * 0.16, from.y + size * 0.4 + rise * 4 * (1 - Math.exp(-d / 4)) * gust + Math.sin(i * 3.1) * d * 0.13, from.z + WIND[2] * d + Math.cos(i * 1.7) * d * 0.16);
      s.scale.setScalar(size * (1 + age * 6));
      s.material.opacity = thick * (1 - age) ** 1.3;
      s.material.color.copy(base).multiplyScalar((1 - 0.93 * dark) * (0.8 + 0.2 * Math.sin(i * 5.3)));
    });
  }

  // Each signal: (ship, model, list of what to undo) => update(seconds, dark, distance to the boat).
  const signals = {
    rocket(ship, model, undo) {
      const fire = burning(undo, 0xff1010, 5, 0.024);
      const trail = smoke(undo, 0xd8dce0, { n: 14, life: 9, size: 2.2, rise: 0.3, thick: 0.5 });
      let from = null;
      return (s, dark) => {
        const t = s % (UP + BURN + PAUSE);
        if (t < UP || !from) from = { x: ship.x, z: ship.z };
        const up = Math.min(1, t / UP);
        const burnt = Math.max(0, t - UP);
        const x = from.x + 14 * up + burnt * 0.5;
        const y = 3 + (TOP - 3) * (1 - (1 - up) ** 2) - burnt * 3.4;
        const z = from.z - burnt * 0.15;
        const left = BURN - burnt;
        fire(x, y, z, t < UP ? 0.45 : Math.max(0, Math.min(1, left / 2)) * (0.9 + 0.1 * Math.sin(s * 19)), dark);
        trail({ x, y, z }, left > 0 ? s % 1e4 : -1e4, dark);
      };
    },
    flare(ship, model, undo) {
      const p = aboard(ship, model, undo);
      p.userData.arms[0].rotation.z = 0.9;
      p.userData.arms[1].rotation.z = 1.05;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), material(0xd0d4d8));
      stick.position.set(0.74, 0.17, 0);
      p.userData.arms[1].add(stick);
      const fire = burning(undo, 0xff1f1f, 0.9, 0.011);
      const fumes = smoke(undo, 0xe8b8b0, { n: 12, life: 6, size: 0.5, rise: 1.1, thick: 0.4 });
      return (s, dark) => {
        stick.getWorldPosition(at);
        at.y += 0.25;
        fire(at.x, at.y, at.z, 0.88 + 0.12 * Math.sin(s * 23) * Math.sin(s * 7), dark);
        fumes(at, s, dark);
      };
    },
    smoke(ship, model, undo) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.4, 12), material(0xe8792b));
      model.add(can);
      undo.push(() => model.remove(can));
      can.position.set(ship.beam / 2 + 1.6, 0.1, 1.5);
      const cloud = smoke(undo, 0xff6a0a, { n: 50, life: 16, size: 1.1, rise: 0.9, thick: 0.85 });
      return (s, dark) => { can.getWorldPosition(at); cloud(at, s + 9, dark); };
    },
    arms(ship, model, undo) {
      const p = aboard(ship, model, undo);
      return (s) => {
        const up = 0.15 + 0.95 * Math.sin(s * 1.5);
        p.userData.arms[0].rotation.z = -up;
        p.userData.arms[1].rotation.z = up;
      };
    },
    flags: (ship, model, undo) => hoist(ship, model, undo, [flag('N', 1.9, 9.8), flag('C', 1.9, 7.6)]),
    square(ship, model, undo) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), material(0x171717));
      ball.position.set(0.6, 7.6, 0);
      return hoist(ship, model, undo, [flag('', 1.9, 9.6), ball]);
    },
    sos(ship, model, undo) {
      const lamp = light(undo, 0xfff6d8, 1.1, 0.02);
      return (s) => {
        lamp.position.set(...(ship.hand || [0.6, 0.6, 2.6]));
        lamp.position.y += 1.3;
        model.localToWorld(lamp.position);
        lamp.visible = sosOn(s);
      };
    },
    /** A boat in flames, seen from far away by its black smoke. */
    fire(ship, model, undo) {
      const tongues = Array.from({ length: 9 }, (_, i) => light(undo, i % 3 ? 0xff6a14 : 0xffc040, 1, 0.004));
      const cloud = smoke(undo, 0x2c2c30, { n: 50, life: 16, size: 1.8, rise: 2.2, thick: 0.75 });
      return (s, dark) => {
        tongues.forEach((f, i) => {
          const k = (s * 1.3 + i * 0.37) % 1;
          f.position.set(Math.sin(i * 2.1) * 0.8, 1.2 + k * 2.6, 0.6 + Math.cos(i * 1.3) * 2);
          model.localToWorld(f.position);
          f.material.opacity = 0.9 * (1 - k);
          f.userData.real = 2.2 - k * 1.3;
        });
        at.set(0, 2.4, 0.8);
        model.localToWorld(at);
        cloud(at, s + 12, dark);
      };
    },
    /** Smoke from the engine room aft. */
    engineSmoke(ship, model, undo) {
      const cloud = smoke(undo, 0x8a8f94, { n: 34, life: 8, size: 0.8, rise: 1, thick: 0.85 });
      return (s, dark) => {
        at.set(0, 1, ship.length * 0.36);
        model.localToWorld(at);
        cloud(at, s, dark);
      };
    },
    horn(ship) {
      let next = 0;
      return (s, dark, distance) => {
        if (s < next) return;
        next = s + 9; // as long as it sounds (js/sound.js), so there is no break
        sound.signal('c', distance, ship.length);
      };
    },
  };
  /** Somebody standing where ship.hand says. */
  function aboard(ship, model, undo) {
    const p = person();
    p.position.set(...(ship.hand || [0.6, 0.6, 2.6]));
    model.add(p);
    undo.push(() => model.remove(p));
    return p;
  }
  /** Flags on a line from the mast. They turn to whoever looks, so they can always be read. */
  function hoist(ship, model, undo, things) {
    const g = new THREE.Group();
    g.add(...things);
    g.position.set(0.3, 0, -1);
    model.add(g);
    undo.push(() => model.remove(g));
    return () => { g.rotation.y = Math.atan2(eyeNow.x - ship.x, eyeNow.z - ship.z) - model.rotation.y; };
  }

  function size(lamp, eye, far) {
    const s = Math.max(lamp.sprite.userData.real ?? lamp.real, far ? lamp.far * lamp.sprite.position.distanceTo(eye) : 0);
    lamp.sprite.scale.setScalar(s);
  }
  let eyeNow = null;
  return {
    /** wanted: { <ship id>: ['rocket', ...] }. eye: where the camera is; dark: 0 by day, 1 at night. */
    update(dt, wanted, { eye, dark, boat }) {
      eyeNow = eye;
      ships.forEach((ship, i) => {
        const list = ship.away ? [] : wanted[ship.id] || [];
        const key = list.join();
        let now = shown.get(ship);
        if ((now?.key || '') !== key) {
          now?.undo.forEach((f) => f());
          shown.delete(ship);
          now = null;
          if (key) {
            const undo = [];
            now = { key, seconds: 0, undo, parts: list.map((n) => signals[n](ship, models[i], undo)).filter(Boolean) };
            shown.set(ship, now);
          }
        }
        if (!now) return;
        now.seconds += dt;
        models[i].updateMatrixWorld();
        const distance = Math.hypot(ship.x - boat.x, ship.z - boat.z);
        for (const f of now.parts) f(now.seconds, dark, distance);
      });
      for (const l of lamps) size(l, eye, true);
    },
    /** Lights are drawn larger than they are when far away. In the binoculars they are not: on before, off after. */
    near(on) { for (const l of lamps) size(l, eyeNow, !on); },
  };
}
