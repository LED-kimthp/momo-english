// 놀이 파일마다 문법이 맞는지 먼저 봅니다 (하나만 틀려도 화면이 열리지 않아요)
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(import.meta.dirname, '..');
test('모든 파일의 문법이 맞다', async () => {
  const files = ['js', 'js/games', 'js/gadgets'].flatMap((d) => fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.js')).map((f) => path.join(root, d, f)));
  const errors = await Promise.all(files.map((f) => new Promise((done) => { execFile(process.execPath, ['--check', f], (e, out, err) => done(e ? err : '')); })));
  assert.deepEqual(errors.filter(Boolean), []);
});
