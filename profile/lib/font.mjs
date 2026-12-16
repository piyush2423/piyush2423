// Cuts JetBrains Mono down to just the characters a card uses.
// Uses subset-font (woff2). If that package is missing it falls back to fontTools (woff).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FILES = {
  400: path.join(root, 'profile/assets/fonts/JetBrainsMono-Regular.ttf'),
  700: path.join(root, 'profile/assets/fonts/JetBrainsMono-Bold.ttf'),
};

let subsetFont;
try {
  subsetFont = (await import('subset-font')).default;
} catch {
  subsetFont = null;
}

const cache = new Map();

export async function subsetFor(weight, text) {
  const chars = [...new Set(text + ' ')].sort().join('');
  const key = `${weight}|${chars}`;
  if (cache.has(key)) return cache.get(key);
  const src = FILES[weight];
  let out;
  if (subsetFont) {
    const data = await subsetFont(fs.readFileSync(src), chars, { targetFormat: 'woff2' });
    out = { data: Buffer.from(data), mime: 'font/woff2', fmt: 'woff2' };
  } else {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sub-'));
    const txt = path.join(tmp, 'chars.txt');
    const dst = path.join(tmp, 'out.woff');
    fs.writeFileSync(txt, chars, 'utf8');
    execFileSync(
      'python3',
      ['-m', 'fontTools.subset', src, `--text-file=${txt}`, '--flavor=woff', '--layout-features=', '--no-hinting', `--output-file=${dst}`],
      { stdio: 'pipe' },
    );
    out = { data: fs.readFileSync(dst), mime: 'font/woff', fmt: 'woff' };
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  cache.set(key, out);
  return out;
}

export const usingSubsetFont = () => Boolean(subsetFont);
