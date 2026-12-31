// Diagnostics from the command line (development only): talks to the game's window.sn (js/debug.js)
// through Chrome's remote control. Needs only Node 18+ and Chrome, nothing to install.
//
//   node tools/probe.mjs open                    a normal Chrome window with ?debug=1 for the teacher to play in
//   node tools/probe.mjs status notes            ask the game in that window
//   node tools/probe.mjs --headless --url "?place=broen" skip 60 status shot out.png
//                                                an invisible Chrome of its own, closed afterwards
//
// Commands run in order: status, ships, events, errors, notes, notesText, console, skip <s>, wait <s>,
//   shot <file.png>, size <w>x<h>, tap "<css selector>" (a finger, with --phone), go <?query>, sn "<call>" (e.g. sn "teleport('broen')"), eval "<js>"
// Options: --headless, --url <?query or address>, --size <w>x<h>,
//   --phone (with --size: like the phone view in the browser's developer tools: touch, a sharp screen and a phone's user agent)
//   --profile (headless, but with the teacher's profile: reads the comments when that window is closed)
//
// "open" keeps its own Chrome profile, because Chrome only allows remote control of a separate profile.
// The remote control listens on this computer only.

import http from 'node:http';
import net from 'node:net';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { serve } from './serve.mjs';

const GAME_PORT = 8080; // the comments belong to this address, so it must stay the same
const DEBUG_PORT = 9222;
const PROFILE = path.join(process.env.LOCALAPPDATA || os.homedir(), 'sailnavigator-chrome');
const PHONE_AGENT = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const SN_CALLS = ['status', 'ships', 'events', 'errors', 'notes', 'notesText'];

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const withTimeout = (promise, ms, what) => {
  let timer;
  return Promise.race([promise, new Promise((_, no) => { timer = setTimeout(() => no(new Error(`Timeout: ${what}`)), ms); })])
    .finally(() => clearTimeout(timer));
};

function findChrome() {
  const candidates = [
    process.env.CHROME,
    ...[process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean).map((d) => path.join(d, 'Google/Chrome/Application/chrome.exe')),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium',
  ];
  const found = candidates.find((c) => c && fs.existsSync(c));
  if (!found) throw new Error('Chrome was not found. Set the CHROME environment variable to its path.');
  return found;
}

const getJson = (url) => new Promise((resolve, reject) => {
  const req = http.get(url, (res) => {
    let body = '';
    res.on('data', (d) => { body += d; });
    res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
  });
  req.on('error', reject);
  req.setTimeout(1500, () => req.destroy(new Error('timeout')));
});

/** Starts the local server unless one is already running on the port. */
async function ensureServer(port) {
  try { return await serve(port); } catch (e) { if (e.code === 'EADDRINUSE') return null; throw e; }
}

/** A small WebSocket client for Chrome's protocol (Node 18 has none built in). */
async function connect(wsUrl) {
  const url = new URL(wsUrl);
  const socket = net.connect(Number(url.port), url.hostname);
  const pending = new Map();
  const log = [];
  let buffer = Buffer.alloc(0);
  let parts = [];
  let lastId = 0;
  let opened = false;
  let onOpen;
  const ready = new Promise((resolve) => { onOpen = resolve; });
  const fail = (message) => {
    for (const p of pending.values()) p.reject(new Error(message));
    pending.clear();
  };
  function onMessage(msg) {
    if (msg.id) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p?.reject(new Error(msg.error.message)); else p?.resolve(msg.result);
    } else if (msg.method === 'Inspector.targetCrashed') fail('The page crashed');
    else if (msg.method === 'Runtime.exceptionThrown') log.push(`exception: ${msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text}`);
    else if (msg.method === 'Runtime.consoleAPICalled') log.push(`${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    else if (msg.method === 'Log.entryAdded') log.push(`${msg.params.entry.level}: ${msg.params.entry.text} ${msg.params.entry.url || ''}`);
  }
  socket.on('data', (data) => {
    buffer = Buffer.concat([buffer, data]);
    if (!opened) {
      const end = buffer.indexOf('\r\n\r\n');
      if (end < 0) return;
      opened = true;
      buffer = buffer.subarray(end + 4);
      onOpen();
    }
    while (buffer.length >= 2) {
      let length = buffer[1] & 127;
      let start = 2;
      if (length === 126) { if (buffer.length < 4) return; length = buffer.readUInt16BE(2); start = 4; }
      else if (length === 127) { if (buffer.length < 10) return; length = Number(buffer.readBigUInt64BE(2)); start = 10; }
      if (buffer.length < start + length) return;
      const final = buffer[0] & 128;
      const isText = (buffer[0] & 15) < 3; // not ping or close
      if (isText) parts.push(buffer.subarray(start, start + length));
      buffer = buffer.subarray(start + length);
      if (isText && final) { const text = Buffer.concat(parts).toString(); parts = []; onMessage(JSON.parse(text)); }
    }
  });
  socket.on('error', (e) => fail(e.message));
  socket.on('close', () => fail('The connection to Chrome closed'));
  socket.write(`GET ${url.pathname} HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
  await withTimeout(ready, 5000, 'connecting to Chrome');

  function send(method, params = {}, ms = 30000) {
    const id = ++lastId;
    const body = Buffer.from(JSON.stringify({ id, method, params }));
    const head = body.length < 126 ? Buffer.from([0x81, 0x80 | body.length]) : Buffer.alloc(body.length < 65536 ? 4 : 10);
    if (body.length >= 126) {
      head[0] = 0x81;
      if (body.length < 65536) { head[1] = 0xfe; head.writeUInt16BE(body.length, 2); } else { head[1] = 0xff; head.writeBigUInt64BE(BigInt(body.length), 2); }
    }
    const mask = crypto.randomBytes(4);
    for (let i = 0; i < body.length; i++) body[i] ^= mask[i & 3];
    const answer = new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); });
    socket.write(Buffer.concat([head, mask, body]));
    return withTimeout(answer, ms, method);
  }
  async function evaluate(expression, ms) {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, ms);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  await send('Runtime.enable'); // also sends what is already in the console
  await send('Log.enable');
  await send('Page.enable');
  return { send, evaluate, log, close: () => socket.destroy() };
}

async function findPage(port, match, tries) {
  for (let i = 0; i < tries; i++) {
    try {
      const page = (await getJson(`http://127.0.0.1:${port}/json`)).find((p) => p.type === 'page' && match(p.url));
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* Chrome is not ready */ }
    if (i < tries - 1) await sleep(250);
  }
  return null;
}

function gameUrl(base, text = '') {
  const url = /^https?:/.test(text) ? new URL(text) : new URL(text.startsWith('?') || !text ? `/${text}` : `/?${text}`, base);
  url.searchParams.set('debug', '1');
  return url.href;
}

async function openForTeacher(options) {
  const server = await ensureServer(GAME_PORT);
  const url = gameUrl(`http://localhost:${GAME_PORT}`, options.url);
  spawn(findChrome(), [`--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${PROFILE}`, '--no-first-run', '--no-default-browser-check', '--disable-background-mode', url], { detached: true, stdio: 'ignore' }).unref();
  console.log(`Chrome er åbnet med diagnose slået til: ${url}`);
  console.log(server ? 'Lad dette vindue være åbent, så længe du spiller (det kører den lokale server).' : `Bruger serveren, der allerede kører på port ${GAME_PORT}.`);
}

async function launchHeadless(options) {
  const profile = options.profile ? PROFILE : fs.mkdtempSync(path.join(os.tmpdir(), 'sn-probe-'));
  // The teacher's comments belong to the address with GAME_PORT; otherwise any free port will do.
  const server = options.profile ? await ensureServer(GAME_PORT) : await serve(0);
  const base = `http://localhost:${server?.address().port || GAME_PORT}`;
  const portFile = path.join(profile, 'DevToolsActivePort');
  fs.rmSync(portFile, { force: true });
  const chrome = spawn(findChrome(), ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  let page = null;
  const close = async () => {
    try { await page?.send('Browser.close', {}, 3000); } catch { /* closing anyway */ }
    page?.close();
    if (chrome.exitCode === null) await Promise.race([new Promise((r) => { chrome.once('exit', r); }), sleep(3000)]);
    if (chrome.exitCode === null) chrome.kill();
    server?.close();
    if (!options.profile) try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the system cleans up its temp folder */ }
  };
  try {
    for (let i = 0; i < 60 && !fs.existsSync(portFile); i++) await sleep(250);
    if (!fs.existsSync(portFile)) throw new Error(options.profile ? 'Chrome did not start. Is the diagnostics window open? Then leave out --headless --profile.' : 'Chrome did not start');
    const port = Number(fs.readFileSync(portFile, 'utf8').split('\n')[0]);
    const ws = await findPage(port, (u) => u === 'about:blank', 40);
    if (!ws) throw new Error('No page in Chrome');
    page = await connect(ws);
    if (options.phone) {
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await page.send('Emulation.setUserAgentOverride', { userAgent: PHONE_AGENT, platform: 'Linux armv8l' });
    }
    await setSize(page, options.size || (options.phone ? '390x844' : '1280x800'));
    await go(page, gameUrl(base, options.url));
    return { page, base, close };
  } catch (e) { await close(); throw e; }
}

/** A finger on the middle of the element, as on a phone (needs --phone). */
async function tap(page, selector) {
  const p = await page.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); const p = { x: r.x + r.width / 2, y: r.y + r.height / 2 }; const hit = document.elementFromPoint(p.x, p.y); return { ...p, hit: !!hit?.closest(${JSON.stringify(selector)}) }; })()`);
  if (!p.hit) throw new Error(`${selector} is covered or off the screen`);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function setSize(page, text) {
  const [width, height] = text.split('x').map(Number);
  if (!(width > 0 && height > 0)) throw new Error(`Size like 390x844, not ${text}`);
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: options.phone ? 2 : 1, mobile: width < 700 || !!options.phone });
}

/** Waits until the game has loaded and drawn a picture. */
async function ready(page) {
  for (let i = 0; i < 100; i++) {
    try { if (await page.evaluate('document.readyState === "complete" && !!window.sn && sn.status().performance.calls > 0')) return; } catch { /* between two pages */ }
    await sleep(200);
  }
  throw new Error(`The game did not start. Console:\n${page.log.join('\n')}`);
}
async function go(page, url) {
  await page.send('Page.navigate', { url });
  await sleep(200);
  await ready(page);
}

async function run(page, base, commands) {
  const print = (v) => console.log(typeof v === 'string' ? v : JSON.stringify(v ?? null, null, 1));
  const queue = [...commands];
  while (queue.length) {
    const command = queue.shift();
    const arg = () => { if (!queue.length) throw new Error(`${command} needs a value`); return queue.shift(); };
    if (SN_CALLS.includes(command)) print(await page.evaluate(`sn.${command}()`));
    else if (command === 'skip') print(await page.evaluate(`sn.skip(${Number(arg())})`, 300000));
    else if (command === 'sn') print(await page.evaluate(`sn.${arg()}`, 300000));
    else if (command === 'eval') print(await page.evaluate(arg(), 300000));
    else if (command === 'console') print(page.log.join('\n') || '(empty)');
    else if (command === 'wait') await sleep(Number(arg()) * 1000);
    else if (command === 'tap') await tap(page, arg());
    else if (command === 'size') await setSize(page, arg());
    else if (command === 'go') await go(page, gameUrl(base, arg()));
    else if (command === 'shot') {
      const file = arg();
      // Two frames, so the picture shows the newest state.
      await page.evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))');
      const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
      print(`saved ${file}`);
    } else throw new Error(`Unknown command: ${command}`);
  }
}

const options = {};
const commands = [];
const args = process.argv.slice(2);
while (args.length) {
  const a = args.shift();
  if (a === '--headless' || a === '--profile' || a === '--phone') options[a.slice(2)] = true;
  else if (a === '--url' || a === '--size') options[a.slice(2)] = args.shift();
  else if (a === 'sn' || a === 'eval') commands.push(a, args.shift());
  else commands.push(a);
}

try {
  if (commands[0] === 'open') await openForTeacher(options);
  else if (!commands.length) console.log('Usage: see the top of tools/probe.mjs');
  else if (options.headless) {
    const { page, base, close } = await launchHeadless(options);
    try { await run(page, base, commands); } finally { await close(); }
  } else {
    const ws = await findPage(DEBUG_PORT, (u) => /[?&]debug=1/.test(u), 4);
    if (!ws) throw new Error('No diagnostics window found. Start one with: node tools/probe.mjs open');
    const page = await connect(ws);
    try { await run(page, `http://localhost:${GAME_PORT}`, commands); } finally { page.close(); }
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
