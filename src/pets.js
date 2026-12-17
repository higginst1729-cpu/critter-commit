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

export const decorations = [
  { id: 'plant', name: 'New plant', threshold: 10 },
  { id: 'hide', name: 'Decorative hide', threshold: 25 },
  { id: 'log', name: 'Driftwood', threshold: 50 },
  { id: 'gem', name: 'Milestone trophy', threshold: 100 },
  { id: 'flag', name: 'Version flag', threshold: 0, tag: true },
  { id: 'stones', name: 'Stepping stones', threshold: 0, contributors: true },
];

export function availableDecorations(habitat) {
  return decorations.filter((item) =>
    habitat.maxCommits >= item.threshold &&
    (!item.tag || habitat.tag) &&
    (!item.contributors || habitat.maxContributors > 1));
}
