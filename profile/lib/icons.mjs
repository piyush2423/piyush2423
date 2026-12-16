// Logos come from simple-icons. When it has no logo (or isn't installed) a simple line icon is drawn instead.
let si = null;
try {
  si = await import('simple-icons');
} catch {
  si = null;
}

const LINE = {
  github:
    '<circle cx="6" cy="5" r="2.2"/><circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="9" r="2.2"/><path d="M6 7.2v9.6M18 11.2c0 3.6-3.6 4.6-8.2 6.2"/>',
  linkedin:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10.5V16M8 7.7v.01M12 16v-5.5M12 12.6c0-1.4 1-2.2 2.3-2.2 1.4 0 2.2.9 2.2 2.4V16"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  python:
    '<path d="M12 3c-4 0-4 1.5-4 3v2h4.5v1H6.5C4.5 9 3.5 10.5 3.5 12.5s1 3.5 3 3.5H8v-2c0-1.4 1.1-2.5 2.5-2.5H15c1.1 0 2-.9 2-2V6c0-1.5-1.5-3-5-3z"/><path d="M12 21c4 0 4-1.5 4-3v-2h-4.5v-1h6c2 0 3-1.5 3-3.5S19.5 8 17.5 8H16v2c0 1.4-1.1 2.5-2.5 2.5H9c-1.1 0-2 .9-2 2V18c0 1.5 1.5 3 5 3z"/>',
  mysql:
    '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
  html: '<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
  css: '<path d="M9 4C7 4 6 5 6 7v2c0 1.5-1 3-3 3 2 0 3 1.5 3 3v2c0 2 1 3 3 3M15 4c2 0 3 1 3 3v2c0 1.5 1 3 3 3-2 0-3 1.5-3 3v2c0 2-1 3-3 3"/>',
  c: '<path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z"/><path d="M15.5 9.3a4 4 0 1 0 0 5.4"/>',
  code: '<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
};

function brand(slugs) {
  if (!si) return null;
  const all = Object.values(si).filter((i) => i && typeof i === 'object' && i.slug && i.path);
  for (const slug of slugs ?? []) {
    const hit = all.find((i) => i.slug === slug);
    if (hit) return hit.path;
  }
  return null;
}

// Draws an icon at (x, y) in a size x size box.
export function icon({ slugs, fallback }, x, y, size, color) {
  const path = brand(slugs);
  const s = size / 24;
  if (path) return `<g transform="translate(${x} ${y}) scale(${s})"><path d="${path}" fill="${color}"/></g>`;
  const body = LINE[fallback] ?? LINE.code;
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
}

export const hasSimpleIcons = () => Boolean(si);
