// Turns the photo into an N x N grid. Each cell is -1 (plain background) or a brightness 0..1.
import sharp from 'sharp';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export async function faceGrid(file, crop, N = 40) {
  const WORK = N * 3;
  let img = sharp(file).rotate();
  if (crop) img = img.extract({ left: crop.left, top: crop.top, width: crop.size, height: crop.size });
  const { data } = await img.resize(WORK, WORK, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });

  const px = (x, y) => {
    const i = (y * WORK + x) * 3;
    return [data[i], data[i + 1], data[i + 2]];
  };

  // Background colour = median of the top rows and the upper side edges.
  const seeds = [];
  for (let x = 0; x < WORK; x++) seeds.push([x, 0]);
  for (let y = 0; y < WORK * 0.5; y++) {
    seeds.push([0, y]);
    seeds.push([WORK - 1, y]);
  }
  const med = (k) => {
    const v = seeds.map(([x, y]) => px(x, y)[k]).sort((a, b) => a - b);
    return v[Math.floor(v.length / 2)];
  };
  const bgRef = [med(0), med(1), med(2)];

  // Flood fill from the edges, following the soft gradient of the backdrop.
  const bg = new Uint8Array(WORK * WORK);
  const queue = [];
  for (const [x, y] of seeds) {
    if (dist(px(x, y), bgRef) < 55 && !bg[y * WORK + x]) {
      bg[y * WORK + x] = 1;
      queue.push([x, y]);
    }
  }
  while (queue.length) {
    const [x, y] = queue.pop();
    const c = px(x, y);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= WORK || ny >= WORK || bg[ny * WORK + nx]) continue;
      const n = px(nx, ny);
      if (dist(n, c) < 14 && dist(n, bgRef) < 70) {
        bg[ny * WORK + nx] = 1;
        queue.push([nx, ny]);
      }
    }
  }

  const k = WORK / N;
  const cells = [];
  const lums = [];
  for (let r = 0; r < N; r++) {
    const row = [];
    for (let c = 0; c < N; c++) {
      let bgCount = 0;
      let lum = 0;
      let n = 0;
      for (let y = r * k; y < (r + 1) * k; y++) {
        for (let x = c * k; x < (c + 1) * k; x++) {
          if (bg[y * WORK + x]) bgCount++;
          else {
            const [R, G, B] = px(x, y);
            lum += 0.299 * R + 0.587 * G + 0.114 * B;
            n++;
          }
        }
      }
      if (bgCount / (k * k) >= 0.55 || n === 0) row.push(null);
      else {
        const l = lum / n;
        row.push(l);
        lums.push(l);
      }
    }
    cells.push(row);
  }

  // Local contrast boost so eyes, glasses and mouth stand out from the skin tones.
  const sharp5 = cells.map((row, r) =>
    row.map((l, c) => {
      if (l === null) return null;
      let sum = 0;
      let cnt = 0;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const v = cells[r + dr]?.[c + dc];
          if (v !== undefined && v !== null) {
            sum += v;
            cnt++;
          }
        }
      }
      return l + 1.4 * (l - sum / cnt);
    }),
  );
  cells.forEach((row, r) => row.forEach((_, c) => (cells[r][c] = sharp5[r][c])));
  lums.length = 0;
  cells.forEach((row) => row.forEach((l) => l !== null && lums.push(l)));

  // Spread the tones so the face keeps its contrast: half rank-based, half linear stretch.
  const sorted = [...lums].sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.04)] ?? 0;
  const hi = sorted[Math.floor(sorted.length * 0.96)] ?? 255;
  const rank = (l) => {
    let a = 0;
    let b = sorted.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (sorted[m] < l) a = m + 1;
      else b = m;
    }
    return a / Math.max(1, sorted.length - 1);
  };
  return cells.map((row) =>
    row.map((l) => {
      if (l === null) return -1;
      const lin = Math.min(1, Math.max(0, (l - lo) / (hi - lo || 1)));
      return 0.5 * lin + 0.5 * rank(l);
    }),
  );
}
