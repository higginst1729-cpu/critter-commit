import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { Store, emptyState, activeProfile, recordContributions, adoptPet, feedPet, getHabitat, observeHabitat, toggleDecoration } from '../src/state.js';
import { species, availableDecorations, unlockedSpecies } from '../src/pets.js';
import { repository, demoRepository } from '../src/git.js';
import { parseContributions, syncStore } from '../src/github.js';
import { render } from '../src/screens.js';
import { Canvas } from '../src/terminal.js';

const cli = new URL('../bin/crittercommit.js', import.meta.url).pathname;
const personal = { key: 'personal', name: 'Personal terrarium', commits: 0, contributors: 0, tag: '', isRepo: false };

function temporary(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'critter-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test('contribution tiers remain unlocked when the rolling calendar shrinks', () => {
  const state = emptyState();
  assert.deepEqual(unlockedSpecies(activeProfile(state)).map(p => p.id), ['gecko']);
  recordContributions(state, 'Tanya', 342);
  assert.equal(unlockedSpecies(activeProfile(state)).length, 5);
  recordContributions(state, 'tanya', 12);
  assert.equal(activeProfile(state).contributions, 12);
  assert.equal(activeProfile(state).peak, 342);
  assert.equal(unlockedSpecies(activeProfile(state)).length, 5);
  recordContributions(state, 'other-account', 8);
  assert.equal(unlockedSpecies(activeProfile(state)).length, 1);
});

test('adoption is gated, repository selection is independent, and treats are preserved', () => {
  const state = emptyState();
  const profile = activeProfile(state);
  assert.throws(() => adoptPet(profile, personal, 'skink', 'Indie'), /locked/);
  adoptPet(profile, personal, 'gecko', 'Pebble');
  recordContributions(state, 'test', 500);
  const signedIn = activeProfile(state);
  assert.equal(signedIn.pets.gecko.name, 'Pebble');
  adoptPet(signedIn, demoRepository, 'skink', 'Indie');
  assert.equal(getHabitat(signedIn, personal).species, 'gecko');
  assert.equal(getHabitat(signedIn, demoRepository).species, 'skink');
  feedPet(signedIn, demoRepository);
  assert.equal(signedIn.pets.skink.treats, 1);
  adoptPet(signedIn, demoRepository, 'skink', 'Different name');
  assert.equal(signedIn.pets.skink.name, 'Indie');
});

test('milestones persist and decorations can be hidden or restored', () => {
  const profile = activeProfile(emptyState());
  const habitat = observeHabitat(profile, demoRepository);
  assert.equal(availableDecorations(habitat).length, 6);
  observeHabitat(profile, { ...demoRepository, commits: 4, contributors: 1, tag: '' });
  assert.equal(habitat.maxCommits, 112);
  assert.equal(habitat.tag, 'v1.0.0');
  toggleDecoration(profile, demoRepository, 'hide');
  assert.deepEqual(habitat.hidden, ['hide']);
  toggleDecoration(profile, demoRepository, 'hide');
  assert.deepEqual(habitat.hidden, []);
  assert.throws(() => toggleDecoration(profile, personal, 'gem'), /milestone/);
});

test('local saves survive reopening, and demo mode never touches a save', (t) => {
  const directory = temporary(t);
  const store = new Store({ directory });
  store.update(s => adoptPet(activeProfile(s), personal, 'gecko', 'Mango'));
  assert.equal(activeProfile(new Store({ directory }).state).pets.gecko.name, 'Mango');
  new Store({ demo: true, directory }).update(s => feedPet(activeProfile(s), demoRepository));
  assert.equal(activeProfile(new Store({ directory }).state).pets.gecko.treats, 0);
  const before = fs.readFileSync(path.join(directory, 'state.json'), 'utf8');
  assert.throws(() => store.update(s => adoptPet(activeProfile(s), personal, 'tarantula', 'Silk')));
  assert.equal(fs.readFileSync(path.join(directory, 'state.json'), 'utf8'), before);
});

test('GitHub data parsing accepts the official calendar field and rejects errors', () => {
  const response = JSON.stringify({ data: { viewer: { login: 'test', contributionsCollection: { contributionCalendar: { totalContributions: 300 } } } } });
  assert.deepEqual(parseContributions(response), { login: 'test', count: 300 });
  assert.throws(() => parseContributions('{"errors":[{"message":"Unauthorized"}]}'), /contribution total/);
});

test('sync uses the authenticated gh query and saves a permanent unlock', (t) => {
  const directory = temporary(t);
  const bin = path.join(directory, 'bin');
  fs.mkdirSync(bin);
  const stub = `#!/usr/bin/env node
const args = process.argv.slice(2);
if (args[0] !== 'api' || args[1] !== 'graphql' || !args.some(x => x.includes('totalContributions'))) process.exit(1);
console.log(JSON.stringify({data:{viewer:{login:'fixture',contributionsCollection:{contributionCalendar:{totalContributions:500}}}}}));
`;
  fs.writeFileSync(path.join(bin, 'gh'), stub, { mode: 0o755 });
  const result = spawnSync(process.execPath, [cli, 'sync'], {
    cwd: directory,
    encoding: 'utf8',
    env: { ...process.env, PATH: bin + path.delimiter + process.env.PATH, CRITTER_COMMIT_HOME: path.join(directory, 'save') },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /500 contributions/);
  const store = new Store({ directory: path.join(directory, 'save') });
  assert.equal(activeProfile(store.state).peak, 500);
  assert.equal(unlockedSpecies(activeProfile(store.state)).length, 6);
});

test('repository reader observes commits and tags, including nested directories', (t) => {
  const directory = temporary(t);
  function git(...args) {
    const result = spawnSync('git', ['-C', directory, ...args], {
      encoding: 'utf8',
      env: { ...process.env, GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.invalid', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.invalid' },
    });
    assert.equal(result.status, 0, result.stderr);
  }
  git('init', '-q');
  git('commit', '--allow-empty', '-m', 'initial');
  git('tag', 'v0.1.0');
  fs.mkdirSync(path.join(directory, 'nested'));
  const observed = repository(directory);
  assert.equal(observed.commits, 1);
  assert.equal(observed.contributors, 1);
  assert.equal(observed.tag, 'v0.1.0');
  assert.equal(repository(path.join(directory, 'nested')).key, observed.key);
});

test('every sprite and screen renders within normal terminal dimensions', () => {
  const state = new Store({ demo: true }).state;
  for (const [width, height] of [[112, 36], [79, 24], [36, 23], [20, 10]]) {
    for (const view of ['adopt', 'collection', 'visit', 'stats', 'decorate', 'help']) {
      for (const selection of [0, 5]) {
        const canvas = render({ state, repo: demoRepository, view, selection, width, height });
        assert.equal(canvas.cells.length, height);
        assert(canvas.cells.every(row => row.length === width));
        assert.equal(canvas.ansi().split('\r\n').length, height);
        if (width >= 36 && height >= 23 && ['adopt', 'collection', 'visit'].includes(view)) {
          assert(canvas.cells.some(row => row.some(cell => cell.char === '▀')));
        }
      }
    }
  }
  assert.equal(species.length, 6);
});

test('offline CLI adoption and feeding are usable without an account', (t) => {
  const directory = temporary(t);
  const env = { ...process.env, CRITTER_COMMIT_HOME: directory };
  const execute = (...args) => spawnSync(process.execPath, [cli, ...args, '--no-sync'], { cwd: directory, env, encoding: 'utf8' });
  assert.equal(execute('adopt', 'tarantula', 'Silk').status, 1);
  assert.equal(execute('adopt', 'gecko', 'Mango').status, 0);
  assert.equal(execute('feed').status, 0);
  assert.match(execute('visit').stdout, /Mango · Leopard gecko · 1 treats/);
});

test('transparent cells use the terminal default and both sprite half-block directions', () => {
  const canvas = new Canvas(4, 2);
  canvas.write(0, 0, 'a');
  canvas.pixelImage(0, 1, [
    [null, '#ff9900', '#ff9900', null],
    ['#99ff00', null, '#99ff00', null],
  ]);
  assert.equal(canvas.cells[0][0].bg, null);
  assert.deepEqual(canvas.cells[1][0], { char: '▄', fg: '#99ff00', bg: null });
  assert.deepEqual(canvas.cells[1][1], { char: '▀', fg: '#ff9900', bg: null });
  assert.deepEqual(canvas.cells[1][2], { char: '▀', fg: '#ff9900', bg: '#99ff00' });
  assert.equal(canvas.cells[1][3].bg, null);
  assert.match(canvas.ansi(), /;49m/);
  assert.doesNotMatch(canvas.ansi(), /48;2;23;26;33m/);
  assert.doesNotThrow(() => canvas.ansi(false));
  const demo = new Store({ demo: true });
  const adoption = render({ state: demo.state, repo: demoRepository, demo: true, view: 'adopt', selection: 4 });
  assert(adoption.cells[0].map((cell) => cell.char).join('').includes('DEMO · session only'));
  assert(adoption.cells[35].map((cell) => cell.char).join('').includes('? help'));
  assert.doesNotMatch(adoption.ansi(), /48;2;23;26;33m/);
});

test('open stores refresh a shared repository pet and treats without losing their save', (t) => {
  const directory = temporary(t);
  const first = new Store({ directory });
  const second = new Store({ directory });
  first.update(s => adoptPet(activeProfile(s), demoRepository, 'gecko', 'Mango'));
  second.refresh();
  assert.equal(getHabitat(activeProfile(second.state), demoRepository).species, 'gecko');
  assert.equal(activeProfile(second.state).pets.gecko.name, 'Mango');
  second.update(s => feedPet(activeProfile(s), demoRepository));
  first.refresh();
  assert.equal(activeProfile(first.state).pets.gecko.treats, 1);
  assert.equal(activeProfile(first.state).pets.gecko.name, 'Mango');
});
