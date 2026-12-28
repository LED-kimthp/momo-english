// 온라인 비밀번호 화면 점검. 설치된 크롬만 씁니다.
//   node tests/door.mjs [스크린샷 폴더]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [shots] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, '..');
const HOME = 'https://led-kimthp.github.io';
const BASE = `${HOME}/momo-english/`;
const AT = 'https://alluyuuliogbkvrwagrl.supabase.co/functions/v1/momo-helper';
const DB = 'https://db.test/rest/v1/rpc/';
const SETUP = 'test-1234', WORD = '4829', WRONG = '1111';
const ENV = {
  ANTHROPIC_API_KEY: 'TESTONLY-key',
  SUPABASE_URL: 'https://db.test',
  SUPABASE_SERVICE_ROLE_KEY: 'TESTONLY-role',
};
const gate = { setup: SETUP, salt: null, pass: null, wrong: 0 };
const json = (value) => Response.json(value);
let serve;

// 실제 묶음을 읽고, 저장소와 Claude는 메모리에서만 답합니다.
globalThis.Deno = { serve: (fn) => { serve = fn; }, env: { get: (n) => ENV[n] } };
globalThis.fetch = async (url, options = {}) => {
  url = String(url);
  if (url === 'https://api.anthropic.com/v1/messages') {
    assert.equal(options.headers['x-api-key'], ENV.ANTHROPIC_API_KEY);
    return json({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{}' }] });
  }
  assert.ok(url.startsWith(DB), '가짜 저장소 주소가 달라요.');
  assert.equal(options.headers.authorization, 'Bearer TESTONLY-role');
  const args = JSON.parse(options.body);
  const open = gate.pass !== null && args.given === gate.pass;
  switch (url.slice(DB.length)) {
    case 'momo_door':
      return json({ ready: gate.pass !== null, salt: gate.salt, shut: gate.wrong >= 10 });
    case 'momo_enter':
      if (gate.wrong >= 10) return json('wait');
      if (!args.code && open) { gate.wrong = 0; return json('ok'); }
      if (args.code && args.code === gate.setup) {
        Object.assign(gate, { setup: null, salt: args.new_salt, pass: args.given, wrong: 0 });
        return json('ok');
      }
      gate.wrong++;
      return json('wrong');
    case 'momo_month': return json(open ? { calls: 0, in: 0, out: 0 } : null);
    default: throw new Error('가짜 저장소가 모르는 요청이에요.');
  }
};

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};
const SIZES = [
  ['휴대폰-세로', 390, 844, true], ['휴대폰-가로', 844, 390, true],
  ['태블릿', 1180, 820, true], ['큰화면', 1920, 1080, false],
];
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
let chrome, profile, socket, routeError, current = '점검 준비', failed = false;
const pending = new Map(), devices = new Map();
let nextId = 0;

function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject, method });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
}

async function route({ requestId, request }, sessionId) {
  const dismiss = () => send('Fetch.failRequest', {
    requestId, errorReason: 'InternetDisconnected',
  }, sessionId);
  const fulfill = (responseCode, headers = [], bytes = null) => send('Fetch.fulfillRequest', {
    requestId, responseCode,
    responseHeaders: [...headers].map(([name, value]) => ({ name, value })),
    ...(bytes ? { body: Buffer.from(bytes).toString('base64') } : {}),
  }, sessionId);
  try {
    if (request.url === AT) {
      const device = devices.get(sessionId);
      if (device.offline) { device.blocked++; await dismiss(); return; }
      const { method, headers, postData, postDataEntries } = request;
      const body = postData ?? (postDataEntries && Buffer.concat(
        postDataEntries.map(({ bytes }) => Buffer.from(bytes, 'base64')),
      ));
      const response = await serve(new Request(AT, { method, headers, body }));
      await fulfill(response.status, response.headers,
        response.body && await response.arrayBuffer());
      return;
    }
    if (!request.url.startsWith(BASE)) { await dismiss(); return; }
    const name = decodeURIComponent(new URL(request.url).pathname.slice('/momo-english/'.length));
    const file = path.resolve(root, name || 'index.html');
    const relative = path.relative(root, file);
    if (path.isAbsolute(relative) || relative.split(path.sep)[0] === '..'
      || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
      await fulfill(404);
      return;
    }
    const mime = MIME[path.extname(file)] || 'application/octet-stream';
    await fulfill(200, [['content-type', mime], ['cache-control', 'no-store']],
      fs.readFileSync(file));
  } catch (err) {
    routeError ??= err;
    await dismiss().catch(() => {});
  }
}

async function launch() {
  const bin = [process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium',
  ].find((file) => file && fs.existsSync(file));
  assert.ok(bin, '크롬을 찾지 못했어요. CHROME 환경 변수로 위치를 알려 주세요.');
  profile = fs.mkdtempSync(path.join(os.tmpdir(), 'momo-door-'));
  chrome = spawn(bin, ['--headless=new', '--remote-debugging-port=0', '--no-first-run',
    '--disable-background-networking', '--no-proxy-server', '--mute-audio',
    '--host-resolver-rules=MAP * ~NOTFOUND', `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: 'ignore' });
  let startError;
  chrome.on('error', (err) => { startError = err; });
  const portFile = path.join(profile, 'DevToolsActivePort');
  const port = await until('크롬 연결 주소', () => {
    if (startError) throw startError;
    if (chrome.exitCode !== null) throw new Error('크롬이 먼저 닫혔어요.');
    if (!fs.existsSync(portFile)) return false;
    const lines = fs.readFileSync(portFile, 'utf8').split(/\r?\n/);
    return lines[0] && lines[1] && lines;
  }, 6500);
  socket = new WebSocket(`ws://127.0.0.1:${port[0]}${port[1]}`);
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Fetch.requestPaused') {
      void route(message.params, message.sessionId);
      return;
    }
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(`${request.method} ${message.error.message}`));
    else request.resolve(message.result);
  };
  await new Promise((ok, no) => {
    socket.onopen = ok;
    socket.onerror = () => no(new Error('크롬에 연결하지 못했어요.'));
  });
  socket.onclose = () => {
    for (const { reject } of pending.values()) reject(new Error('크롬 연결이 닫혔어요.'));
    pending.clear();
  };
}

async function until(name, read, ms = 4000) {
  const end = Date.now() + ms;
  do {
    if (routeError) throw routeError;
    try {
      const value = await read();
      if (value) return value;
    } catch (err) {
      // 화면을 바꾸는 순간에는 실행할 페이지가 잠깐 사라집니다.
      if (!/^Runtime\.evaluate .*\bcontext\b/i.test(err.message)) throw err;
    }
    await wait(40);
  } while (Date.now() < end);
  throw new Error(`${name}을 기다렸지만 나오지 않았어요.`);
}

async function device(offline = false) {
  const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId: id } = await send('Target.attachToTarget', { targetId, flatten: true });
  const info = { offline, blocked: 0 };
  devices.set(id, info);
  const cdp = (method, params) => send(method, params, id);
  const ask = async (expression) => {
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', {
      expression, returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  await cdp('Page.enable');
  await cdp('Network.enable');
  await cdp('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
    if (navigator.serviceWorker) navigator.serviceWorker.register = async () => {};
  ` });
  const size = ([, width, height, mobile]) => cdp('Emulation.setDeviceMetricsOverride', {
    width, height, mobile, deviceScaleFactor: 1,
  });
  await size(SIZES.at(-1));
  const { errorText } = await cdp('Page.navigate', { url: BASE });
  if (errorText) throw new Error(errorText);
  return { cdp, ask, size, info };
}

const CODE = '.pass input[name=code]', PASSWORD = '.pass input[name=password]';
const visible = (selector) => `document.querySelector(${JSON.stringify(selector)})?.checkVisibility()`;
const hasForm = (d) => until('비밀번호 화면', () => d.ask(visible(PASSWORD)));
const start = (d) => d.ask(`${visible('.cover .start')} && !document.querySelector('.cover.gate')`);
const ready = (d) => until('시작 단추', () => start(d));
const note = (d, words) => until(words, () => d.ask(`
  document.querySelector('.pass .note')?.textContent.includes(${JSON.stringify(words)})
`));

async function type(d, selector, value) {
  // 칸을 비운 뒤 크롬으로 글자를 넣습니다.
  await d.ask(`(() => {
    const field = document.querySelector(${JSON.stringify(selector)});
    field.focus({ preventScroll: true });
    field.select();
  })()`);
  await d.cdp('Input.insertText', { text: value });
  assert.ok(await d.ask(`document.querySelector(${JSON.stringify(selector)}).value
    === ${JSON.stringify(value)}`), '입력 칸에 글자가 들어가지 않았어요.');
}

async function submit(d, password, code) {
  if (code !== undefined) await type(d, CODE, code);
  await type(d, PASSWORD, password);
  assert.ok(await d.ask(`(() => {
    const button = document.querySelector('.pass .enter');
    if (!button || button.disabled) return false;
    button.click();
    return true;
  })()`), '들어가기 단추를 누를 수 없어요.');
}

function fail(err) {
  failed = true;
  console.log(`✗ ${current} ${String(err.message || err).replace(/\s+/g, ' ')}`);
}

async function check(name, run) {
  current = name;
  await run();
  console.log(`✓ ${name}`);
}

async function layouts(d, name, count) {
  for (const size of SIZES) {
    const [label, width, height] = size;
    try {
      await check(`${name} ${label} ${width}×${height}`, async () => {
        await d.size(size);
        await until('화면 크기와 글꼴', () => d.ask(`innerWidth === ${width}
          && innerHeight === ${height} && document.fonts.status === 'loaded'`));
        const outside = await d.ask(`(() => {
          const form = document.querySelector('.pass');
          const fields = [...form.querySelectorAll('input, button:not([hidden])')];
          const box = form.getBoundingClientRect();
          if (fields.length !== ${count}) return ['입력 칸이나 단추가 없어요.'];
          return fields.filter((field) => {
            const r = field.getBoundingClientRect();
            return !field.checkVisibility() || !r.width || !r.height
              || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight
              || r.left < box.left || r.top < box.top || r.right > box.right || r.bottom > box.bottom;
          }).map((field) => field.name || field.textContent);
        })()`);
        if (shots) {
          const { data } = await d.cdp('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(shots, `${name}-${label}.png`), Buffer.from(data, 'base64'));
        }
        assert.equal(outside.length, 0, `화면 밖으로 나갔어요 (${outside.join(', ')}).`);
      });
    } catch (err) { fail(err); }
  }
}

async function online() {
  current = '첫 기기 열기';
  const first = await device();
  await check('설정 번호와 새 비밀번호 칸', async () => {
    await hasForm(first);
    assert.ok(await first.ask(`${visible(CODE)}
      && document.querySelector('${PASSWORD}').autocomplete === 'new-password'`));
  });
  await layouts(first, '처음-설정', 3);
  await check('틀린 설정 번호 안내', async () => {
    await submit(first, WORD, 'test-wrong');
    await note(first, '설정 번호가 달라요');
  });
  await check('비밀번호 설정 후 시작 단추', async () => {
    await submit(first, WORD, SETUP);
    await ready(first);
  });
  await check('새로고침 후에도 시작 단추', async () => {
    const before = await first.ask('performance.timeOrigin');
    await first.cdp('Page.reload', { ignoreCache: true });
    await until('새로 열린 화면', () => first.ask(`performance.timeOrigin !== ${before}`));
    await ready(first);
  });

  current = '다른 기기 열기';
  const other = await device();
  await check('다른 기기에서는 비밀번호 칸만', async () => {
    await hasForm(other);
    assert.ok(await other.ask(`!document.querySelector('${CODE}')
      && document.querySelector('${PASSWORD}').autocomplete === 'current-password'`));
  });
  await layouts(other, '다시-입장', 3);
  await check('짧거나 틀린 비밀번호 안내', async () => {
    await submit(other, '12');
    await note(other, '숫자 네 자리');
    assert.equal(gate.wrong, 0, '짧은 비밀번호를 저장소로 보냈어요.');
    await submit(other, WRONG);
    await until('오답 처리', () => gate.wrong === 1);
    await note(other, '비밀번호가 달라요');
  });
  await check('맞는 비밀번호로 들어가기', async () => {
    await submit(other, WORD);
    await ready(other);
  });

  current = '쉬는 안내용 기기 열기';
  const locked = await device();
  await check('열 번 틀린 뒤 다음 제출에서 쉬는 안내', async () => {
    await hasForm(locked);
    for (let i = 1; i <= 10; i++) {
      await submit(locked, WRONG);
      await until('오답 처리', () => gate.wrong === i);
      await note(locked, '비밀번호가 달라요');
    }
    await submit(locked, WORD);
    await note(locked, '잠시 쉬고 있어요');
    assert.ok(!await start(locked), '쉬는 동안 시작 단추가 나왔어요.');
  });
  await layouts(locked, '쉬는-안내', 3);
  await check('쉬는 동안에도 도움 없이 놀기', async () => {
    await locked.ask("document.querySelector('.pass .link').click()");
    await ready(locked);
  });
}

const deadline = setTimeout(() => {
  fail(new Error('29초 안에 끝나지 않았어요.'));
  chrome?.kill();
  process.exit(1);
}, 29000);

try {
  const bundle = fs.readFileSync(path.join(root, 'server/momo-helper.ts'));
  await import(`data:text/javascript;base64,${bundle.toString('base64')}`);
  assert.equal(typeof serve, 'function', '묶음에서 온라인 연결을 찾지 못했어요.');
  if (shots) fs.mkdirSync(shots, { recursive: true });
  await launch();
  try { await online(); } catch (err) { fail(err); }
  await check('연결이 없으면 비밀번호 없이 시작', async () => {
    const offline = await device(true);
    await ready(offline);
    assert.ok(offline.info.blocked > 0, '온라인 연결 요청을 끊지 못했어요.');
  });
} catch (err) {
  fail(err);
} finally {
  if (socket?.readyState === WebSocket.OPEN) await Promise.race([
    send('Browser.close').catch(() => {}), wait(300),
  ]);
  socket?.close();
  if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
    const exit = new Promise((ok) => chrome.once('exit', ok));
    chrome.kill();
    await Promise.race([exit, wait(400)]);
  }
  if (profile) {
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); }
    catch { /* 크롬이 아직 붙잡고 있으면 임시 폴더에 남습니다 */ }
  }
  clearTimeout(deadline);
}
process.exitCode = failed ? 1 : 0;
