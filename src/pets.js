import { readFileSync } from 'node:fs';

export const species = [
  {
    id: 'gecko', name: 'Leopard gecko', cost: 0, habitat: 'desert', defaultName: 'Pebble',
    behavior: ['Peeking out of a hide', 'Licking an eyeball', 'Resting on a warm rock'],
    messages: ['Your gecko survived the merge conflict.', 'Tiny feet. Enormous opinions.'],
  },
  {
    id: 'frog', name: 'Tree frog', cost: 25, habitat: 'tropical', defaultName: 'Sprout',
    behavior: ['Climbing the glass', 'Watching for bugs', 'Enjoying the mist'],
    messages: ['Your frog has jumped to another branch.', 'Ribbit. Pull request approved.'],
  },
  {
    id: 'snake', name: 'Corn snake', cost: 75, habitat: 'woodland', defaultName: 'Noodle',
    behavior: ['Coiling up', 'Flicking a tongue', 'Exploring the leaf litter'],
    messages: ['Your snake is working on a really long function.', 'No legs. Still shipping.'],
  },
  {
    id: 'bearded-dragon', name: 'Bearded dragon', cost: 150, habitat: 'desert', defaultName: 'Oliver',
    behavior: ['Basking', 'Giving you the side-eye', 'Watching the room'],
    messages: ['Your bearded dragon is judging your commit message.', 'One approving head bob.'],
  },
  {
    id: 'skink', name: 'Blue-tongued skink', cost: 300, habitat: 'woodland', defaultName: 'Indie',
    behavior: ['Basking', 'Sticking out a blue tongue', 'Investigating the substrate'],
    messages: ['Your skink has reviewed your code. It has no opinions.', 'Supervisor is on rock duty.'],
  },
  {
    id: 'tarantula', name: 'Tarantula', cost: 500, habitat: 'arboreal', defaultName: 'Silk',
    behavior: ['Building a web', 'Peeking out of cork bark', 'Sitting perfectly still'],
    messages: ['Your tarantula is doing some web development of its own.', 'Eight legs. Zero bugs.'],
  },
];

export const sprites = JSON.parse(readFileSync(new URL('../assets/sprites.json', import.meta.url), 'utf8'));
export const findSpecies = (id) => species.find((pet) => pet.id === id);
export const unlockedSpecies = (profile) => species.filter((pet) => profile.peak >= pet.cost);

export const COINS_PER_COMMIT = 5;

export const decorations = [
  { id: 'water', name: 'Water dish', price: 5, description: 'A little pool of blue.' },
  { id: 'plant', name: 'Live plant', price: 10, description: 'A splash of leafy green.' },
  { id: 'rock', name: 'Basking rock', price: 10, description: 'A sunny, textured stone.' },
  { id: 'stones', name: 'Stepping stones', price: 15, description: 'A path across the substrate.' },
  { id: 'hide', name: 'Cave hide', price: 20, description: 'A cozy retreat for your critter.' },
  { id: 'log', name: 'Driftwood', price: 25, description: 'A weathered log to explore.' },
  { id: 'cork', name: 'Cork bark', price: 30, description: 'A tall piece of textured bark.' },
  { id: 'backdrop', name: 'Natural backdrop', price: 35, description: 'Turn the plain wall into a natural landscape.' },
  { id: 'flag', name: 'Version flag', price: 40, description: 'A tiny banner for a big milestone.' },
  { id: 'gem', name: 'Golden trophy', price: 50, description: 'A shiny tribute to everything you shipped.' },
];

export const findDecoration = (id) => decorations.find((item) => item.id === id);

export function activeEnclosure(habitat) {
  return habitat.enclosures?.[habitat.species] ?? { owned: [], placed: [] };
}

export function ownedDecorations(habitat) {
  return decorations.filter((item) => activeEnclosure(habitat).owned.includes(item.id));
}

// Only used when recovering decorations earned in v0.1.x saves.
export function legacyDecorationIds(habitat) {
  const ids = [];
  for (const [id, threshold] of [['plant', 10], ['hide', 25], ['log', 50], ['gem', 100]]) {
    if (habitat.maxCommits >= threshold) ids.push(id);
  }
  if (habitat.tag) ids.push('flag');
  if (habitat.maxContributors > 1) ids.push('stones');
  return ids;
}
