// node tools/build.mjs
//  1) files.json  : 오프라인 저장 목록
//  2) dist/모모랑-영어놀이.html : 더블클릭으로 열리는 한 파일짜리 앱 (그림·글꼴·음성 포함)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f));
const list = (dir) => fs.readdirSync(path.join(root, dir)).sort().map((f) => `${dir}/${f}`);
const styles = ['css/style.css', 'css/gadgets.css', 'css/board.css', ...list('css/games')]; // index.html의 순서와 같게
const shell = ['index.html', ...styles, 'manifest.webmanifest', ...list('js').filter((f) => f.endsWith('.js')), ...list('js/games'), ...list('js/gadgets'), ...list('fonts').filter((f) => f.endsWith('.woff2')), ...list('icons'), ...list('art')];
const audio = list('audio');
const hash = crypto.createHash('sha1');
for (const f of [...shell, ...audio]) hash.update(f).update(read(f));
const version = hash.digest('hex').slice(0, 10);
fs.writeFileSync(path.join(root, 'files.json'), JSON.stringify({ version, shell, audio }));
fs.writeFileSync(path.join(root, 'sw.js'), read('sw.js').toString().replace(/const VERSION = '.*?';/, `const VERSION = '${version}';`));

const MIME = { svg: 'image/svg+xml', mp3: 'audio/mpeg', woff2: 'font/woff2', png: 'image/png' };
const data = (f) => `data:${MIME[f.split('.').pop()]};base64,${read(f).toString('base64')}`;
const pack = Object.fromEntries([...list('art'), ...audio].map((f) => [f, data(f)]));

// 모듈들을 순서대로 한 덩어리로 묶습니다 (외부 도구 없이)
const seen = new Map();
const order = [];
function visit(file) {
  if (seen.has(file)) return;
  seen.set(file, `m${seen.size}`);
  const src = read(file).toString();
  for (const m of src.matchAll(/^import .*? from '(.+?)';$/gm)) visit(path.posix.join(path.posix.dirname(file), m[1]));
  order.push(file);
}
visit('js/main.js');
const mod = (file) => {
  const names = [];
  let src = read(file).toString()
    .replace(/^import \* as (\w+) from '(.+?)';$/gm, (_, n, p) => `const ${n} = ${ref(file, p)};`)
    .replace(/^import \{(.+?)\} from '(.+?)';$/gm, (_, n, p) => `const {${n.replace(/ as /g, ': ')}} = ${ref(file, p)};`)
    .replace(/^export (async function|function|const) (\w+)/gm, (_, k, n) => { names.push(n); return `${k} ${n}`; });
  if (/^(import|export) /m.test(src)) throw new Error(`${file}: 묶을 수 없는 import/export`);
  return `const ${seen.get(file)} = (() => {\n${src}\nreturn { ${names.join(', ')} };\n})();`;
};
const ref = (file, p) => seen.get(path.posix.join(path.posix.dirname(file), p));
const js = order.map(mod).join('\n');
const css = styles.map(read).join('\n').replace(/url\(\.\.\/(.+?)\)/g, (_, f) => `url(${data(f)})`);
const html = read('index.html').toString()
  .replace(/^<link rel="(manifest|apple-touch-icon)".*\n/gm, '')
  .replace('href="icons/icon.svg"', () => `href="${data('icons/icon.svg')}"`)
  .replace(/(<link rel="stylesheet" href="css\/.+">\n)+/, () => `<style>\n${css}</style>\n`)
  .replace('<script type="module" src="js/main.js"></script>', () => `<script>globalThis.__PACK__ = ${JSON.stringify(pack)};</script>\n<script>\n'use strict';\n${js.replace(/<\/script/g, '<\\/script')}\n</script>`);
// 온라인 연결(Supabase)에 올릴 한 파일. 모모의 말 가운데 필요한 것만 넣습니다
const { REPLIES, THINGS } = await import('../js/content.js');
const plain = (f) => read(f).toString().replace(/^import .*\n/gm, '').replace(/^export /gm, '');
fs.writeFileSync(path.join(root, 'server/momo-helper.ts'), `// @ts-nocheck\n// npm run build가 server/momo.js로 만든 파일입니다. 직접 고치지 마세요.\nconst REPLIES = ${JSON.stringify(REPLIES.map(({ id, when, text }) => ({ id, when, text })))};\nconst THINGS = ${JSON.stringify(THINGS)};\n${plain('js/claude.js')}\n${plain('server/momo.js')}\nDeno.serve((req) => handle(req, (name) => Deno.env.get(name), (job) => globalThis.EdgeRuntime?.waitUntil?.(job)));\n`);

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = 'dist/모모랑-영어놀이.html';
fs.writeFileSync(path.join(root, out), html);
console.log(`${version}  files ${shell.length + audio.length}  ${out} ${(html.length / 1048576).toFixed(1)}MB`);
