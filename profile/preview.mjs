// Local preview: shows every card in light and dark at GitHub's README width (830px).
// Usage: node profile/preview.mjs [port]      (add --no-serve to only write the page)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'profile/cards/manifest.json'), 'utf8'));

const section = (mode) =>
  `<section class="${mode}"><h2>${mode === 'light' ? 'Light mode' : 'Dark mode'}</h2><div class="readme">` +
  manifest.blocks
    .map((b) => {
      const imgs = b.items
        .map((it) => {
          const img = `<img src="../cards/${it.id}-${mode}.svg" alt="${it.alt.replace(/"/g, '&quot;')}" style="width:${it.width}">`;
          return it.href ? `<a href="${it.href}">${img}</a>` : img;
        })
        .join('\n');
      return `<p>${imgs}</p>`;
    })
    .join('\n') +
  `</div></section>`;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Profile README preview</title>
<style>
  body{margin:0;font:15px/1.5 system-ui,sans-serif;background:#888}
  header{padding:14px 24px;background:#222;color:#fff;position:sticky;top:0;z-index:2}
  header a{color:#9cf;margin-left:14px}
  main{display:flex;flex-wrap:wrap;gap:0;justify-content:center}
  section{padding:24px 32px;flex:0 0 auto}
  section.light{background:#fff;color:#1f2328}
  section.dark{background:#0d1117;color:#e6edf3}
  h2{margin:0 0 16px;font-size:14px;letter-spacing:.06em;text-transform:uppercase;opacity:.6}
  .readme{width:830px}
  .readme p{margin:0 0 16px;text-align:center;font-size:0;line-height:0}
  .readme img{height:auto;vertical-align:top}
  .readme img + img, .readme a + a{margin-left:1.5%}
  .readme p:has(img[style*="23%"]){display:flex;justify-content:center;gap:2%}
</style></head>
<body>
<header>README preview at 830px <a href="#light">light</a><a href="#dark">dark</a></header>
<main>
${section('light').replace('<section class="light">', '<section class="light" id="light">')}
${section('dark').replace('<section class="dark">', '<section class="dark" id="dark">')}
</main></body></html>
`;

fs.mkdirSync(path.join(root, 'profile/preview'), { recursive: true });
fs.writeFileSync(path.join(root, 'profile/preview/index.html'), html);
console.log('Wrote profile/preview/index.html');

if (!process.argv.includes('--no-serve')) {
  const port = Number(process.argv.find((a) => /^\d+$/.test(a))) || 4173;
  const types = { '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json' };
  http
    .createServer((req, res) => {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = path.join(root, rel === '/' ? '/profile/preview/index.html' : rel);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404).end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    })
    .listen(port, () => console.log(`Preview: http://localhost:${port}/`));
}
