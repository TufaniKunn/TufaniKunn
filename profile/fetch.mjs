#!/usr/bin/env node
// Fetch public GitHub stats + contribution calendar via the GraphQL API.
// Without GITHUB_TOKEN this is a no-op: render.mjs falls back to sample data.
import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadConfig, DATA_PATH } from './lib/data.mjs';

const API = 'https://api.github.com/graphql';

const LEVELS = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

function buildQuery(login, from, to) {
  return `
query ProfileCards($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, orderBy: { field: STARGAZERS, direction: DESC }) {
      totalCount
      nodes {
        stargazerCount
        primaryLanguage { name }
        languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;
}

async function main() {
  const token = (process.env.GITHUB_TOKEN || '').trim();
  if (!token) {
    console.log('fetch: GITHUB_TOKEN is not set - skipping live fetch. Run render.mjs to build cards with sample data.');
    return;
  }

  const config = await loadConfig();
  const login = config.github?.username;
  if (!login) throw new Error('profile/config.json is missing github.username');

  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  from.setUTCDate(from.getUTCDate() - 364);

  const res = await fetch(API, {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'tufanikunn-profile-cards',
    },
    body: JSON.stringify({
      query: buildQuery(login, from, now.toISOString()),
      variables: { login, from: from.toISOString(), to: now.toISOString() },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`GitHub GraphQL request failed: ${res.status} ${res.statusText}${text ? ` - ${text.slice(0, 300)}` : ''}`);
  }
  const payload = await res.json();
  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    throw new Error(`GitHub GraphQL errors: ${payload.errors.map((e) => e.message).join('; ')}`);
  }

  const user = payload.data?.user;
  if (!user) throw new Error(`GitHub user "${login}" was not found`);

  const repos = user.repositories || {};
  const nodes = (repos.nodes || []).filter(Boolean);
  const collection = user.contributionsCollection || {};
  const calendar = collection.contributionCalendar || {};
  const weeks = (calendar.weeks || []).map((week) => ({
    days: (week.contributionDays || []).map((day) => ({
      date: day.date,
      count: Number(day.contributionCount) || 0,
      level: LEVELS[day.contributionLevel] ?? 0,
    })),
  }));

  // Aggregate language bytes across public, non-fork repos owned by the user.
  const languageMap = new Map();
  for (const repo of nodes) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge?.node?.name;
      const size = Number(edge?.size) || 0;
      if (!name || size <= 0) continue;
      const prev = languageMap.get(name) || { name, size: 0, color: edge.node.color || null };
      prev.size += size;
      if (!prev.color && edge.node.color) prev.color = edge.node.color;
      languageMap.set(name, prev);
    }
  }
  const languages = [...languageMap.values()].sort((a, b) => b.size - a.size || a.name.localeCompare(b.name));

  const data = {
    schemaVersion: 1,
    source: 'github',
    fetchedAt: now.toISOString(),
    login,
    stats: {
      commits: Number(collection.totalCommitContributions) || 0,
      pullRequests: Number(collection.totalPullRequestContributions) || 0,
      issues: Number(collection.totalIssueContributions) || 0,
      stars: nodes.reduce((sum, repo) => sum + (Number(repo.stargazerCount) || 0), 0),
      repos: Number(repos.totalCount) || nodes.length,
      followers: Number(user.followers?.totalCount) || 0,
    },
    calendar: {
      totalContributions: Number(calendar.totalContributions) || 0,
      weeks,
    },
    languages: languages.map((lang) => ({ name: lang.name, size: lang.size, color: lang.color })),
  };

  await mkdir(path.dirname(DATA_PATH), { recursive: true });
  const tmp = `${DATA_PATH}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  await rename(tmp, DATA_PATH);

  console.log(`fetch: wrote profile/data/github.json for @${login} (${data.calendar.totalContributions} contributions, ${languages.length} languages, ${data.stats.repos} public repos).`);
}

main().catch((err) => {
  console.error(`fetch: ${err?.message || err}`);
  process.exitCode = 1;
});
