import { Canvas, colors, clip } from './terminal.js';
import { species, findSpecies, decorations, unlockedSpecies, activeEnclosure, ownedDecorations, COINS_PER_COMMIT } from './pets.js';
import { activeProfile, getHabitat } from './state.js';
import { spritePixels, habitatPixels } from './art.js';

export function gridLayout(width, height) {
  const columns = Math.max(1, Math.min(3, Math.floor((width - 4) / 34)));
  const rows = Math.max(1, Math.floor((height - 8) / 14));
  return { columns, rows, pageSize: columns * rows, cardWidth: Math.floor((width - 4 - (columns - 1) * 2) / columns) };
}

function header(canvas, title, profile) {
  canvas.write(2, 0, '$ crittercommit', colors.muted);
  canvas.write(2, 2, 'CRITTER COMMIT', colors.green);
  canvas.write(18, 2, clip('/ ' + title, canvas.width - 19), colors.text);
  const label = `${profile.contributions} contributions · ${unlockedSpecies(profile).length}/6 unlocked`;
  canvas.write(Math.max(2, canvas.width - label.length - 2), 3, clip(label, canvas.width - 4), colors.muted);
  canvas.write(2, 4, '─'.repeat(canvas.width - 4), colors.border);
}

function footer(canvas, message, controls) {
  if (message) canvas.write(2, canvas.height - 3, clip(message, canvas.width - 4), colors.amber);
  const shortcuts = '? help   Q quit';
  const available = canvas.width - shortcuts.length - 6;
  canvas.write(2, canvas.height - 1, clip(controls, available), colors.muted);
  canvas.write(canvas.width - shortcuts.length - 2, canvas.height - 1, shortcuts, colors.green);
}

function adoption(canvas, profile, selection, view, tick, message) {
  const collection = view === 'collection';
  header(canvas, collection ? 'collection' : 'adoption center', profile);
  const { columns, pageSize, cardWidth } = gridLayout(canvas.width, canvas.height);
  const pageStart = Math.floor(selection / pageSize) * pageSize;
  species.slice(pageStart, pageStart + pageSize).forEach((pet, offset) => {
    const index = pageStart + offset;
    const x = 2 + offset % columns * (cardWidth + 2);
    const y = 6 + Math.floor(offset / columns) * 14;
    const active = selection === index;
    const locked = profile.peak < pet.cost;
    const adopted = profile.pets[pet.id];
    canvas.box(x, y, cardWidth, 13, active ? colors.green : colors.border);
    canvas.write(x + 2, y, String(index + 1), active ? colors.green : colors.muted);
    canvas.pixelImage(x + Math.floor((cardWidth - 28) / 2), y + 1, spritePixels(pet.id, active && tick % 5 === 3 ? 1 : 0), locked);
    canvas.center(x, y + 10, cardWidth, pet.name.toUpperCase(), active ? colors.green : locked ? colors.muted : colors.text);
    const cost = pet.cost === 0 ? 'FREE' : String(pet.cost);
    const status = adopted ? `Adopted · ${adopted.name}` : locked ? `${cost} · locked` : `${cost} · available`;
    canvas.center(x, y + 11, cardWidth, status, active ? colors.green : locked ? colors.amber : colors.muted);
  });
  const page = Math.floor(selection / pageSize) + 1;
  const pageCount = Math.ceil(species.length / pageSize);
  footer(canvas, message || (pageCount > 1 ? `Page ${page}/${pageCount} · use arrows to browse` : ''), canvas.width >= 81 ? '← ↑ ↓ → select   Enter adopt/visit   V visit   C collection   S sync' : 'Arrows select   Enter adopt   V visit   C collection');
}

function visit(canvas, profile, repo, tick, message) {
  header(canvas, `habitat / ${repo.name}`, profile);
  const habitat = getHabitat(profile, repo);
  const pet = findSpecies(habitat.species);
  const adopted = pet && profile.pets[pet.id];
  if (!adopted) {
    canvas.center(2, 8, canvas.width - 4, 'Your terrarium is waiting for a critter.', colors.green);
    canvas.center(2, 10, canvas.width - 4, 'Press A to visit the adoption center.');
    footer(canvas, message, 'A adopt   S sync   R refresh');
    return;
  }

  const wide = canvas.width >= 90;
  const availableWidth = wide ? canvas.width - 34 : canvas.width - 4;
  const sceneWidth = Math.min(78, availableWidth);
  const sceneHeight = Math.min(40, 2 * Math.max(10, canvas.height - (wide ? 12 : 13)));
  const sceneY = 6;
  canvas.pixelImage(2, sceneY, habitatPixels(pet, habitat, sceneWidth, sceneHeight, tick));
  const below = sceneY + sceneHeight / 2;
  const panelX = wide ? sceneWidth + 4 : 2;
  const panelY = wide ? sceneY + 1 : below + 1;
  const panelWidth = wide ? canvas.width - panelX - 2 : canvas.width - 4;
  const behavior = pet.behavior[Math.floor(tick / 6) % pet.behavior.length];
  canvas.write(panelX, panelY, clip(adopted.name.toUpperCase() + ' · ' + pet.name, panelWidth), colors.green);
  if (wide) {
    canvas.write(panelX, panelY + 1, clip(behavior, panelWidth), colors.amber);
    canvas.write(panelX, panelY + 3, `${repo.commits} repository commits`, colors.text);
    canvas.write(panelX, panelY + 4, `${repo.contributors} contributors`, colors.muted);
    canvas.write(panelX, panelY + 5, `${adopted.treats} treats received`, colors.muted);
    const enclosure = activeEnclosure(habitat);
    canvas.write(panelX, panelY + 7, 'CRITTER COINS', colors.amber);
    canvas.write(panelX, panelY + 8, `${habitat.coins} coins available`, colors.text);
    canvas.write(panelX, panelY + 9, `+${COINS_PER_COMMIT} per new commit`, colors.muted);
    if (panelY + 11 < canvas.height - 4) {
      canvas.write(panelX, panelY + 11, 'YOUR DECORATIONS', colors.green);
      canvas.write(panelX, panelY + 12, `${enclosure.placed.length} placed · ${enclosure.owned.length} owned`, colors.text);
      const placed = ownedDecorations(habitat).filter(item => enclosure.placed.includes(item.id));
      const slots = Math.max(0, Math.min(placed.length, canvas.height - panelY - 18));
      placed.slice(0, slots).forEach((item, index) => {
        canvas.write(panelX, panelY + 14 + index, clip('✓ ' + item.name, panelWidth), colors.muted);
      });
      if (panelY + 14 + slots < canvas.height - 4) {
        canvas.write(panelX, panelY + 14 + slots, clip('B shop · D decorate', panelWidth), colors.green);
      }
    }
  } else {
    canvas.write(panelX, panelY + 1, clip(`${behavior}  ·  ${habitat.coins} coins  ·  ${adopted.treats} treats`, panelWidth), colors.muted);
  }
  footer(canvas, message || pet.messages[Math.floor(tick / 12) % pet.messages.length], canvas.width >= 76 ? 'B shop   D decorate   F feed   A adopt   I stats   R refresh' : 'B shop   D decor   F feed   R refresh');
}

function decorationMenu(canvas, profile, repo, selection, message, isShop) {
  header(canvas, (isShop ? 'decoration shop' : 'decorate') + ' / ' + repo.name, profile);
  const habitat = getHabitat(profile, repo);
  const pet = findSpecies(habitat.species);
  const adopted = pet && profile.pets[pet.id];
  if (!adopted) {
    canvas.center(2, 8, canvas.width - 4, 'Adopt a critter to start building its home.', colors.green);
    footer(canvas, message, 'A adopt   V visit');
    return;
  }
  const enclosure = activeEnclosure(habitat);
  const wide = canvas.width >= 90 && canvas.height >= 28;
  const listWidth = wide ? Math.floor(canvas.width * 0.48) - 2 : canvas.width - 4;
  const selected = decorations[Math.max(0, Math.min(decorations.length - 1, selection))];
  canvas.write(2, 6, clip(`${habitat.coins} Critter Coins · +${COINS_PER_COMMIT}/new commit`, listWidth), colors.amber);
  canvas.write(2, 7, clip(isShop ? 'Buy items, then press D to place them.' : `${adopted.name}'s items · Enter place/remove`, listWidth), colors.muted);
  const spacing = canvas.height >= 33 ? 2 : 1;
  const slots = Math.min(decorations.length, Math.max(1, Math.floor((canvas.height - 14) / spacing)));
  const start = Math.min(decorations.length - slots, Math.max(0, selection - slots + 1));
  decorations.slice(start, start + slots).forEach((item, offset) => {
    const owned = enclosure.owned.includes(item.id);
    const placed = enclosure.placed.includes(item.id);
    const active = selection === start + offset;
    const status = owned ? placed ? 'placed' : 'owned'
      : isShop ? `${item.price} coins` : `shop · ${item.price}`;
    const label = `${active ? '›' : ' '} ${placed ? '[✓]' : owned ? '[·]' : '[ ]'} ${item.name}`;
    const y = 9 + offset * spacing;
    const statusX = 2 + listWidth - status.length;
    const textColor = active ? colors.green : owned || isShop && habitat.coins >= item.price ? colors.text : colors.muted;
    canvas.write(2, y, clip(label, Math.max(1, statusX - 3)), textColor);
    canvas.write(statusX, y, status, isShop && !owned ? colors.amber : placed ? colors.green : colors.muted);
  });
  const descriptionY = Math.min(canvas.height - 5, 9 + slots * spacing);
  if (slots < decorations.length) {
    canvas.write(2, descriptionY, `${selection + 1}/${decorations.length} · ↑ ↓ browse`, colors.muted);
  }
  if (wide) {
    const x = listWidth + 5;
    const width = canvas.width - x - 2;
    const owned = enclosure.owned.includes(selected.id);
    const placed = enclosure.placed.includes(selected.id);
    const preview = {
      ...habitat, enclosures: {
        ...habitat.enclosures, [habitat.species]: { ...enclosure, placed: [...new Set([...enclosure.placed, selected.id])] },
      },
    };
    canvas.write(x, 6, clip('TERRARIUM PREVIEW', width), colors.green);
    canvas.write(x, 7, clip(placed ? 'Currently placed' : 'Preview · not placed yet', width), colors.muted);
    const sceneHeight = Math.min(32, Math.max(20, 2 * (canvas.height - 17)));
    canvas.pixelImage(x, 9, habitatPixels(pet, preview, width, sceneHeight, 0));
    const detailY = 10 + sceneHeight / 2;
    canvas.write(x, detailY, clip(selected.name, width), colors.green);
    canvas.write(x, detailY + 1, clip(selected.description, width), colors.muted);
    const detail = owned ? placed ? 'Placed in this habitat' : 'Owned · ready to place' : `${selected.price} coins · ${habitat.coins >= selected.price ? 'Affordable' : 'Keep committing!'}`;
    canvas.write(x, detailY + 2, clip(detail, width), colors.amber);
  } else if (slots === decorations.length) {
    canvas.write(2, descriptionY, clip(selected.description, listWidth), colors.muted);
  }
  footer(canvas, message, isShop ? '↑ ↓ select   Enter buy   D decorate   V visit   R refresh' : '↑ ↓ select   Enter place/remove   B shop   V visit   R refresh');
}

function stats(canvas, profile, repo, account, message) {
  header(canvas, 'statistics', profile);
  const habitat = getHabitat(profile, repo);
  const next = species.find((pet) => pet.cost > profile.peak);
  const data = [
    ['GitHub account', account],
    ['Past-year contributions', profile.contributions],
    ['Highest recorded total', profile.peak],
    ['Next species', next ? `${next.name} · ${next.cost - profile.peak} more` : 'All six unlocked!'],
    ['Adopted pets', Object.keys(profile.pets).length],
    ['Repository', repo.name],
    ['Commits', repo.commits],
    ['Contributors', repo.contributors],
    ['Latest version tag', repo.tag || 'None'],
    ['Critter Coins', habitat.coins],
    ['Decorations owned', activeEnclosure(habitat).owned.length],
    ['Decorations placed', activeEnclosure(habitat).placed.length],
    ['Last sync', profile.syncedAt ? profile.syncedAt.slice(0, 10) : 'Never'],
  ];
  data.forEach(([label, value], index) => {
    canvas.write(2, 6 + index, clip(label.padEnd(26) + value, canvas.width - 4), index === 3 ? colors.green : colors.text);
  });
  footer(canvas, message, 'V visit   A adopt   C collection   S sync   R refresh');
}

function help(canvas, profile) {
  header(canvas, 'keyboard shortcuts', profile);
  const commands = [
    ['↑ ↓ ← → / 1–6', 'Choose an animal'],
    ['Enter', 'Adopt or visit selected animal'],
    ['V', 'Visit your repository pet'],
    ['A', 'Adoption center'],
    ['C', 'Your collection'],
    ['F', 'Give your pet a treat'],
    ['B', 'Open the decoration shop'],
    ['D', 'Place or remove owned decorations'],
    ['I', 'View statistics'],
    ['R', 'Refresh the local repository and save'],
    ['S', 'Sync GitHub contributions'],
    ['? / H / Esc', 'Return to previous screen'],
    ['Q / Ctrl+C', 'Quit Critter Commit'],
  ];
  commands.forEach(([key, description], index) => {
    canvas.write(2, 6 + index, key, colors.green);
    canvas.write(18, 6 + index, clip(description, canvas.width - 20), colors.text);
  });
  if (canvas.height >= 25) {
    canvas.write(2, 19, clip('Pets are saved locally and shared by windows in the same repository.', canvas.width - 4), colors.muted);
    canvas.write(2, 20, clip('Demo pets live only for the current demo session.', canvas.width - 4), colors.muted);
  }
  footer(canvas, '', 'Esc / H / ? return');
}

export function render({ state, repo, view, selection, tick = 0, message = '', naming = null, demo = false, width = 112, height = 36 }) {
  const canvas = new Canvas(width, height);
  const profile = activeProfile(state);
  if (width < 36 || height < 23) {
    canvas.write(0, 0, clip('CRITTER COMMIT', width), colors.green);
    if (height > 1) canvas.write(0, 1, clip('Resize to at least 36 × 23.', width), colors.muted);
    if (height > 2) canvas.write(0, 2, clip('Q quit', width));
    return canvas;
  }
  if (view === 'adopt' || view === 'collection') adoption(canvas, profile, selection, view, tick, message);
  if (view === 'visit') visit(canvas, profile, repo, tick, message);
  if (view === 'decorate' || view === 'shop') decorationMenu(canvas, profile, repo, selection, message, view === 'shop');
  if (view === 'stats') stats(canvas, profile, repo, state.active === 'guest' ? 'Offline' : '@' + state.active.slice(7), message);
  if (view === 'help') help(canvas, profile);
  if (demo) {
    canvas.write(2, 0, '$ crittercommit --demo', colors.muted);
    const note = 'DEMO · session only';
    if (width >= 45) canvas.write(width - note.length - 2, 0, note, colors.amber);
  }
  if (naming) {
    const boxWidth = Math.min(48, width - 4);
    const x = Math.floor((width - boxWidth) / 2), y = Math.floor((height - 7) / 2);
    for (let line = 0; line < 7; line += 1) canvas.write(x, y + line, ' '.repeat(boxWidth));
    canvas.box(x, y, boxWidth, 7, colors.green);
    canvas.write(x + 2, y + 1, clip('Name your ' + naming.species.name.toLowerCase(), boxWidth - 4), colors.green);
    canvas.write(x + 2, y + 3, clip(naming.name + '▌', boxWidth - 4));
    canvas.write(x + 2, y + 5, 'Enter confirm  Esc cancel', colors.muted);
  }
  return canvas;
}
