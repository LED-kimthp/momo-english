// 실제 브라우저에서 놀이를 끝까지 해 보는 점검 (Playwright 필요)
//   node tests/smoke.mjs http://localhost:8080 [스크린샷 폴더] [phone|tablet|wide|extra] [놀이 이름 앞부분]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [base = 'http://localhost:8080', shots, only, match = ''] = process.argv.slice(2);

// 음성 인식 흉내: window.__answer()가 돌려주는 말을 "들었다"고 알려 줍니다.
const fakeSpeech = () => {
  class Fake {
    start() {
      this.t = setTimeout(() => {
        const say = globalThis.__answer?.() ?? null;
        if (say === null) { this.onerror?.({ error: 'no-speech' }); this.onend?.(); return; }
        this.onspeechstart?.();
        const alt = { transcript: say, confidence: 0.9 };
        this.onresult?.({ results: [Object.assign([alt], { isFinal: true })] });
        this.onend?.();
      }, 500);
    }
    stop() { clearTimeout(this.t); this.onend?.(); }
    abort() { clearTimeout(this.t); }
  }
  globalThis.SpeechRecognition = globalThis.webkitSpeechRecognition = Fake;
};

const SIZES = { phone: [390, 844], tablet: [1180, 820], wide: [844, 390] };
const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
let failed = 0;

async function run(name, size, setup, body) {
  if ((only && only !== (setup.extra ? 'extra' : size)) || !name.startsWith(match)) return;
  const ctx = await browser.newContext({ viewport: { width: SIZES[size][0], height: SIZES[size][1] }, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  if (setup.speech) await page.addInitScript(fakeSpeech);
  const store = { duo: false, ...setup.store, set: { auto: false, ...setup.store?.set } }; // 손으로 혼자 노는 방식. 두 아이와 저절로 놀기는 session.mjs에서 봅니다
  await page.addInitScript((s) => { if (!localStorage.getItem('momo-english-1')) localStorage.setItem('momo-english-1', JSON.stringify(s)); }, store);
  const shot = async (n) => {
    if (shots) await page.screenshot({ path: `${shots}/${size}-${name}-${n}.png` });
    // 화면 밖으로 나간 단추가 없는지
    const out = await page.evaluate(() => [...document.querySelectorAll('button:not(.balloon):not(.sticker), .en, .line, .ko')].filter((b) => {
      if (b.closest('dialog')) return false;
      const r = b.getBoundingClientRect();
      return r.width && getComputedStyle(b).visibility !== 'hidden' && (r.left < -2 || r.top < -2 || r.right > innerWidth + 2 || r.bottom > innerHeight + 2);
    }).map((b) => `${b.className}:${b.textContent.slice(0, 12)}`));
    if (out.length) errors.push(`화면 밖(${n}): ${out.join(' / ')}`);
    // 그림이 실제로 보이는지
    const lost = await page.evaluate(() => [...document.querySelectorAll('img.art')].filter((i) => (!i.complete ? false : !i.naturalWidth) || (getComputedStyle(i).visibility !== 'hidden' && i.offsetWidth < 14)).map((i) => i.getAttribute('src')));
    if (lost.length) errors.push(`안 보이는 그림(${n}): ${lost.join(' ')}`);
  };
  const t0 = Date.now();
  try {
    await page.goto(base);
    await page.waitForTimeout(500);
    await shot('0-start');
    await page.click('.start', { force: true });
    await page.waitForTimeout(900);
    await body(page, shot);
  } catch (e) { errors.push(e.message.split('\n')[0]); await shot('fail').catch(() => {}); }
  console.log(`${errors.length ? '✗' : '✓'} ${size} ${name} ${((Date.now() - t0) / 1000).toFixed(0)}s ${errors.join(' | ')}`);
  failed += errors.length;
  await ctx.close();
}
const enter = async (page, name) => { await page.click(`.door.${name}`); await page.waitForSelector(`.room.${name}`, { timeout: 8000 }); await page.waitForTimeout(700); };
const over = (page) => page.locator('.reward').count();
const present = async (page, shot) => {
  await page.waitForTimeout(500);
  await shot('8-gift');
  await page.click('.gift', { force: true });
  await page.waitForSelector('.reward .row:not([hidden])', { timeout: 8000 });
  await shot('9-sticker');
};
const until = async (page, step, ms = 150000) => {
  const t = Date.now();
  while (!(await over(page))) {
    if (Date.now() - t > ms) throw new Error('놀이가 끝나지 않음');
    await step();
    await page.waitForTimeout(150);
  }
};
const pressMic = async (page) => {
  const b = page.locator('.mic-box[data-s=ready] .mic');
  if (await b.count()) { await b.click({ timeout: 1500, force: true }).catch(() => {}); return true; }
  return false;
};

for (const size of Object.keys(SIZES)) {
  await run('say', size, { speech: true }, async (page, shot) => {
    await shot('1-home');
    await enter(page, 'say');
    let n = 0;
    await page.exposeFunction('__log', () => {});
    await page.evaluate(() => { let k = 0; globalThis.__answer = () => [document.querySelector('.scene .en')?.textContent, 'blah blah', null][k++ % 3] ?? null; });
    await until(page, async () => { if (await pressMic(page)) { if (n++ === 0) { await page.waitForTimeout(300); await shot('2-listen'); } } });
    await present(page, shot);
  });
  for (const topic of [0, 1, 2, 3]) await run(`talk${topic}`, size, { speech: true, store: { topic, metName: size !== 'phone' } }, async (page, shot) => {
    await enter(page, 'talk');
    const saw = new Set();
    await page.evaluate(() => { globalThis.__answer = () => { const l = document.querySelector('.says .line')?.textContent; return l && l !== 'Ask me!' ? l : 'zzz'; }; });
    let turn = 0;
    await until(page, async () => {
      const ko = (await page.locator('.says .ko').textContent({ timeout: 1000 }).catch(() => '')) || '';
      const c = page.locator('.choice:not(:disabled)');
      const count = await c.count();
      if (ko && !saw.has(ko) && saw.size < 9) { saw.add(ko); await page.waitForTimeout(450); await shot(`${saw.size}-q`); }
      if (await page.locator('.choice.picked').count() || !count || turn++ % 4 === 0) await pressMic(page);
      else await c.nth(turn % count).click({ timeout: 800, force: true }).catch(() => {});
      await page.waitForTimeout(350);
    });
    await present(page, shot);
  });
  await run('feed', size, { store: { plays: { feed: 2 } } }, async (page, shot) => {
    await enter(page, 'feed');
    let k = 0;
    await until(page, async () => {
      const p = page.locator('.plate:not(.eaten)');
      const n = await p.count();
      if (!n) return;
      if (k === 0 || k === 9) await shot(`1-table${k}`);
      const el = p.nth(k++ % n);
      const a = await el.boundingBox().catch(() => null), m = await page.locator('.momo').boundingBox().catch(() => null);
      if (!a || !m) return;
      if (k % 2) { // 끌어서 먹이기
        await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
        await page.mouse.down();
        await page.mouse.move(m.x + m.width / 2, m.y + m.height * 0.7, { steps: 8 });
        if (k === 1) await shot('2-drag');
        await page.mouse.up();
      } else await el.click({ timeout: 800, force: true }).catch(() => {});
      await page.waitForTimeout(500);
    });
    await present(page, shot);
  });
  for (const plays of [0, 1]) await run(plays ? 'pop-abc' : 'pop-color', size, { store: { plays: { pop: plays } } }, async (page, shot) => {
    await enter(page, 'pop');
    await page.waitForTimeout(3500);
    await shot('1-sky');
    let seen = false;
    await until(page, async () => {
      if (!seen && await page.locator('.reveal').count()) { seen = true; await page.waitForTimeout(500); await shot('2-reveal'); }
      await page.evaluate(() => {
        const text = document.querySelector('.order .line')?.textContent || '';
        const ko = { red: '빨강', orange: '주황', yellow: '노랑', green: '초록', blue: '파랑', purple: '보라', pink: '분홍', brown: '갈색' };
        const want = text.match(/letter (\w)/)?.[1] || ko[text.match(/the (\w+)/)?.[1]];
        const b = [...document.querySelectorAll('.balloon:not(.burst):not(.away)')].find((x) => x.getAttribute('aria-label') === want && x.getBoundingClientRect().top < innerHeight - 60);
        b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      });
    });
    await present(page, shot);
  });
}
// 마이크 녹음 방식(가짜 마이크 소리), 마이크 끔 방식
for (const mic of ['echo', 'off']) await run(`say-${mic}`, 'phone', { extra: true, store: { set: { mic } } }, async (page, shot) => {
  await enter(page, 'say');
  await until(page, async () => { await pressMic(page); });
  await shot('end');
});
await run('stickers', 'tablet', { extra: true, store: { stickers: ['cat', 'lion', 'apple', 'bus', 'sun', 'rainbow', 'tree', 'rocket', 'cow', 'milk', 'flower', 'cloud'].map((id, i) => ({ id, x: 0.08 + (i % 6) * 0.165, y: 0.2 + Math.floor(i / 6) * 0.4 })) } }, async (page, shot) => {
  await shot('1-home');
  await page.click('.book');
  await page.waitForSelector('.room.stickers');
  await page.waitForTimeout(900);
  const s = await page.locator('.sticker').first().boundingBox();
  await page.mouse.move(s.x + 40, s.y + 40); await page.mouse.down(); await page.mouse.move(s.x + 200, s.y + 240, { steps: 5 }); await page.mouse.up();
  const moved = await page.evaluate(() => JSON.parse(localStorage.getItem('momo-english-1')).stickers[0]);
  if (Math.abs(moved.x - 0.08) < 0.02) throw new Error('스티커가 옮겨지지 않음');
  await shot('2-land');
  await page.click('.home');
  await page.waitForSelector('.room.home');
  await page.waitForTimeout(600);
  const g = await page.locator('.gear').boundingBox();
  await page.mouse.move(g.x + 20, g.y + 15); await page.mouse.down(); await page.waitForTimeout(1500); await page.mouse.up();
  await page.waitForSelector('dialog[open]');
  await page.waitForTimeout(200);
  await shot('3-parent');
});
await browser.close();
process.exit(failed ? 1 : 0);
