// 점검에 함께 쓰는 것: 작은 서버와 화면 없는 크롬 (따로 설치할 것 없음)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '..');
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', mp3: 'audio/mpeg', woff2: 'font/woff2', png: 'image/png', json: 'application/json' };

export async function openChrome(flags = []) {
  const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
  const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => f && fs.existsSync(f));
  if (!chrome) throw new Error('크롬을 찾지 못했어요. CHROME 환경 변수로 위치를 알려 주세요.');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'momo-check-'));
  const p = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', ...flags, `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
  const gone = new Promise((r) => { p.on('exit', r); });
  let port;
  for (let i = 0; i < 60 && !port; i++) { await wait(200); try { port = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n'); } catch { /* 아직 켜지는 중 */ } }
  const ws = new WebSocket(`ws://127.0.0.1:${port[0]}${port[1]}`);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const wants = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); wants.get(d.id)?.(d.result ?? {}); wants.delete(d.id); };
  const send = (method, params = {}, sessionId) => new Promise((r) => { wants.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  return {
    base: `http://localhost:${server.address().port}/`,
    async page([width, height], before = '') { // 저마다 따로 기억하는 새 창
      const { browserContextId } = await send('Target.createBrowserContext');
      const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
      const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }, s);
      await send('Page.enable', {}, s);
      if (before) await send('Page.addScriptToEvaluateOnNewDocument', { source: before }, s);
      return {
        async goto(url) { // 컴퓨터가 바쁘면 처음 여는 데 실패할 때가 있어 몇 번 더 열어 봅니다
          for (let i = 0; ; i++) {
            const { errorText } = await send('Page.navigate', { url }, s);
            if (!errorText) return;
            if (i === 4) throw new Error(`${url} 을 열지 못했어요: ${errorText}`);
            console.log(`  다시 엽니다 (${errorText})`);
            await wait(500 * (i + 1));
          }
        },
        async ask(expression) {
          const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true }, s);
          if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
          return r.result?.value;
        },
        async shot(file, quality = 75) {
          const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality }, s);
          if (data) fs.writeFileSync(file, Buffer.from(data, 'base64'));
        },
        close: () => send('Target.disposeBrowserContext', { browserContextId }),
      };
    },
    async close() {
      send('Browser.close');
      await Promise.race([gone, wait(4000)]);
      p.kill();
      server.close();
      try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* 임시 폴더에 남습니다 */ }
    },
  };
}
