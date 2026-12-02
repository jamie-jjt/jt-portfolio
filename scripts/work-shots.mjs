/**
 * Screenshots the Work trace at each station.
 * Needs the site served:  npx vite preview --port 5180   then   node scripts/work-shots.mjs [WxH]
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const PORT = 9344;
const URL_BASE = process.env.AUDIT_URL ?? 'http://localhost:5180/';
const [W, H] = (process.argv[2] ?? '1440x900').split('x').map(Number);
const OUT = '.agents/tasks/work-shots';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });

const bins = [
  `${process.env['ProgramFiles']}\\Google\\Chrome\\Application\\chrome.exe`,
  `${process.env['LOCALAPPDATA']}\\Google\\Chrome\\Application\\chrome.exe`,
  `${process.env['ProgramFiles']}\\Microsoft\\Edge\\Application\\msedge.exe`,
];
const child = spawn(
  bins.find((p) => p && existsSync(p)),
  [`--remote-debugging-port=${PORT}`, '--headless=new', '--hide-scrollbars', '--no-first-run',
   '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
   `--user-data-dir=${process.env.TEMP}\\portfolio-work-profile`, 'about:blank'],
  { stdio: 'ignore' },
);
let targets;
for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/json`); if (r.ok) { targets = await r.json(); break; } } catch { /* wait */ }
  await sleep(400);
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map(); const problems = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  const r = pending.get(m.id);
  if (r) { pending.delete(m.id); r(m); return; }
  if (m.method === 'Runtime.exceptionThrown') problems.push('exception: ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push('error: ' + m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 220));
};
const send = (method, params = {}) => new Promise((res) => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true });
  return r.result?.result?.value ?? r.result?.exceptionDetails?.text ?? null;
};
const shot = async (name) => {
  const s = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${W}-${name}.png`, Buffer.from(s.result.data, 'base64'));
  console.log('saved', name);
};

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 700 });
if (process.env.REDUCED) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Page.navigate', { url: URL_BASE });
await sleep(7000); // preloader

await ev(`window.scrollTo(0, document.querySelector('#work').getBoundingClientRect().top + scrollY)`); await sleep(2500); await shot('intro');

for (let k = 0; k < 6; k++) {
  await ev(`(() => { const s = document.querySelector('.work-track'); const top = s.getBoundingClientRect().top + scrollY; window.scrollTo(0, top + (s.offsetHeight - innerHeight) * ${(k + 0.5) / 6}); })()`);
  await sleep(3200);
  console.log(k, await ev(`document.querySelector('.tr-stage')?.dataset.phase`));
  await shot(`s${k}`);
}
console.log('problems:', problems.length ? problems.slice(0, 6) : 'none');
ws.close(); child.kill();
