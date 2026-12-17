import { spawnSync } from 'node:child_process';
import { recordContributions } from './state.js';

export function parseContributions(response) {
  const value = JSON.parse(response);
  const viewer = value.data?.viewer;
  const count = viewer?.contributionsCollection?.contributionCalendar?.totalContributions;
  if (value.errors?.length || typeof viewer?.login !== 'string' || !Number.isSafeInteger(count) || count < 0) {
    throw new Error('GitHub did not return a contribution total.');
  }
  return { login: viewer.login, count };
}

export function fetchContributions() {
  const query = 'query { viewer { login contributionsCollection { contributionCalendar { totalContributions } } } }';
  const result = spawnSync('gh', ['api', 'graphql', '--hostname', 'github.com', '-f', `query=${query}`], {
    encoding: 'utf8', timeout: 12_000, maxBuffer: 1024 * 1024,
    env: { ...process.env, GH_PROMPT_DISABLED: '1' },
  });
  if (result.error?.code === 'ENOENT') throw new Error('GitHub CLI is missing. Install gh, then run gh auth login.');
  if (result.status !== 0) throw new Error('GitHub sync unavailable. Check gh auth status and your connection.');
  return parseContributions(result.stdout);
}

export function syncStore(store) {
  if (store.demo) return 'Demo contributions: 342. Your real save is untouched.';
  const result = fetchContributions();
  store.update((state) => recordContributions(state, result.login, result.count));
  return `Synced @${result.login}: ${result.count} contributions in the past year.`;
}

export function maybeSync(store) {
  if (store.demo) return '';
  const lastAttempt = Date.parse(store.state.lastAttempt || '') || 0;
  if (Date.now() - lastAttempt < 12 * 60 * 60 * 1000) return '';
  try {
    return syncStore(store);
  } catch (error) {
    store.update((state) => { state.lastAttempt = new Date().toISOString(); });
    return error.message;
  }
}
