// pictures/ フォルダの画像を調べて pictures/pictures.json を作り直す。
// すでに書かれている設定(title / colors / detail)はそのまま残す。
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'pictures');
const listPath = join(dir, 'pictures.json');
const IMG = /\.(png|jpe?g|webp|gif)$/i;

let old = [];
if (existsSync(listPath)) {
  try { old = JSON.parse(readFileSync(listPath, 'utf8')); } catch { old = []; }
}
const files = readdirSync(dir).filter((f) => IMG.test(f));
const byFile = new Map(old.filter((e) => e && e.file).map((e) => [e.file, e]));

const list = [];
// 既存の順番を保ち、消えた画像は外す
for (const e of old) if (e && e.file && files.includes(e.file)) list.push(e);
// 新しい画像は後ろに追加(ファイル名順)
for (const f of files.sort()) {
  if (byFile.has(f)) continue;
  list.push({ file: f, title: f.replace(IMG, ''), colors: 12, detail: 'fine' });
}
const out = JSON.stringify(list, null, 2) + '\n';
if (!existsSync(listPath) || readFileSync(listPath, 'utf8') !== out) {
  writeFileSync(listPath, out);
  console.log(`pictures.json を更新しました(${list.length} 枚)`);
} else {
  console.log('変更なし');
}
