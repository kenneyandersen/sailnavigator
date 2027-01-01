// Living pictures of distress signals (nødsignaler), and of some that are not, for the cards of the lessons.
// 2D canvas only. Used by createDrawing (js/light-picture.js) for the names 'distress:<kind>'.

const W = 150;
const H = 170;
const SEA = 138; // the waterline in the pictures

/** Signal flags, drawn in a square of side s. N and C together mean distress; V means "I require assistance". */
export function drawFlag(ctx, letter, x, y, s) {
  const box = (c, bx, by, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + bx * s, y + by * s, w * s + 0.3, h * s + 0.3); };
  const [blue, white, red] = ['#1747a6', '#ffffff', '#d4202c'];
  if (letter === 'N') for (let i = 0; i < 16; i++) box((i + (i >> 2)) % 2 ? white : blue, (i % 4) / 4, (i >> 2) / 4, 0.25, 0.25);
  else if (letter === 'C') [blue, white, red, white, blue].forEach((c, i) => box(c, 0, i / 5, 1, 0.2));
  else if (letter === 'V') {
    box(white, 0, 0, 1, 1);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, s, s);
    ctx.clip();
    ctx.strokeStyle = red;
    ctx.lineWidth = s * 0.2;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y); ctx.lineTo(x, y + s);
    ctx.stroke();
    ctx.restore();
  } else box('#e8792b', 0, 0, 1, 1); // any square flag
}

/** SOS in Morse: is the light on at this time? One unit is 0.3 s, and the signal begins again after a pause. */
const SOS = '10101000111011101110001010100000000';
export const sosOn = (seconds) => SOS[Math.floor(seconds / 0.3) % SOS.length] === '1';

const RED = '#ff2f2f';

/** kind: rocket, rocket-green, rocket-white, stars, flare, flare-white, smoke, flames, flags, square, flag-v, arms, sos, rope, epirb, plb */
export function createDistressPicture(kind) {
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  const night = ['rocket', 'rocket-white', 'flare', 'flare-white', 'stars', 'sos'].includes(kind);

  const glow = (x, y, r, colour, core = '#ffffff') => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, core);
    g.addColorStop(0.22, colour);
    g.addColorStop(1, `${colour}00`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const line = (colour, width, ...points) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    points.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
    ctx.stroke();
  };
  const disc = (colour, x, y, r) => { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  function boat(x, size = 1) {
    ctx.fillStyle = night ? '#4a5a6c' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - 30 * size, SEA - 9 * size);
    ctx.lineTo(x + 36 * size, SEA - 11 * size);
    ctx.lineTo(x + 24 * size, SEA + 4 * size);
    ctx.lineTo(x - 27 * size, SEA + 4 * size);
    ctx.fill();
    ctx.fillRect(x - 2 * size, SEA - 22 * size, 20 * size, 13 * size);
  }
  /** left and right: how the arms point, in degrees up from straight out to the side. */
  function person(x, y, left, right, s = 1) {
    const r = Math.PI / 180;
    line('#22313f', 6 * s, [x - 5 * s, y], [x - 3 * s, y - 24 * s]);
    line('#22313f', 6 * s, [x + 5 * s, y], [x + 3 * s, y - 24 * s]);
    line('#e8792b', 15 * s, [x, y - 29 * s], [x, y - 42 * s]);
    const hands = [[-1, left], [1, right]].map(([side, up]) => [x + side * (7 + 25 * Math.cos(up * r)) * s, y - (46 + 25 * Math.sin(up * r)) * s]);
    line('#e8792b', 6 * s, [x - 6 * s, y - 46 * s], hands[0]);
    line('#e8792b', 6 * s, [x + 6 * s, y - 46 * s], hands[1]);
    disc('#f0c8a0', x, y - 60 * s, 8 * s);
    return hands;
  }
  function puffs(x, y, s, rgb, n = 16) {
    for (let i = 0; i < n; i++) {
      const age = (s / 5 + i / n) % 1;
      const wave = Math.sin(i * 2.4) * 5;
      disc(`rgba(${rgb},${0.62 * (1 - age) ** 0.7})`, x + age * 62 + wave * age, y - age * 62 + wave * (1 - age), 5 + age * 19);
    }
  }

  function draw(s) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = night ? '#0a1424' : '#a9d0e6';
    ctx.fillRect(0, 0, W, H);
    if (kind === 'epirb' || kind === 'plb') { beacon(s); return; }
    ctx.fillStyle = night ? '#0e2136' : '#3d7ea6';
    ctx.fillRect(0, SEA, W, H - SEA);
    if (kind.startsWith('rocket')) {
      const colour = { rocket: RED, 'rocket-green': '#1fd65f', 'rocket-white': '#fff6d8' }[kind];
      const t = s % 7;
      boat(42, 0.7);
      const up = Math.min(1, t / 1.2);
      const top = 118 - 88 * (1 - (1 - up) ** 2);
      const y = top + Math.max(0, t - 1.2) * 7;
      const x = 44 + 42 * up + Math.max(0, t - 1.2) * 2;
      if (t < 2.5) line(`rgba(220,225,230,${0.5 * Math.max(0, 1 - t / 2.5)})`, 2, [44, 124], [44 + 42 * up, top]);
      if (t > 1.2 && t < 6.6) {
        line('#8a949e', 1, [x - 11, y - 20], [x, y], [x + 11, y - 20]);
        ctx.fillStyle = '#c9d2da';
        ctx.beginPath();
        ctx.arc(x, y - 19, 12, Math.PI, 0);
        ctx.fill();
        glow(x, y, 30 + Math.sin(s * 21) * 2, colour);
        ctx.fillStyle = `${colour}55`;
        ctx.fillRect(x - 5, SEA + 2, 10, 26);
      } else if (t <= 1.2) glow(x, y, 9, colour);
    } else if (kind === 'stars') {
      boat(42, 0.7);
      const t = s % 4;
      if (t < 1) { line('rgba(220,225,230,.4)', 2, [44, 124], [44 + 40 * t, 124 - 84 * t]); glow(44 + 40 * t, 124 - 84 * t, 8, RED); } else if (t < 3) {
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9;
          const d = 12 + 15 * Math.sqrt(t - 1);
          ctx.globalAlpha = Math.max(0, 1 - (t - 1) / 2);
          glow(86 + Math.cos(a) * d, 40 + Math.sin(a) * d * 0.8 + (t - 1) ** 2 * 7, 9, RED);
        }
        ctx.globalAlpha = 1;
      }
    } else if (kind.startsWith('flare')) {
      boat(70, 1.5);
      const [, hand] = person(56, SEA - 12, -50, 62, 0.95);
      line('#c9d2da', 4, hand, [hand[0] + 4, hand[1] - 14]);
      glow(hand[0] + 5, hand[1] - 17, 38 + Math.sin(s * 23) * 4, kind === 'flare' ? RED : '#fff6d8');
      ctx.fillStyle = kind === 'flare' ? '#ff2f2f44' : '#fff6d844';
      ctx.fillRect(hand[0] - 7, SEA + 9, 24, 20);
    } else if (kind === 'smoke') {
      boat(48, 0.9);
      puffs(88, SEA - 4, s, '255,122,20', 20);
      disc('#e8792b', 88, SEA, 5);
    } else if (kind === 'flames') {
      puffs(74, 84, s, '60,60,64', 14);
      boat(70, 1.5);
      ctx.fillStyle = '#59636e';
      ctx.fillRect(40, SEA - 34, 20, 21);
      for (const [dx, w, h, c] of [[0, 12, 40, '#ff6a1a'], [0, 8, 27, '#ffb02e'], [0, 4, 15, '#fff2b0']]) {
        const top = h * (0.85 + 0.15 * Math.sin(s * 11 + w));
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(50 - w, SEA - 32);
        ctx.quadraticCurveTo(50 - w, SEA - 32 - top * 0.5, 50 + dx + Math.sin(s * 9 + h) * 3, SEA - 32 - top);
        ctx.quadraticCurveTo(50 + w, SEA - 32 - top * 0.5, 50 + w, SEA - 32);
        ctx.fill();
      }
    } else if (kind === 'flags' || kind === 'square' || kind === 'flag-v') {
      line('#55606a', 2.5, [46, 8], [46, SEA]);
      boat(62, 1.1);
      if (kind === 'flags') { drawFlag(ctx, 'N', 50, 14, 46); drawFlag(ctx, 'C', 50, 66, 46); } else if (kind === 'flag-v') drawFlag(ctx, 'V', 50, 24, 58);
      else { drawFlag(ctx, '', 50, 14, 46); disc('#14181d', 66, 86, 17); }
    } else if (kind === 'arms') {
      boat(74, 1.9);
      const up = 8 + 58 * Math.sin(s * 1.5);
      person(70, SEA - 16, up, up, 1.35);
    } else if (kind === 'rope') {
      boat(74, 1.9);
      const swing = Math.sin(s * 3) * 30;
      const [, hand] = person(56, SEA - 16, -60, 58 + swing * 0.4, 1.3);
      ctx.strokeStyle = '#f2e3b0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(...hand);
      ctx.quadraticCurveTo(hand[0] + 22, hand[1] - 28 + swing, hand[0] + 34, hand[1] + 16 - swing * 0.5);
      ctx.stroke();
    } else if (kind === 'sos') {
      boat(70, 1.2);
      if (sosOn(s)) glow(66, 92, 30, '#fff6d8');
      // · · · – – – · · ·
      let x = 31;
      for (const c of '...---...') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, 24, c === '.' ? 5 : 13, 5);
        x += (c === '.' ? 5 : 13) + 4;
      }
    }
  }

  /** The transmitters, with the signal going up to a satellite. */
  function beacon(s) {
    ctx.fillStyle = '#16324a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#8fc7e8';
    ctx.fillRect(101, 18, 14, 9);
    ctx.fillStyle = '#4b86c8';
    ctx.fillRect(83, 19, 16, 7);
    ctx.fillRect(117, 19, 16, 7);
    for (let i = 0; i < 3; i++) {
      const r = ((s * 0.5 + i / 3) % 1) * 62 + 8;
      ctx.strokeStyle = `rgba(247,201,72,${1 - r / 72})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(66, 82, r, -1.25, -0.6);
      ctx.stroke();
    }
    const big = kind === 'epirb';
    line('#14181d', 3, [60, big ? 100 : 106], [60, big ? 64 : 74]);
    ctx.fillStyle = big ? '#ff7a14' : '#f7c948';
    ctx.beginPath();
    if (big) { ctx.roundRect(44, 98, 32, 24, 8); ctx.roundRect(48, 118, 24, 38, 5); } else ctx.roundRect(44, 106, 32, 48, 6);
    ctx.fill();
    ctx.fillStyle = '#14181d';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(big ? 'SOS' : 'SOS', 60, big ? 140 : 134);
    if (s % 1.5 < 0.25) glow(60, big ? 100 : 108, 16, '#fff6d8');
  }

  const began = performance.now();
  let shown = false;
  function frame() {
    if (canvas.isConnected) shown = true;
    else if (shown) return; // the card is gone
    draw((performance.now() - began) / 1000);
    requestAnimationFrame(frame);
  }
  draw(1.5);
  requestAnimationFrame(frame);
  return canvas;
}
