import crypto from 'node:crypto';
import { Card } from './svg.mjs';
import { pixelText } from './pixelfont.mjs';
import { icon } from './icons.mjs';
import { rng, fmt, fmtInt, wrap, trunc, fmtDate, monthName } from './util.mjs';

const CW = { 26: 15.6, 22: 13.2 }; // monospace advance widths we rely on (0.6 em)
const adv = (size) => size * 0.6;

/* ------------------------------------------------------------------ 1. header */
export async function header(ctx, mode) {
  const { cfg } = ctx;
  const th = ctx.themes[mode];
  const c = new Card({
    w: 1280,
    h: 420,
    mode,
    th,
    loop: 13,
    title: `${cfg.displayName} - ${cfg.role}`,
    desc: `${cfg.displayName}, ${cfg.role}, ${cfg.location}. A portrait and the name ${cfg.headerName} drawn as grids of squares.`,
  });
  c.css.push('.fl{opacity:0}');

  // Face: 40x40 grid, 7 shades. Shades flip between modes so the face always reads as a face.
  const N = 40;
  const pitch = 9;
  const sz = 7.4;
  const fx = 30;
  const fy = 30;
  const mid = (N - 1) / 2;
  const maxD = Math.hypot(mid, mid);
  for (let r = 0; r < N; r++) {
    for (let col = 0; col < N; col++) {
      const v = ctx.face[r][col];
      const cl = v < 0 ? 'q0' : 'f' + (mode === 'light' ? Math.round((1 - v) * 6) : Math.round(v * 6));
      const k = c.a('pop', 0.1 + (Math.hypot(col - mid, r - mid) / maxD) * 2.2);
      c.add(`<rect class="${cl} ${k}" x="${fx + col * pitch}" y="${fy + r * pitch}" width="${sz}" height="${sz}" rx="1.8"/>`);
    }
  }

  // Name on a grid of squares.
  const name = pixelText(cfg.headerName.slice(0, 8));
  const cols = name.cols + 2;
  const rows = 9;
  const cell = Math.min(22, Math.floor(800 / cols));
  const s2 = cell - 3;
  const gx = 450;
  const gy = 54;
  const rand = rng('header-' + cfg.username);
  for (let gc = 0; gc < cols; gc++) {
    for (let gr = 0; gr < rows; gr++) {
      const x = gx + gc * cell;
      const y = gy + gr * cell;
      const roll = rand();
      const lvl = roll < 0.62 ? 0 : 1;
      const base = c.a('pop', 0.2 + gc * 0.045 + rand() * 0.25);
      c.add(`<rect class="q${lvl} ${base}" x="${x}" y="${y}" width="${s2}" height="${s2}" rx="3"/>`);
      if (name.on.has(`${gc - 1},${gr - 1}`)) {
        const lit = c.a('fade', 2.9 + (gc / cols) * 1.6, 0.25);
        c.add(`<rect class="q3 ${lit}" x="${x}" y="${y}" width="${s2}" height="${s2}" rx="3"/>`);
        const fl = c.a('flash', 4.6 + (gc / cols) * 1.6, 0.8);
        c.add(`<rect class="fl ${fl}" fill="${th.glow}" x="${x}" y="${y}" width="${s2}" height="${s2}" rx="3"/>`);
      }
    }
  }

  const ty = gy + rows * cell + 62;
  c.add(c.text(gx, ty, cfg.role, { size: 34, weight: 700, cls: c.a('fade', 3.2, 0.5) }));
  const lk = c.a('fade', 3.5, 0.5);
  c.add(`<rect class="q3 ${lk}" x="${gx}" y="${ty + 22}" width="12" height="12" rx="2.5"/>`);
  c.add(c.text(gx + 24, ty + 34, cfg.location, { size: 22, fill: th.muted, cls: lk }));
  return c.finish();
}

/* ------------------------------------------------------------------ 2. about */
export async function about(ctx, mode) {
  const { cfg } = ctx;
  const th = ctx.themes[mode];
  const n = cfg.about.length;
  const rowH = 72;
  const y0 = 172;
  const H = y0 + (n - 1) * rowH + 70;
  const c = new Card({
    w: 1280,
    h: H,
    mode,
    th,
    loop: 12,
    title: 'About, as a git log',
    desc: 'About me as git commits, newest first: ' + cfg.about.map((a) => `${a.message} (${a.date})`).join('; '),
  });

  [1, 2, 3].forEach((q, i) => c.add(`<rect class="q${q}" x="${28 + i * 20}" y="24" width="12" height="12" rx="3"/>`));
  c.add(c.text(104, 36, `~/${cfg.username}  git log --graph`, { size: 18, fill: th.muted }));
  c.add(`<rect x="0" y="52" width="1280" height="1" fill="${th.border}"/>`);

  const pk = c.a('fade', 0.3, 0.4);
  c.add(c.text(40, 112, '$', { size: 26, weight: 700, fill: th.accent, cls: pk }));
  c.add(c.text(40 + adv(26) * 2, 112, 'git log --graph --oneline', { size: 26, cls: pk }));

  const lineTop = y0 - 22;
  const lineBot = y0 + (n - 1) * rowH + 34;
  c.add(`<rect class="q2 ${c.a('down', 1.0, n * 0.8)}" x="70" y="${lineTop}" width="4" height="${lineBot - lineTop}" rx="2"/>`);

  cfg.about.forEach((item, i) => {
    const y = y0 + i * rowH;
    const t = 1.2 + i * 0.8;
    const hash = crypto.createHash('sha1').update(`${item.message}|${item.date}`).digest('hex').slice(0, 7);
    c.add(`<rect class="${i === 0 ? 'q4' : 'q3'} ${c.a('pop', t)}" x="63" y="${y - 9}" width="18" height="18" rx="4"/>`);
    const k = c.a('slide', t + 0.1, 0.4);
    let x = 112;
    c.add(c.text(x, y + 8, hash, { size: 26, weight: 700, fill: th.accent, cls: k }));
    x += hash.length * adv(26) + 20;
    if (i === 0) {
      const label = '(HEAD -> main)';
      const w = label.length * adv(22) + 24;
      c.add(`<rect class="q1 ${k}" x="${x}" y="${y - 16}" width="${w}" height="36" rx="8"/>`);
      c.add(c.text(x + 12, y + 8, label, { size: 22, weight: 700, fill: th.text, cls: k }));
      x += w + 18;
    }
    const dateW = item.date.length * adv(22);
    const maxChars = Math.floor((1240 - dateW - 30 - x) / adv(26));
    c.add(c.text(x, y + 8, trunc(item.message, maxChars), { size: 26, cls: k }));
    c.add(c.text(1240, y + 8, item.date, { size: 22, fill: th.muted, anchor: 'end', cls: k }));
  });
  return c.finish();
}

/* ------------------------------------------------------------------ 3. stack */
export async function stack(ctx, mode) {
  const { cfg } = ctx;
  const th = ctx.themes[mode];
  const per = 8;
  const tile = 136;
  const gap = 16;
  const n = cfg.stack.length;
  const rows = Math.max(1, Math.ceil(n / per));
  const H = 96 + rows * (tile + gap) - gap + 40;
  const c = new Card({
    w: 1280,
    h: H,
    mode,
    th,
    loop: 13,
    title: 'Stack',
    desc: 'Tools I use: ' + cfg.stack.map((s) => s.name).join(', '),
  });
  c.heading('Stack');
  for (let i = 0; i < rows * per; i++) {
    const x = 40 + (i % per) * (tile + gap);
    const y = 96 + Math.floor(i / per) * (tile + gap);
    const s = cfg.stack[i];
    if (!s) {
      c.add(`<rect class="q0 ${c.a('pop', 0.6 + i * 0.18)}" fill-opacity=".45" x="${x}" y="${y}" width="${tile}" height="${tile}" rx="14"/>`);
      continue;
    }
    const k = c.a('flip', 0.6 + i * 0.18, 0.45);
    const size = Math.min(20, Math.floor(116 / (s.name.length * 0.6)));
    c.add(
      `<g class="${k}"><rect class="q0" x="${x}" y="${y}" width="${tile}" height="${tile}" rx="14" stroke="${th.border}"/>` +
        icon({ slugs: s.icon, fallback: s.fallback }, x + tile / 2 - 27, y + 22, 54, th.accent) +
        c.text(x + tile / 2, y + 114, s.name, { size, weight: 700, anchor: 'middle' }) +
        `</g>`,
    );
  }
  return c.finish();
}

/* ------------------------------------------------------------------ 4. stats */
export async function stats(ctx, mode) {
  const { data } = ctx;
  const th = ctx.themes[mode];
  const W = 630;
  const H = 430;
  const items = [
    ['commits', data.commits],
    ['PRs', data.prs],
    ['issues', data.issues],
    ['stars', data.stars],
    ['repos', data.repos],
  ];
  const c = new Card({
    w: W,
    h: H,
    mode,
    th,
    loop: 11,
    title: 'GitHub stats',
    desc: 'GitHub totals: ' + items.map(([l, v]) => `${v} ${l}`).join(', ') + (data.sample ? ' (sample data)' : ''),
  });
  c.heading('Stats');
  const max = Math.max(...items.map(([, v]) => v), 1);
  const base = H - 70;
  const blockH = 22;
  const step = 26;
  const colPitch = (W - 72) / items.length;
  items.forEach(([label, v], i) => {
    const cx = 36 + colPitch * i + colPitch / 2;
    const blocks = v <= 0 ? 0 : Math.max(1, Math.round((Math.log10(v + 1) / Math.log10(max + 1)) * 10));
    const t0 = 0.4 + i * 0.25;
    for (let b = 0; b < blocks; b++) {
      const lvl = Math.min(4, 1 + Math.floor((b * 4) / blocks));
      const k = c.a('drop', t0 + b * 0.09);
      c.add(`<rect class="q${lvl} ${k}" x="${cx - 32}" y="${base - (b + 1) * step + (step - blockH)}" width="64" height="${blockH}" rx="4"/>`);
    }
    const top = base - blocks * step;
    c.add(c.text(cx, top - 10, fmt(v), { size: 24, weight: 700, anchor: 'middle', cls: c.a('fade', t0 + blocks * 0.09 + 0.1) }));
    c.add(c.text(cx, base + 30, label, { size: 18, fill: th.muted, anchor: 'middle', cls: c.a('fade', t0, 0.4) }));
  });
  c.add(`<rect x="36" y="${base + 4}" width="${W - 72}" height="2" rx="1" fill="${th.border}"/>`);
  if (data.sample) c.sampleTag();
  return c.finish();
}

/* ------------------------------------------------------------------ 5. languages */
export async function languages(ctx, mode) {
  const { data } = ctx;
  const th = ctx.themes[mode];
  const W = 630;
  const H = 430;
  const total = data.languages.reduce((s, l) => s + l.size, 0) || 1;
  const top = data.languages.slice(0, 4);
  const rest = data.languages.slice(4);
  const entries = top.map((l) => ({ name: l.name, share: l.size / total }));
  const restShare = rest.reduce((s, l) => s + l.size, 0) / total;
  if (restShare > 0) entries.push({ name: 'Other', share: restShare });

  // Largest-remainder rounding so the 100 squares add up exactly.
  const raw = entries.map((e) => e.share * 100);
  const sq = raw.map(Math.floor);
  let left = 100 - sq.reduce((a, b) => a + b, 0);
  raw
    .map((v, i) => [v - Math.floor(v), i])
    .sort((a, b) => b[0] - a[0])
    .slice(0, left)
    .forEach(([, i]) => sq[i]++);
  const lvls = [3, 4, 2, 1];
  const cls = (i) => (entries[i].name === 'Other' ? 'q0' : 'q' + lvls[i]);

  const c = new Card({
    w: W,
    h: H,
    mode,
    th,
    loop: 12,
    title: 'Languages',
    desc: 'Language mix, each square is 1%: ' + entries.map((e, i) => `${e.name} ${sq[i]}%`).join(', ') + (data.sample ? ' (sample data)' : ''),
  });
  c.heading('Languages');
  const gx = 36;
  const gy = 84;
  let idx = 0;
  entries.forEach((e, i) => {
    for (let k = 0; k < sq[i]; k++, idx++) {
      const x = gx + (idx % 10) * 32;
      const y = gy + Math.floor(idx / 10) * 32;
      const a = c.a('pop', 0.3 + idx * 0.04, 0.3);
      const edge = cls(i) === 'q0' ? ` stroke="${th.border}"` : '';
      c.add(`<rect class="${cls(i)} ${a}" x="${x}" y="${y}" width="28" height="28" rx="5"${edge}/>`);
    }
  });
  entries.forEach((e, i) => {
    const y = 108 + i * 64;
    const k = c.a('fade', 0.5 + i * 0.5, 0.4);
    const edge = cls(i) === 'q0' ? ` stroke="${th.border}"` : '';
    c.add(`<rect class="${cls(i)} ${k}" x="392" y="${y - 16}" width="20" height="20" rx="4"${edge}/>`);
    c.add(c.text(424, y, trunc(e.name, 11), { size: 22, weight: 700, cls: k }));
    c.add(c.text(424, y + 26, `${sq[i]}%`, { size: 18, fill: th.muted, cls: k }));
  });
  if (data.sample) c.sampleTag();
  return c.finish();
}

/* ------------------------------------------------------------------ 6. streak */
export async function streak(ctx, mode) {
  const { an, data } = ctx;
  const th = ctx.themes[mode];
  const W = 1280;
  const H = 340;
  const c = new Card({
    w: W,
    h: H,
    mode,
    th,
    loop: 14,
    title: 'Contribution streak',
    desc: `${an.total} contributions in the past year, current streak ${an.current.len} days, longest streak ${an.longest.len} days` + (data.sample ? ' (sample data)' : ''),
  });
  c.css.push(`.qh{fill:${th.hi}}`);
  c.heading('Streak');

  const weeks = an.weeks;
  const cell = 13;
  const pitch = Math.min(17, 897 / weeks.length);
  const gx = 40;
  const gy = 130;
  const pos = new Map();
  let lastMonth = -1;
  let lastLabelCol = -10;
  weeks.forEach((w, ci) => {
    const month = Number(w[0].date.slice(5, 7)) - 1;
    if (month !== lastMonth && ci - lastLabelCol >= 3) {
      c.add(c.text(gx + ci * pitch, gy - 12, monthName(month), { size: 14, fill: th.muted, cls: c.a('fade', 0.2 + ci * 0.04, 0.3) }));
      lastLabelCol = ci;
    }
    lastMonth = month;
    w.forEach((d) => {
      const x = gx + ci * pitch;
      const y = gy + d.weekday * 17;
      pos.set(d.date, [x, y]);
      const lvl = Math.min(3, d.level);
      c.add(`<rect class="q${lvl} ${c.a('pop', 0.15 + ci * 0.04, 0.3)}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5"/>`);
    });
  });

  // Longest streak lights up one day at a time.
  if (an.longest.len > 0) {
    const days = an.days.filter((d) => d.date >= an.longest.start && d.date <= an.longest.end);
    const step = Math.min(0.12, 3.2 / days.length);
    days.forEach((d, i) => {
      const [x, y] = pos.get(d.date);
      c.add(`<rect class="qh ${c.a('pop', 2.8 + i * step, 0.25)}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5"/>`);
    });
  }

  // Legend under the graph.
  const ly = gy + 7 * 17 + 34;
  let lx = gx;
  c.add(c.text(lx, ly + 11, 'Less', { size: 14, fill: th.muted }));
  lx += 4 * adv(14) + 10;
  for (let q = 0; q < 4; q++, lx += 17) c.add(`<rect class="q${q}" x="${lx}" y="${ly}" width="${cell}" height="${cell}" rx="2.5"/>`);
  c.add(c.text(lx + 4, ly + 11, 'More', { size: 14, fill: th.muted }));
  lx += 4 + 4 * adv(14) + 34;
  c.add(`<rect class="qh" x="${lx}" y="${ly}" width="${cell}" height="${cell}" rx="2.5"/>`);
  c.add(c.text(lx + 22, ly + 11, 'Longest streak', { size: 14, fill: th.muted }));

  // Numbers beside the graph.
  const range = (s) => (s.len ? `${fmtDate(s.start, s.start.slice(0, 4) !== s.end.slice(0, 4))} - ${fmtDate(s.end)}` : 'no streak yet');
  const blocks = [
    [fmtInt(an.total), 'Total contributions', `${fmtDate(an.first, an.first.slice(0, 4) !== an.last.slice(0, 4))} - ${fmtDate(an.last)}`],
    [`${an.current.len}`, 'Current streak', range(an.current)],
    [`${an.longest.len}`, 'Longest streak', range(an.longest)],
  ];
  blocks.forEach(([num, label, sub], i) => {
    const y = 106 + i * 82;
    const k = c.a('fade', 3.0 + i * 0.35, 0.5);
    c.add(`<rect class="q${[1, 2, 3][i]} ${k}" x="978" y="${y - 32}" width="6" height="64" rx="3"/>`);
    c.add(c.text(1000, y, num, { size: 40, weight: 700, cls: k }));
    c.add(c.text(1000, y + 24, label, { size: 17, cls: k }));
    c.add(c.text(1000, y + 44, sub, { size: 14, fill: th.muted, cls: k }));
  });
  if (data.sample) c.sampleTag('left');
  return c.finish();
}

/* ------------------------------------------------------------------ 7. projects */
export async function projectsHeading(ctx, mode) {
  const { cfg } = ctx;
  const th = ctx.themes[mode];
  const c = new Card({
    w: 1280,
    h: 112,
    mode,
    th,
    loop: 12,
    title: 'Projects',
    desc: `Projects from github.com/${cfg.username}`,
  });
  c.heading('Projects');
  c.add(c.text(36, 90, `Selected work from github.com/${cfg.username}`, { size: 18, fill: th.muted, cls: c.a('fade', 0.4, 0.5) }));
  const rand = rng('projects-heading');
  for (let i = 0; i < 20; i++) {
    const lvl = 1 + Math.floor(rand() * 4);
    c.add(`<rect class="q${lvl} ${c.a('pop', 0.3 + i * 0.08)}" x="${1280 - 36 - 20 * 22 + i * 22}" y="40" width="18" height="18" rx="4"/>`);
  }
  return c.finish();
}

export async function project(ctx, mode, i) {
  const p = ctx.cfg.projects[i];
  const th = ctx.themes[mode];
  const W = 630;
  const H = 270;
  const c = new Card({
    w: W,
    h: H,
    mode,
    th,
    loop: 11 + (i % 2),
    title: p.placeholder ? 'Next project, coming soon' : p.name,
    desc: p.placeholder ? 'Placeholder for a future project.' : `${p.name}: ${p.description} ${p.language ? 'Main language ' + p.language + '. ' : ''}Tags: ${(p.tags ?? []).join(', ')}.`,
  });
  const rand = rng('project-' + (p.name ?? i));
  const dx = W - 36 - 7 * 12 + 3;
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row < 3; row++) {
      const lvl = p.placeholder ? 0 : Math.floor(rand() * rand() * 5);
      c.add(`<rect class="q${lvl} ${c.a('pop', 0.2 + col * 0.08 + row * 0.04)}" x="${dx + col * 12}" y="${32 + row * 12}" width="9" height="9" rx="2"/>`);
    }
  }
  if (p.placeholder) {
    c.add(`<rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="10" fill="none" stroke="${th.border}" stroke-width="2" stroke-dasharray="7 7"/>`);
    c.add(c.text(32, 66, 'Next project', { size: 28, weight: 700, fill: th.muted, cls: c.a('fade', 0.3, 0.4) }));
    c.add(c.text(32, 108, 'Coming soon.', { size: 20, fill: th.muted, cls: c.a('fade', 0.6, 0.4) }));
    return c.finish();
  }
  const nameSize = Math.min(30, Math.floor(470 / (p.name.length * 0.6)));
  c.add(c.text(32, 66, p.name, { size: nameSize, weight: 700, cls: c.a('fade', 0.3, 0.4) }));
  wrap(p.description, 46, 3).forEach((line, li) => {
    c.add(c.text(32, 112 + li * 28, line, { size: 20, fill: th.muted, cls: c.a('fade', 0.6 + li * 0.15, 0.4) }));
  });
  if (p.language) {
    const lk = c.a('pop', 1.0);
    c.add(`<rect class="q3 ${lk}" x="32" y="182" width="14" height="14" rx="3"/>`);
    c.add(c.text(56, 195, p.language, { size: 20, weight: 700, cls: c.a('fade', 1.1, 0.4) }));
  }
  let tx = 32;
  (p.tags ?? []).slice(0, 3).forEach((tag, ti) => {
    const w = tag.length * adv(16) + 24;
    const k = c.a('pop', 1.3 + ti * 0.15);
    c.add(`<rect class="q0 ${k}" x="${tx}" y="214" width="${w}" height="32" rx="7" stroke="${th.border}"/>`);
    c.add(c.text(tx + 12, 235, tag, { size: 16, fill: th.muted, cls: c.a('fade', 1.4 + ti * 0.15, 0.3) }));
    tx += w + 10;
  });
  return c.finish();
}

/* ------------------------------------------------------------------ 8. links */
export async function link(ctx, mode, i) {
  const l = ctx.cfg.links[i];
  const th = ctx.themes[mode];
  const c = new Card({ w: 300, h: 96, mode, th, loop: 10, title: l.label, desc: `${l.label} link` });
  c.add(`<rect class="q0 ${c.a('pop', 0.2)}" x="20" y="20" width="56" height="56" rx="12" stroke="${th.border}"/>`);
  c.add(`<g class="${c.a('fade', 0.5, 0.4)}">${icon({ slugs: l.icon, fallback: l.fallback }, 32, 32, 32, th.accent)}</g>`);
  c.add(c.text(96, 52, l.label, { size: 26, weight: 700, cls: c.a('fade', 0.6, 0.4) }));
  [1, 2, 3].forEach((q, k) =>
    c.add(`<rect class="q${q} ${c.a('pop', 1.0 + k * 0.2)}" x="${96 + k * 16}" y="64" width="10" height="10" rx="2.5"/>`),
  );
  return c.finish();
}

/* ------------------------------------------------------------------ 9. footer */
export async function footer(ctx, mode) {
  const th = ctx.themes[mode];
  const c = new Card({
    w: 1280,
    h: 170,
    mode,
    th,
    loop: 11,
    title: 'git push origin main, everything up-to-date',
    desc: 'Footer: git push origin main, a progress bar of squares, then Everything up-to-date.',
  });
  const cmd = '$ git push origin main';
  [...cmd].forEach((ch, i) => {
    if (ch === ' ') return;
    c.add(c.text(40 + i * adv(26), 56, ch, { size: 26, weight: ch === '$' ? 700 : 400, fill: ch === '$' ? th.accent : th.text, cls: c.a('fade', 0.3 + i * 0.07, 0.02) }));
  });
  const n = 46;
  const bar = c.a('fade', 2.0, 0.3);
  for (let i = 0; i < n; i++) {
    const x = 40 + i * 26;
    c.add(`<rect class="q0 ${bar}" x="${x}" y="82" width="20" height="20" rx="4" stroke="${th.border}"/>`);
    c.add(`<rect class="q3 ${c.a('pop', 2.2 + i * 0.05, 0.25)}" x="${x}" y="82" width="20" height="20" rx="4"/>`);
  }
  const ok = c.a('fade', 4.8, 0.5);
  c.add(`<rect class="q4 ${ok}" x="40" y="124" width="16" height="16" rx="3"/>`);
  c.add(c.text(68, 139, 'Everything up-to-date', { size: 26, weight: 700, fill: th.accent, cls: ok }));
  return c.finish();
}
