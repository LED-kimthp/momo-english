// 큰 화면으로 바로 열기: "모모 켜기.bat"을 더블클릭하면 실행됩니다.
// 이 컴퓨터 안에서만 열리는 작은 서버를 켜고, 전용 크롬(없으면 엣지) 창을 전체 화면으로 띄웁니다.
// 파일을 직접 여는 것과 달리 마이크 허용을 기억하고, 시작 단추를 누르지 않아도 됩니다.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { answer, createHelper } from './helper.mjs';

const root = path.resolve(import.meta.dirname, '..');
const PORT = 8123; // 주소가 바뀌면 스티커 기록이 달라 보이므로 늘 같은 번호를 씁니다
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', mp3: 'audio/mpeg', woff2: 'font/woff2', png: 'image/png', json: 'application/json', webmanifest: 'application/manifest+json' };
const OPEN = /^(index\.html|manifest\.webmanifest|files\.json|sw\.js|(js|css|art|audio|fonts|icons)\/.+)$/;

// Claude 도움(키를 넣었을 때만). 이 창에서 온 부탁만 받습니다: 다른 사이트가 몰래 부르지 못하게 주소와 형식을 봅니다.
const helper = await createHelper();
async function help(req, res) {
  const here = `localhost:${PORT}`;
  if (req.method !== 'POST' || req.headers.host !== here || req.headers.origin !== `http://${here}` || req.headers['content-type'] !== 'application/json') { res.writeHead(403).end(); return; }
  let body = '';
  for await (const part of req) { body += part; if (body.length > 20000) { res.writeHead(413).end(); return; } }
  let out = null;
  try { out = await answer(helper, req.url.slice('/helper/'.length), JSON.parse(body)); } catch { /* 잘못된 부탁 */ }
  res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(out));
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/helper/')) { help(req, res).catch(() => res.destroy()); return; }
  let name = '';
  try { name = path.posix.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html'; } catch { /* 잘못된 주소 */ }
  const file = path.join(root, name);
  if (!OPEN.test(name) || name.includes('\\') || !file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[name.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
});

const { ProgramFiles: pf = '', 'ProgramFiles(x86)': pf86 = '', LOCALAPPDATA: local = '' } = process.env;
const browser = [
  [pf, 'Google/Chrome/Application/chrome.exe'], [pf86, 'Google/Chrome/Application/chrome.exe'], [local, 'Google/Chrome/Application/chrome.exe'],
  [pf86, 'Microsoft/Edge/Application/msedge.exe'], [pf, 'Microsoft/Edge/Application/msedge.exe'],
  ['/Applications', 'Google Chrome.app/Contents/MacOS/Google Chrome'],
].filter(([d]) => d).map(([d, f]) => path.join(d, f)).find((f) => fs.existsSync(f));

server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? '모모가 이미 켜져 있어요. 열려 있는 모모 창을 닫고 다시 켜 주세요.' : e.message);
  process.exitCode = 1;
});
server.listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}/`;
  if (process.argv.includes('--server')) { console.log(url); return; }
  if (!browser) { console.log(`크롬이나 엣지를 찾지 못했어요. 브라우저에서 ${url} 을 열어 주세요.`); return; }
  if (helper) console.log('Claude 도움이 켜졌어요.');
  console.log(`모모를 큰 화면으로 열었어요. 끝낼 때는 모모 창에서 ${process.platform === 'darwin' ? 'Command+Q를' : 'Alt+F4를'} 누르세요.`);
  spawn(browser, [`--app=${url}`, '--start-fullscreen', '--no-first-run', '--no-default-browser-check',
    '--autoplay-policy=no-user-gesture-required', `--user-data-dir=${path.join(os.homedir(), '.momo-english')}`], { stdio: 'ignore' })
    .on('exit', () => process.exit(0));
});
