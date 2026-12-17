import { sprites, activeEnclosure } from './pets.js';

export function spritePixels(id, frame = 0) {
  const sprite = sprites[id];
  const rows = sprite.frames[frame % sprite.frames.length];
  return rows.map((row) => [...row].map((pixel) => sprite.palette[pixel] ?? null));
}

const habitats = {
  desert: {
    walls: ['#37312c', '#494033', '#514234'], floor: ['#9b7953', '#b28c60', '#74573f'],
    stone: ['#67594b', '#887563', '#ad9678'], plant: ['#54764c', '#7d9c61', '#aac17e'],
    wood: ['#614937', '#8d6647', '#a47d56'],
  },
  tropical: {
    walls: ['#233b38', '#304b43', '#355649'], floor: ['#544637', '#66553f', '#3c362b'],
    stone: ['#40504a', '#697870', '#8d9c81'], plant: ['#416c4e', '#67a15e', '#a3c66c'],
    wood: ['#4e4033', '#705740', '#a38660'],
  },
  woodland: {
    walls: ['#2e3a32', '#3b4737', '#4b5038'], floor: ['#765740', '#8c6a48', '#534035'],
    stone: ['#525b4e', '#78806c', '#aaa58b'], plant: ['#56764c', '#88a563', '#b0c27a'],
    wood: ['#61432f', '#856043', '#b18b60'],
  },
  arboreal: {
    walls: ['#302e3a', '#3c3845', '#47454d'], floor: ['#554437', '#785945', '#3c302c'],
    stone: ['#5c5862', '#77747b', '#a4a0a4'], plant: ['#496b58', '#719a70', '#a8bb83'],
    wood: ['#51413a', '#785c48', '#aa8b6b'],
  },
};

class PixelScene {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.rows = Array.from({ length: height }, () => Array(width).fill(null));
  }
  dot(x, y, color) {
    if (this.rows[y] && x >= 0 && x < this.width) this.rows[y][x] = color;
  }
  rect(x, y, width, height, color) {
    for (let row = y; row < y + height; row += 1) {
      for (let col = x; col < x + width; col += 1) this.dot(col, row, color);
    }
  }
  sprite(x, y, pixels) {
    pixels.forEach((row, j) => row.forEach((color, i) => {
      if (color) this.dot(x + i, y + j, color);
    }));
  }
  line(x1, y1, x2, y2, color) {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let step = 0; step <= steps; step += 1) {
      this.dot(Math.round(x1 + (x2 - x1) * step / steps), Math.round(y1 + (y2 - y1) * step / steps), color);
    }
  }
}

function plant(scene, x, y, palette, tall = false) {
  const height = tall ? 12 : 7;
  scene.rect(x, y - height, 2, height, palette[0]);
  for (let step = 2; step < height; step += 3) {
    scene.line(x, y - step, x - 4, y - step - 2, palette[1]);
    scene.line(x + 1, y - step - 1, x + 5, y - step - 3, palette[1]);
    scene.rect(x - 4, y - step - 3, 3, 2, palette[2]);
    scene.rect(x + 3, y - step - 4, 3, 2, palette[2]);
  }
}

function rock(scene, x, y, width, palette) {
  scene.rect(x + 2, y - 4, width - 4, 1, palette[2]);
  scene.rect(x + 1, y - 3, width - 2, 2, palette[1]);
  scene.rect(x, y - 1, width, 2, palette[0]);
  scene.rect(x + 2, y - 2, 3, 1, palette[2]);
}

function hide(scene, x, y, palette) {
  scene.rect(x + 3, y - 9, 10, 2, palette[2]);
  scene.rect(x + 1, y - 7, 14, 3, palette[1]);
  scene.rect(x, y - 4, 16, 5, palette[0]);
  scene.rect(x + 5, y - 5, 6, 6, '#232925');
  scene.rect(x + 6, y - 6, 4, 1, '#232925');
}

export function habitatPixels(species, habitat, width, height, tick = 0) {
  const scene = new PixelScene(width, height);
  const palette = habitats[species.habitat];
  const ground = height - 5;
  const visible = new Set(activeEnclosure(habitat).placed);

  for (let row = 0; row < ground; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const uneven = Math.sin(col * 0.21) * 2 + Math.sin(col * 0.53);
      const shade = Math.max(0, Math.min(2, Math.floor((row + uneven) * 3 / ground)));
      scene.dot(col, row, palette.walls[shade]);
      if ((col * 19 + row * 7) % 43 === 0) scene.dot(col, row, palette.walls[1]);
    }
  }

  // The optional natural backdrop adds depth, but a fresh tank has plain walls.
  if (visible.has('backdrop') && species.habitat === 'desert') {
    for (let col = 1; col < width - 1; col += 1) {
      const ridge = Math.floor(ground * 0.56 + Math.sin(col * 0.22) * 3 + Math.cos(col * 0.08) * 2);
      scene.rect(col, ridge, 1, Math.max(0, ground - ridge), palette.walls[1]);
    }
  } else if (visible.has('backdrop')) {
    const branchY = Math.max(5, Math.floor(ground * 0.45));
    for (let offset = 0; offset < 3; offset += 1) {
      scene.line(2, branchY + offset, Math.floor(width * 0.43), 3 + offset, palette.walls[0]);
      scene.line(width - 3, branchY + offset, Math.floor(width * 0.67), 4 + offset, palette.walls[0]);
    }
    for (const x of [4, 12, Math.floor(width * 0.25), Math.floor(width * 0.72), width - 10, width - 4]) {
      const y = 2 + (x % 5);
      scene.rect(x, y, 3, 2, palette.plant[0]);
      scene.rect(x - 2, y + 1, 7, 2, palette.plant[0]);
      scene.rect(x, y + 3, 3, 2, palette.walls[1]);
      scene.line(x + 1, y + 4, x + 1, y + 8 + x % 4, palette.plant[0]);
    }
    for (const x of [3, width - 5]) {
      scene.rect(x, Math.floor(ground * 0.45), 1, Math.floor(ground * 0.55), palette.walls[0]);
      for (let y = Math.floor(ground * 0.5); y < ground; y += 4) {
        scene.line(x, y, x + (x < width / 2 ? 4 : -4), y - 3, palette.walls[0]);
      }
    }
  }
  scene.rect(0, ground, width, 5, palette.floor[0]);
  scene.rect(0, ground + 3, width, 2, palette.floor[2]);
  for (let col = 1; col < width; col += 1) {
    scene.dot(col, ground + (col * 7 % 4), palette.floor[col % 2 === 0 ? 1 : 2]);
  }
  scene.rect(0, 0, width, 1, '#30383a');
  scene.rect(0, height - 1, width, 1, '#30383a');
  scene.rect(0, 0, 1, height, '#38413d');
  scene.rect(width - 1, 0, 1, height, '#38413d');

  // A modest starter shelter is always included. All other scenery is
  // intentionally absent until purchased and explicitly placed.
  if (!visible.has('hide')) {
    rock(scene, 3, ground, 9, palette.stone);
    scene.rect(6, ground - 2, 3, 2, palette.walls[0]);
  }
  if (species.habitat === 'arboreal' && !visible.has('cork')) {
    scene.rect(width - 8, 5, 3, Math.max(1, ground - 5), palette.wood[0]);
    scene.rect(width - 7, 5, 1, Math.max(1, ground - 5), palette.wood[1]);
  }

  if (visible.has('cork')) {
    const x = Math.max(3, width - 21);
    scene.rect(x, 3, 7, Math.max(1, ground - 3), palette.wood[0]);
    scene.rect(x + 1, 3, 2, Math.max(1, ground - 3), palette.wood[1]);
    for (let line = 5; line < ground; line += 5) {
      scene.line(x + 1, line, x + 5, line + 2, palette.wood[2]);
    }
  }
  if (visible.has('rock')) rock(scene, Math.floor(width * 0.24), ground, 12, palette.stone);
  if (visible.has('plant')) plant(scene, width - 8, ground, palette.plant, true);
  if (visible.has('hide')) hide(scene, 3, ground, palette.wood);
  if (visible.has('log')) {
    const x = Math.floor(width * 0.55);
    scene.rect(x, ground - 3, 12, 3, palette.wood[0]);
    scene.rect(x + 1, ground - 4, 10, 2, palette.wood[1]);
    scene.rect(x + 10, ground - 3, 2, 2, palette.wood[2]);
  }
  if (visible.has('gem')) {
    scene.rect(width - 6, ground - 3, 3, 3, '#b89c68');
    scene.rect(width - 5, ground - 4, 1, 1, '#e8d69c');
  }
  if (visible.has('flag')) {
    scene.rect(width - 4, 2, 1, Math.min(10, ground - 2), '#c2ac85');
    scene.rect(width - 9, 2, 5, 3, '#dbaf70');
    scene.rect(width - 8, 3, 2, 1, '#f3d79d');
  }
  if (visible.has('stones')) {
    for (let i = 0; i < 3; i += 1) {
      rock(scene, 3 + i * 5, ground + 2, 4, palette.stone);
    }
  }

  const frame = tick % 5 === 3 ? 1 : 0;
  const sprite = spritePixels(species.id, frame);
  const hop = species.id === 'frog' && tick % 5 === 3 ? 2 : 0;
  const x = Math.floor((width - sprite[0].length) / 2);
  const y = Math.max(1, ground - sprite.length + 3 - hop);
  scene.sprite(x, y, sprite);

  if (visible.has('water')) {
    const dishX = Math.max(2, width - 19);
    scene.rect(dishX + 1, ground + 1, 8, 1, '#8d9c9a');
    scene.rect(dishX, ground + 2, 10, 2, '#56706e');
    scene.rect(dishX + 2, ground + 2, 6, 1, '#61b0c1');
    scene.rect(dishX + 3, ground + 2, 2, 1, '#a2d8d8');
    scene.rect(dishX + 1, ground + 3, 8, 1, '#394b4c');
  }

  // A couple of soft details on the enclosure's top rail.
  scene.rect(2, 1, 7, 1, species.habitat === 'desert' ? '#d6a66d' : '#899b7d');
  if (species.habitat === 'desert' || species.habitat === 'woodland') {
    scene.rect(4, 2, 3, 2, '#514c36');
    scene.rect(3, 4, 5, 1, '#d6a66d');
    scene.rect(2, 5, 7, 1, '#bc925e');
  }
  scene.rect(width - 7, 1, 5, 1, '#53665a');
  return scene.rows;
}
