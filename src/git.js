import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { createHash } from 'node:crypto';

function git(cwd, args) {
  const result = spawnSync('git', ['-C', cwd, ...args], {
    encoding: 'utf8', timeout: 4000, maxBuffer: 4 * 1024 * 1024,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', LC_ALL: 'C' },
  });
  return result.status === 0 ? result.stdout.trim() : null;
}

export function repository(cwd = process.cwd()) {
  const top = git(cwd, ['rev-parse', '--show-toplevel']);
  if (!top) {
    return { key: 'personal', name: 'Personal terrarium', branch: '', commits: 0, contributors: 0, tag: '', isRepo: false };
  }
  const common = git(cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
  const identity = path.resolve(cwd, common || top);
  const count = git(cwd, ['rev-list', '--count', '--all']);
  const contributors = git(cwd, ['shortlog', '--all', '-s', '-n', '-e']);
  const tags = git(cwd, ['for-each-ref', '--sort=-creatordate', '--format=%(refname:short)', 'refs/tags']);
  return {
    key: createHash('sha256').update(identity).digest('hex').slice(0, 24),
    name: path.basename(top),
    branch: git(cwd, ['branch', '--show-current']) || 'detached HEAD',
    commits: Number(count) || 0,
    contributors: contributors ? contributors.split('\n').length : 0,
    tag: tags?.split('\n')[0] ?? '',
    isRepo: true,
  };
}

export const demoRepository = {
  key: 'demo-tigersay', name: 'tigersay', branch: 'main', commits: 112, contributors: 3, tag: 'v1.0.0', isRepo: true,
};
