import readline from 'node:readline';
import { render, gridLayout } from './screens.js';
import { species, decorations } from './pets.js';
import { activeProfile, adoptPet, feedPet, toggleDecoration, observeHabitat, getHabitat } from './state.js';
import { syncStore } from './github.js';
import { repository } from './git.js';

export function runInteractive({ store, repo, initialView, initialMessage = '', useColor = true }) {
  const input = process.stdin;
  const output = process.stdout;
  let currentRepo = repo;
  let view = initialView;
  let selection = Math.max(0, species.findIndex((pet) => pet.id === getHabitat(activeProfile(store.state), currentRepo).species));
  let message = initialMessage;
  let naming = null;
  let previousView = null;
  let previousSelection = 0;
  let tick = 0;
  let closed = false;
  let timer;

  const dimensions = () => ({
    width: Math.max(1, Math.min(140, (output.columns || 80) - 1)),
    height: Math.max(1, Math.min(44, output.rows || 24)),
  });

  function draw() {
    if (closed) return;
    const canvas = render({ state: store.state, repo: currentRepo, view, selection, naming, tick, message, demo: store.demo, ...dimensions() });
    output.write('\x1b[0m\x1b[H' + canvas.ansi(useColor));
  }

  function changeView(next) {
    view = next;
    const profile = activeProfile(store.state);
    const habitat = getHabitat(profile, currentRepo);
    if (next === 'adopt' || next === 'collection') {
      selection = Math.max(0, species.findIndex((pet) => pet.id === habitat.species));
    } else {
      selection = 0;
    }
    message = '';
  }

  function assign(pet, name) {
    store.update((state) => adoptPet(activeProfile(state), currentRepo, pet.id, name));
    changeView('visit');
    message = `Welcome home, ${activeProfile(store.state).pets[pet.id].name}!`;
  }

  function refreshLocal() {
    store.refresh();
    if (!store.demo) {
      currentRepo = repository();
      store.update((state) => observeHabitat(activeProfile(state), currentRepo));
    }
  }

  function sync() {
    message = 'Syncing GitHub contributions…';
    draw();
    try {
      message = syncStore(store);
    } finally {
      refreshLocal();
    }
  }

  function toggleHelp() {
    if (view === 'help') {
      view = previousView || 'visit';
      selection = previousSelection;
      previousView = null;
    } else {
      previousView = view;
      previousSelection = selection;
      view = 'help';
    }
    message = '';
  }

  function quit() {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    input.removeListener('keypress', keypress);
    output.removeListener('resize', resize);
    process.removeListener('SIGTERM', quit);
    process.removeListener('SIGHUP', quit);
    process.removeListener('exit', restore);
    restore();
    input.pause();
  }

  function restore() {
    if (input.isTTY) input.setRawMode(false);
    output.write('\x1b[0m\x1b[?25h\x1b[?1049l');
  }

  function resize() {
    output.write('\x1b[0m\x1b[2J');
    draw();
  }

  function keypress(character, key = {}) {
    if (key.ctrl && key.name === 'c') {
      quit();
      return;
    }
    try {
      if (naming) {
        if (key.name === 'escape') naming = null;
        else if (key.name === 'return') {
          const choice = naming;
          naming = null;
          assign(choice.species, choice.name.trim() || choice.species.defaultName);
        } else if (key.name === 'backspace') naming.name = [...naming.name].slice(0, -1).join('');
        else if (character && !key.ctrl && !key.meta && /^[\p{L}\p{N} _.'-]+$/u.test(character) && naming.name.length < 24) {
          naming.name = (naming.name + character).slice(0, 24);
        }
        draw();
        return;
      }

      if (key.name === 'q') {
        quit();
        return;
      }
      if (character === '?' || key.name === 'h' || (key.name === 'escape' && view === 'help')) {
        toggleHelp();
        draw();
        return;
      }
      if (key.name === 'escape') {
        quit();
        return;
      }
      // Read the latest save before any interaction. Other terminal sessions
      // can update the same repository's animal and decorations.
      store.refresh();
      const profile = activeProfile(store.state);
      if (view === 'adopt' || view === 'collection') {
        const { columns } = gridLayout(dimensions().width, dimensions().height);
        const offsets = { left: -1, right: 1, up: -columns, down: columns };
        if (key.name in offsets) {
          selection = Math.max(0, Math.min(species.length - 1, selection + offsets[key.name]));
        } else if (/^[1-6]$/.test(character || '')) {
          selection = Number(character) - 1;
        } else if (key.name === 'return') {
          const pet = species[selection];
          if (profile.peak < pet.cost) {
            message = `${pet.cost - profile.peak} more contributions to unlock ${pet.name.toLowerCase()}.`;
          } else if (profile.pets[pet.id]) {
            assign(pet, profile.pets[pet.id].name);
          } else {
            naming = { species: pet, name: '' };
          }
        }
      }
      if (view === 'decorate') {
        if (key.name === 'up') selection = Math.max(0, selection - 1);
        if (key.name === 'down') selection = Math.min(decorations.length - 1, selection + 1);
        if (key.name === 'return') {
          store.update((state) => toggleDecoration(activeProfile(state), currentRepo, decorations[selection].id));
          message = 'Habitat updated.';
        }
      }
      if (key.name === 'a') changeView('adopt');
      if (key.name === 'c') changeView('collection');
      if (key.name === 'v') changeView('visit');
      if (key.name === 'd') changeView('decorate');
      if (key.name === 'i') changeView('stats');
      if (key.name === 's') sync();
      if (key.name === 'r') {
        refreshLocal();
        message = 'Local repository and pet refreshed.';
      }
      if (key.name === 'f') {
        let name;
        store.update((state) => { name = feedPet(activeProfile(state), currentRepo).name; });
        changeView('visit');
        message = `${name} enjoyed a little treat.`;
      }
    } catch (error) {
      message = error.message;
    }
    draw();
  }

  try {
    output.write('\x1b[0m\x1b[?1049h\x1b[?25l\x1b[2J');
    readline.emitKeypressEvents(input);
    input.setRawMode(true);
    input.resume();
    input.on('keypress', keypress);
    output.on('resize', resize);
    process.on('SIGTERM', quit);
    process.on('SIGHUP', quit);
    process.on('exit', restore);
    timer = setInterval(() => {
      tick += 1;
      // Atomic saves allow multiple open windows to pick up changes the next
      // time the UI redraws, without requiring a GitHub connection.
      try {
        store.refresh();
      } catch (error) {
        message = error.message;
      }
      draw();
    }, 1100);
    draw();
  } catch (error) {
    quit();
    throw error;
  }
}
