#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { Store, activeProfile, getHabitat, observeHabitat, adoptPet, feedPet, buyDecoration, toggleDecoration } from '../src/state.js';
import { species, findSpecies, decorations, activeEnclosure, COINS_PER_COMMIT, unlockedSpecies } from '../src/pets.js';
import { repository, demoRepository } from '../src/git.js';
import { maybeSync, syncStore } from '../src/github.js';
import { render } from '../src/screens.js';
import { runInteractive } from '../src/app.js';
import { clean } from '../src/terminal.js';

const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

function usage() {
  console.log(`Critter Commit v${version}
Small critters. Big commits.

Usage: crittercommit [command] [options]

  visit                        Visit your repository's terrarium
  adopt [species] [name]       Open the adoption center or adopt directly
  collection                   See all six species and your collection
  feed                         Give your adopted critter a treat
  shop                         Browse decorations and coin balance
  buy <decoration>             Buy a decoration with Critter Coins
  decorate [decoration]        Place or remove an owned decoration
  stats                        View contributions and repository milestones
  sync                         Refresh the GitHub contribution total

  --demo                       Try a sample terrarium without saving anything
  --no-sync                    Skip automatic GitHub refresh
  --color / --no-color           Override terminal color detection
  --snapshot                   Print an ANSI screen for a screenshot or preview
  --width N --height N         Set snapshot dimensions (112 × 36 by default)
  -h, --help                   Show this help
  -v, --version                Show version

Species: gecko, frog, snake, bearded-dragon, skink, tarantula
Decorations: water, plant, rock, stones, hide, log, cork, backdrop, flag, gem

Use arrow keys and Enter to adopt. Press B for shop, D to decorate, ? for shortcuts.
Earn 5 Critter Coins per new repository commit after adoption.
GitHub sync uses a signed-in GitHub CLI (gh auth login).
You can adopt the free leopard gecko offline.
`);
}

function options(args) {
  const flags = { demo: false, noSync: false, snapshot: false, color: null, width: 112, height: 36, help: false, version: false };
  const words = [];
  for (let index = 0; index < args.length; index += 1) {
    const value = args[index];
    if (value === '--demo') flags.demo = true;
    else if (value === '--no-sync') flags.noSync = true;
    else if (value === '--snapshot') flags.snapshot = true;
    else if (value === '--color') flags.color = true;
    else if (value === '--no-color') flags.color = false;
    else if (value === '-h' || value === '--help') flags.help = true;
    else if (value === '-v' || value === '--version') flags.version = true;
    else if (value === '--width' || value === '--height') {
      const number = Number(args[++index]);
      if (!Number.isInteger(number) || number < 1 || number > 200) throw new Error(`Invalid ${value}.`);
      flags[value.slice(2)] = number;
    } else if (value.startsWith('-')) throw new Error(`Unknown option: ${value}`);
    else words.push(value);
  }
  return { ...flags, command: words[0], args: words.slice(1) };
}

function plain(store, repo, view, message) {
  const profile = activeProfile(store.state);
  const habitat = getHabitat(profile, repo);
  console.log('CRITTER COMMIT · ' + clean(repo.name));
  console.log(`${profile.contributions} contributions in the past year · ${unlockedSpecies(profile).length}/6 species unlocked`);
  if (view === 'collection' || view === 'adopt') {
    for (const pet of species) {
      const name = profile.pets[pet.id]?.name;
      console.log(`  ${pet.id.padEnd(16)} ${name ? 'Adopted · ' + clean(name) : profile.peak >= pet.cost ? 'Available' : `Locked · ${pet.cost} contributions`}`);
    }
    console.log('Use crittercommit adopt <species> <name> to adopt directly.');
  } else if (view === 'decorate' || view === 'shop') {
    const enclosure = activeEnclosure(habitat);
    console.log(`${habitat.coins} Critter Coins · +${COINS_PER_COMMIT} per new repository commit`);
    if (!profile.pets[habitat.species]) {
      console.log('Adopt a critter first to start building its home.');
    } else {
      for (const item of decorations) {
        const status = enclosure.placed.includes(item.id) ? 'placed'
          : enclosure.owned.includes(item.id) ? 'owned' : `${item.price} coins`;
        console.log(`  ${item.id.padEnd(12)} ${item.name} · ${status}`);
      }
      console.log(view === 'shop' ? 'Use crittercommit buy <decoration> to purchase an item.'
        : 'Use crittercommit decorate <decoration> to place or remove an owned item.');
    }
  } else {
    const pet = findSpecies(habitat.species);
    const animal = pet && profile.pets[pet.id];
    console.log(animal ? `${clean(animal.name)} · ${pet.name} · ${animal.treats} treats` : 'Adopt your first pet with crittercommit adopt gecko <name>.');
    console.log(`${repo.commits} repository commits · ${repo.contributors} contributors · ${habitat.coins} Critter Coins`);
    if (view === 'stats') console.log(`Peak: ${profile.peak} contributions · Last sync: ${profile.syncedAt || 'Never'}`);
  }
  if (message) console.log(clean(message));
}

function main() {
  const args = options(process.argv.slice(2));
  if (args.help) return usage();
  if (args.version) return console.log(version);
  const commands = ['visit', 'adopt', 'collection', 'feed', 'shop', 'buy', 'decorate', 'stats', 'sync'];
  if (args.command && !commands.includes(args.command)) throw new Error(`Unknown command: ${args.command}. Run crittercommit --help.`);
  const store = new Store({ demo: args.demo });
  const repo = args.demo ? demoRepository : repository();
  if (args.command === 'sync') {
    console.log(syncStore(store));
    store.update((state) => observeHabitat(activeProfile(state), repo));
    return;
  }
  const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY && !args.snapshot);
  let message = '';
  if (!args.noSync && !args.demo && (interactive || args.command === 'adopt' && args.args.length > 0)) {
    message = maybeSync(store);
  }

  let view = args.command || (args.demo ? 'adopt' : getHabitat(activeProfile(store.state), repo).species ? 'visit' : 'adopt');
  if (view === 'adopt' && args.args.length) {
    const [id, ...name] = args.args;
    if (!findSpecies(id)) throw new Error('Unknown species. Run crittercommit --help to see the list.');
    store.update((state) => adoptPet(activeProfile(state), repo, id, name.join(' ')));
    console.log(`Adopted ${clean(activeProfile(store.state).pets[id].name)} the ${findSpecies(id).name}!`);
    return;
  }
  if (view === 'feed') {
    let pet;
    store.update((state) => { pet = feedPet(activeProfile(state), repo); });
    console.log(`${clean(pet.name)} enjoyed a little treat.`);
    return;
  }
  if (view === 'buy' || view === 'shop' && args.args.length) {
    if (args.args.length !== 1) throw new Error('Use crittercommit buy <decoration>.');
    let item;
    store.update((state) => { item = buyDecoration(activeProfile(state), repo, args.args[0]); });
    console.log(`Bought ${item.name} for ${item.price} coins. Use crittercommit decorate ${item.id} to place it.`);
    return;
  }
  if (view === 'decorate' && args.args.length) {
    if (args.args.length !== 1) throw new Error('Use crittercommit decorate <decoration>.');
    let placed;
    store.update((state) => { placed = toggleDecoration(activeProfile(state), repo, args.args[0]); });
    console.log(placed ? 'Decoration placed.' : 'Decoration stored in your inventory.');
    return;
  }
  if (args.args.length) throw new Error('Unexpected argument. Run crittercommit --help.');

  if (args.demo || !args.snapshot) {
    store.update((state) => observeHabitat(activeProfile(state), repo));
  }

  if (args.snapshot) {
    const initialSelection = view === 'adopt' || view === 'collection'
      ? Math.max(0, species.findIndex((pet) => pet.id === getHabitat(activeProfile(store.state), repo).species))
      : 0;
    const canvas = render({ state: store.state, repo, view, selection: initialSelection, width: args.width, height: args.height, message, demo: store.demo });
    console.log(canvas.ansi(args.color ?? true));
  } else if (interactive) {
    // Start the UI on the preselected animal in the demo's collection.
    runInteractive({ store, repo, initialView: view, initialMessage: message, useColor: args.color ?? !process.env.NO_COLOR });
  } else {
    plain(store, repo, view, message);
  }
}

try {
  main();
} catch (error) {
  console.error('Critter Commit: ' + clean(error.message));
  process.exitCode = 1;
}
