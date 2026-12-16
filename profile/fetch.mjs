// Reads public GitHub data for the user in config.json and saves it to profile/data/github.json.
// Needs GITHUB_TOKEN. Without one it prints a message and exits cleanly (render.mjs then uses sample data).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'profile/config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('GITHUB_TOKEN is not set, so nothing was fetched. render.mjs will use labelled sample data.');
  process.exit(0);
}

async function gql(query, variables = {}) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
  const json = await res.json();
  if (json.errors) throw new Error(`GitHub API errors: ${JSON.stringify(json.errors)}`);
  return json.data;
}

const login = cfg.username;

const baseQuery = `
query($login:String!, $cursor:String) {
  user(login:$login) {
    createdAt
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel weekday } }
      }
    }
    repositories(ownerAffiliations: OWNER, isFork: false, first: 100, after: $cursor, orderBy: {field: PUSHED_AT, direction: DESC}) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        stargazerCount
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name color } } }
      }
    }
  }
}`;

try {
  let first = null;
  let cursor = null;
  const repoNodes = [];
  do {
    const data = await gql(baseQuery, { login, cursor });
    first ??= data.user;
    repoNodes.push(...data.user.repositories.nodes);
    const pi = data.user.repositories.pageInfo;
    cursor = pi.hasNextPage ? pi.endCursor : null;
  } while (cursor);

  // Lifetime commits: contributionsCollection covers one year at a time.
  const created = new Date(first.createdAt);
  const now = new Date();
  const years = [];
  for (let y = created.getUTCFullYear(); y <= now.getUTCFullYear(); y++) years.push(y);
  const yearFields = years
    .map((y) => `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") { totalCommitContributions }`)
    .join('\n');
  const yearly = await gql(`query($login:String!){ user(login:$login){ ${yearFields} } }`, { login });
  const commits = years.reduce((sum, y) => sum + (yearly.user[`y${y}`]?.totalCommitContributions ?? 0), 0);

  const langMap = new Map();
  let stars = 0;
  for (const repo of repoNodes) {
    stars += repo.stargazerCount;
    for (const e of repo.languages.edges) {
      const cur = langMap.get(e.node.name) ?? { name: e.node.name, color: e.node.color, size: 0 };
      cur.size += e.size;
      langMap.set(e.node.name, cur);
    }
  }
  const languages = [...langMap.values()].sort((a, b) => b.size - a.size);

  const cal = first.contributionsCollection.contributionCalendar;
  const out = {
    source: 'github',
    login,
    commits,
    prs: first.pullRequests.totalCount,
    issues: first.issues.totalCount,
    stars,
    repos: first.repositories.totalCount,
    followers: first.followers.totalCount,
    languages,
    calendar: {
      total: cal.totalContributions,
      weeks: cal.weeks.map((w) =>
        w.contributionDays.map((d) => ({
          date: d.date,
          count: d.contributionCount,
          level: ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'].indexOf(d.contributionLevel),
          weekday: d.weekday,
        })),
      ),
    },
  };

  fs.mkdirSync(path.join(root, 'profile/data'), { recursive: true });
  fs.writeFileSync(path.join(root, 'profile/data/github.json'), JSON.stringify(out, null, 2));
  console.log(`Saved profile/data/github.json: ${commits} commits, ${out.prs} PRs, ${out.issues} issues, ${stars} stars, ${out.repos} repos.`);
} catch (err) {
  console.error(String(err.message ?? err));
  process.exit(1);
}
