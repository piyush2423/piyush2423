import fs from 'node:fs';
import path from 'node:path';
import { rng } from './util.mjs';

// Real data if profile/data/github.json exists, otherwise fixed sample data (labelled on the cards).
export function loadData(root) {
  const f = path.join(root, 'profile/data/github.json');
  if (fs.existsSync(f)) return { ...JSON.parse(fs.readFileSync(f, 'utf8')), sample: false };
  return sampleData();
}

const levelOf = (n) => (n >= 9 ? 4 : n >= 6 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0);

export function sampleData() {
  const rand = rng('sample-data');
  const start = Date.UTC(2025, 0, 5); // a Sunday
  const weeks = [];
  let idx = 0;
  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++, idx++) {
      const date = new Date(start + idx * 86400000).toISOString().slice(0, 10);
      const p = d === 0 || d === 6 ? 0.35 : 0.6;
      let count = rand() < p ? 1 + Math.floor(rand() * rand() * 12) : 0;
      if (idx >= 120 && idx < 159) count = Math.max(count, 1 + Math.floor(rand() * 5)); // one long streak
      if (idx === 364 - 6) count = 0;
      if (idx > 364 - 6) count = Math.max(count, 1 + Math.floor(rand() * 4)); // a current streak
      days.push({ date, count, level: levelOf(count), weekday: d });
    }
    weeks.push(days);
  }
  const total = weeks.flat().reduce((s, d) => s + d.count, 0);
  return {
    sample: true,
    source: 'sample',
    login: 'sample',
    commits: 412,
    prs: 37,
    issues: 12,
    stars: 24,
    repos: 18,
    followers: 9,
    languages: [
      { name: 'Python', color: '#3572A5', size: 71000 },
      { name: 'HTML', color: '#e34c26', size: 13000 },
      { name: 'CSS', color: '#563d7c', size: 9000 },
      { name: 'C', color: '#555555', size: 7000 },
    ],
    calendar: { total, weeks },
  };
}

const dayMs = 86400000;
const t = (iso) => Date.parse(iso + 'T00:00:00Z');

// Totals and streaks over the calendar that the graph shows.
export function analyse(data) {
  const weeks = data.calendar.weeks;
  const days = weeks.flat().sort((a, b) => (a.date < b.date ? -1 : 1));
  const total = days.reduce((s, d) => s + d.count, 0);

  let longest = { len: 0, start: null, end: null };
  let run = null;
  for (const d of days) {
    if (d.count > 0 && run && t(d.date) - t(run.end) === dayMs) {
      run.end = d.date;
      run.len++;
    } else if (d.count > 0) run = { start: d.date, end: d.date, len: 1 };
    else run = null;
    if (run && run.len >= longest.len) longest = { ...run };
  }

  // Current streak: counted back from the latest day; an empty "today" does not break it.
  let current = { len: 0, start: null, end: null };
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  while (i >= 0 && days[i].count > 0) {
    if (!current.len) current.end = days[i].date;
    current.start = days[i].date;
    current.len++;
    i--;
  }
  return { weeks, days, total, longest, current, first: days[0]?.date, last: days.at(-1)?.date };
}
