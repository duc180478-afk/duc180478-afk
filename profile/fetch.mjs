import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const configPath = path.join(root, "profile", "config.json");
const outDir = path.join(root, "profile", "data");
const outFile = path.join(outDir, "github.json");

const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const token = process.env.GITHUB_TOKEN;
const username = config.githubUsername;

if (!token) {
  console.log("[fetch] No GITHUB_TOKEN set; skipping live fetch (cards will use sample data).");
  process.exit(0);
}

if (!username || username === "YOUR-USERNAME") {
  console.log("[fetch] Placeholder githubUsername in profile/config.json; skipping live fetch.");
  process.exit(0);
}

const query = `
query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
    pullRequests { totalCount }
    issues { totalCount }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            color
          }
        }
      }
    }
  }
}
`;

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "github-profile-readme-cards"
  },
  body: JSON.stringify({ query, variables: { login: username } })
});

if (!res.ok) {
  console.error(`[fetch] GitHub GraphQL HTTP ${res.status}: ${await res.text()}`);
  process.exit(1);
}

const payload = await res.json();
if (payload.errors) {
  console.error("[fetch] GitHub GraphQL errors:", JSON.stringify(payload.errors, null, 2));
  process.exit(1);
}

const user = payload.data?.user;
if (!user) {
  console.error(`[fetch] User "${username}" not found.`);
  process.exit(1);
}

const repos = user.repositories.nodes || [];
const stars = repos.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

const langMap = new Map();
for (const repo of repos) {
  for (const edge of repo.languages?.edges || []) {
    const name = edge.node?.name;
    if (!name) continue;
    const prev = langMap.get(name) || { name, size: 0, color: edge.node.color || "#888888" };
    prev.size += edge.size || 0;
    langMap.set(name, prev);
  }
}

const languages = [...langMap.values()]
  .sort((a, b) => b.size - a.size)
  .slice(0, 6);

const calendar = user.contributionsCollection.contributionCalendar;
const days = calendar.weeks.flatMap((w) => w.contributionDays);

let longestStreak = 0;
let longestStart = "";
let longestEnd = "";
let run = 0;
let runStart = "";

for (const d of days) {
  if (d.contributionCount > 0) {
    if (run === 0) runStart = d.date;
    run += 1;
    if (run > longestStreak) {
      longestStreak = run;
      longestStart = runStart;
      longestEnd = d.date;
    }
  } else {
    run = 0;
  }
}

let currentStreak = 0;
let currentStart = "";
let currentEnd = "";
for (let i = days.length - 1; i >= 0; i -= 1) {
  const d = days[i];
  if (d.contributionCount > 0) {
    if (currentStreak === 0) currentEnd = d.date;
    currentStart = d.date;
    currentStreak += 1;
  } else if (i === days.length - 1) {
    continue;
  } else {
    break;
  }
}

const output = {
  fetchedAt: new Date().toISOString(),
  username,
  followers: user.followers.totalCount,
  stats: {
    commits: user.contributionsCollection.totalCommitContributions + (user.contributionsCollection.restrictedContributionsCount || 0),
    prs: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    stars,
    repos: user.repositories.totalCount
  },
  languages,
  streak: {
    total: calendar.totalContributions,
    current: currentStreak,
    currentRange: currentStreak > 0 ? `${currentStart} -> ${currentEnd}` : "none",
    longest: longestStreak,
    longestRange: longestStreak > 0 ? `${longestStart} -> ${longestEnd}` : "none",
    weeks: calendar.weeks
  }
};

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(output, null, 2));
console.log(`[fetch] Saved live data for @${username} to ${outFile}`);
