import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { findSpecies, availableDecorations } from './pets.js';

export function emptyProfile() {
  return { contributions: 0, peak: 0, syncedAt: null, pets: {}, habitats: {}, selected: null };
}

export function emptyState() {
  return { version: 1, active: 'guest', lastAttempt: null, profiles: { guest: emptyProfile() } };
}

export function activeProfile(state) {
  return state.profiles[state.active];
}

export function recordContributions(state, login, count, date = new Date().toISOString()) {
  const key = `github:${login.toLowerCase()}`;
  if (!state.profiles[key]) {
    const firstAccount = Object.keys(state.profiles).length === 1;
    state.profiles[key] = firstAccount ? structuredClone(state.profiles.guest) : emptyProfile();
  }
  state.active = key;
  const profile = activeProfile(state);
  profile.contributions = count;
  profile.peak = Math.max(profile.peak, count);
  profile.syncedAt = date;
  state.lastAttempt = date;
}

export function getHabitat(profile, repo) {
  return profile.habitats[repo.key] ?? {
    species: profile.selected, maxCommits: repo.commits, maxContributors: repo.contributors,
    tag: repo.tag, hidden: [],
  };
}

export function observeHabitat(profile, repo) {
  const habitat = getHabitat(profile, repo);
  habitat.maxCommits = Math.max(habitat.maxCommits, repo.commits);
  habitat.maxContributors = Math.max(habitat.maxContributors, repo.contributors);
  habitat.tag = repo.tag || habitat.tag;
  profile.habitats[repo.key] = habitat;
  return habitat;
}

export function adoptPet(profile, repo, id, name) {
  const pet = findSpecies(id);
  if (!pet || profile.peak < pet.cost) throw new Error('That species is currently locked.');
  if (!profile.pets[id]) {
    const clean = String(name || pet.defaultName).replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 24);
    if (!clean) throw new Error('Choose a name for your critter.');
    profile.pets[id] = { name: clean, adoptedAt: new Date().toISOString(), treats: 0 };
  }
  profile.selected = id;
  observeHabitat(profile, repo).species = id;
  return profile.pets[id];
}

export function feedPet(profile, repo) {
  const pet = profile.pets[getHabitat(profile, repo).species];
  if (!pet) throw new Error('Adopt a critter first.');
  pet.treats += 1;
  return pet;
}

export function toggleDecoration(profile, repo, id) {
  const habitat = observeHabitat(profile, repo);
  if (!availableDecorations(habitat).some((item) => item.id === id)) {
    throw new Error('Earn this decoration by reaching its repository milestone.');
  }
  if (habitat.hidden.includes(id)) {
    habitat.hidden = habitat.hidden.filter((hidden) => hidden !== id);
  } else {
    habitat.hidden.push(id);
  }
}

export function demoState() {
  const state = emptyState();
  recordContributions(state, 'demo', 342);
  const profile = activeProfile(state);
  profile.pets.gecko = { name: 'Pebble', adoptedAt: '2026-01-01', treats: 3 };
  profile.pets.skink = { name: 'Indie', adoptedAt: '2026-01-01', treats: 5 };
  profile.selected = 'skink';
  return state;
}

export class Store {
  constructor({ demo = false, directory = process.env.CRITTER_COMMIT_HOME || path.join(os.homedir(), '.crittercommit') } = {}) {
    this.demo = demo;
    this.directory = directory;
    this.file = path.join(directory, 'state.json');
    this.state = demo ? demoState() : this.read();
  }

  read() {
    try {
      const state = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      if (state.version !== 1 || !state.profiles || !state.profiles[state.active]) {
        throw new Error('Unsupported save format.');
      }
      return state;
    } catch (error) {
      if (error.code === 'ENOENT') return emptyState();
      throw new Error(`Could not read ${this.file}: ${error.message}. Your save was preserved.`);
    }
  }

  refresh() {
    if (!this.demo) this.state = this.read();
    return this.state;
  }

  update(mutate) {
    if (this.demo) {
      mutate(this.state);
      return this.state;
    }
    fs.mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    const lock = path.join(this.directory, 'state.lock');
    let handle;
    const start = Date.now();
    while (handle === undefined) {
      try {
        handle = fs.openSync(lock, 'wx', 0o600);
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        // A crashed writer can leave a lock; live writes take milliseconds.
        try {
          if (Date.now() - fs.statSync(lock).mtimeMs > 60_000) fs.unlinkSync(lock);
        } catch (statError) {
          if (statError.code !== 'ENOENT') throw statError;
        }
        if (Date.now() - start > 2_000) throw new Error('Another Critter Commit session is saving. Try again.');
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 30);
      }
    }
    const temporary = path.join(this.directory, `state-${randomUUID()}.tmp`);
    try {
      const current = this.read();
      mutate(current);
      fs.writeFileSync(temporary, JSON.stringify(current, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
      fs.renameSync(temporary, this.file);
      this.state = current;
      return current;
    } finally {
      try { fs.unlinkSync(temporary); } catch { /* File has been renamed or was never written. */ }
      fs.closeSync(handle);
      fs.unlinkSync(lock);
    }
  }
}
