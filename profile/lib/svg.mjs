// Card wrapper + CSS keyframe animation helper.
// Every card loops: build, hold, clear, build again. The delay of each element is baked into its
// own keyframes (animation-delay would only apply to the first loop).
import { esc } from './util.mjs';
import { subsetFor } from './font.mjs';

const KINDS = {
  pop: { from: 'opacity:0;transform:scale(.2)', toT: 'scale(1)', origin: 'center', ease: 'cubic-bezier(.34,1.56,.64,1)' },
  fade: { from: 'opacity:0', toT: null, origin: 'center', ease: 'ease-out' },
  drop: { from: 'opacity:0;transform:translateY(-30px)', toT: 'translateY(0)', origin: 'center', ease: 'cubic-bezier(.3,1.3,.6,1)' },
  flip: { from: 'opacity:0;transform:scaleX(0)', toT: 'scaleX(1)', origin: 'center', ease: 'cubic-bezier(.3,1.3,.6,1)' },
  slide: { from: 'opacity:0;transform:translateX(-26px)', toT: 'translateX(0)', origin: 'center', ease: 'ease-out' },
  down: { from: 'opacity:1;transform:scaleY(0)', toT: 'scaleY(1)', origin: 'center top', ease: 'linear' },
  flash: { origin: 'center', ease: 'ease-in-out' },
};

export class Anim {
  constructor(loop) {
    this.T = loop;
    this.clearAt = loop - 1.2;
    this.clearDur = 0.6;
    this.rules = new Map();
  }

  // Returns a class name for an element that appears at `start` seconds.
  cls(kind, start, dur = 0.35) {
    const s = Math.max(0, Math.round(start * 20) / 20);
    const key = `${kind}|${s}|${dur}`;
    if (this.rules.has(key)) return this.rules.get(key).name;
    const K = KINDS[kind];
    const T = this.T;
    const p = (v) => +((v / T) * 100).toFixed(3);
    const name = 'a' + this.rules.size.toString(36);
    let kf;
    if (kind === 'flash') {
      kf = `0%,${p(s)}%{opacity:0}${p(s + dur / 2)}%{opacity:1}${p(s + dur)}%,100%{opacity:0}`;
    } else {
      const e = Math.min(s + dur, this.clearAt - 0.05);
      const toT = K.toT ? `transform:${K.toT};` : '';
      kf =
        `0%,${p(s)}%{${K.from}}` +
        `${p(e)}%,${p(this.clearAt)}%{opacity:1;${toT}}` +
        `${p(this.clearAt + this.clearDur)}%,100%{opacity:0;${toT}}`;
    }
    const css =
      `.${name}{animation:k${name} ${T}s ${K.ease} infinite;transform-box:fill-box;transform-origin:${K.origin}}` +
      `@keyframes k${name}{${kf}}`;
    this.rules.set(key, { name, css });
    return name;
  }

  css() {
    if (!this.rules.size) return '';
    const body = [...this.rules.values()].map((r) => r.css).join('');
    return `@media (prefers-reduced-motion:no-preference){${body}}`;
  }
}

export class Card {
  constructor({ w, h, mode, th, loop = 12, title, desc }) {
    this.w = w;
    this.h = h;
    this.mode = mode;
    this.th = th;
    this.title = title;
    this.desc = desc ?? title;
    this.body = [];
    this.chars = { 400: new Set(), 700: new Set() };
    this.anim = new Anim(loop);
    this.css = [
      ...th.sq.map((c, i) => `.q${i}{fill:${c}}`),
      ...th.faceShades.map((c, i) => `.f${i}{fill:${c}}`),
      `text{font-family:JB,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}`,
    ];
  }

  a(kind, start, dur) {
    return this.anim.cls(kind, start, dur);
  }

  add(s) {
    this.body.push(s);
  }

  text(x, y, str, { size = 20, weight = 400, fill, anchor = 'start', cls = '', opacity } = {}) {
    const w = weight >= 700 ? 700 : 400;
    for (const ch of String(str)) this.chars[w].add(ch);
    const f = fill ?? this.th.text;
    return (
      `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${f}"` +
      (anchor !== 'start' ? ` text-anchor="${anchor}"` : '') +
      (opacity != null ? ` opacity="${opacity}"` : '') +
      (cls ? ` class="${cls}"` : '') +
      `>${esc(str)}</text>`
    );
  }

  // Small label shown on cards drawn from sample data.
  sampleTag(side = 'right') {
    const left = side === 'left';
    this.add(this.text(left ? 40 : this.w - 24, this.h - 16, 'Sample data', { size: 13, fill: this.th.muted, anchor: left ? 'start' : 'end' }));
  }

  // Card heading: one accent square plus a label.
  heading(label, start = 0.1) {
    const k = this.a('pop', start);
    this.add(`<rect class="q3 ${k}" x="36" y="36" width="14" height="14" rx="3"/>`);
    this.add(this.text(60, 51, label, { size: 26, weight: 700, cls: this.a('fade', start + 0.1) }));
  }

  async finish() {
    let fontCss = '';
    for (const wt of [400, 700]) {
      if (!this.chars[wt].size) continue;
      const f = await subsetFor(wt, [...this.chars[wt]].join(''));
      fontCss += `@font-face{font-family:JB;font-weight:${wt};src:url(data:${f.mime};base64,${f.data.toString('base64')}) format("${f.fmt}")}`;
    }
    const frame = `<rect x=".5" y=".5" width="${this.w - 1}" height="${this.h - 1}" rx="14" fill="${this.th.card}" stroke="${this.th.border}"/>`;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-labelledby="t d">` +
      `<title id="t">${esc(this.title)}</title><desc id="d">${esc(this.desc)}</desc>` +
      `<style>${fontCss}${this.css.join('')}${this.anim.css()}</style>` +
      frame +
      this.body.join('') +
      `</svg>\n`
    );
  }
}
