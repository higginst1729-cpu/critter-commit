export const colors = {
  background: null, shade: '#171a21', text: '#dce4dc', muted: '#87938e',
  green: '#b5da93', border: '#48564f', amber: '#e8bd77', red: '#df817b',
};

const rgbCache = new Map();
function rgb(hex) {
  if (!rgbCache.has(hex)) {
    rgbCache.set(hex, [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16)));
  }
  return rgbCache.get(hex);
}

export function mix(a, b, fraction) {
  return '#' + rgb(a).map((value, index) =>
    Math.round(value * fraction + rgb(b)[index] * (1 - fraction)).toString(16).padStart(2, '0')).join('');
}

export function clean(value) {
  // Prevent arbitrary repo names and pet names from emitting terminal control sequences.
  return String(value ?? '').replace(/[\x00-\x1f\x7f-\x9f]/g, '').replace(/[\u202a-\u202e\u2066-\u2069]/g, '');
}

export function clip(value, length) {
  const text = clean(value);
  if (text.length <= length) return text;
  return text.slice(0, Math.max(0, length - 1)) + '…';
}

export class Canvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.cells = Array.from({ length: height }, () =>
      Array.from({ length: width }, () => ({ char: ' ', fg: colors.text, bg: colors.background })));
  }

  write(x, y, value, fg = colors.text, bg = colors.background) {
    if (y < 0 || y >= this.height) return;
    const characters = [...clean(value)];
    characters.forEach((char, offset) => {
      const column = x + offset;
      if (column >= 0 && column < this.width) this.cells[y][column] = { char, fg, bg };
    });
  }

  center(x, y, width, value, fg = colors.text) {
    const text = clip(value, width);
    this.write(x + Math.floor((width - text.length) / 2), y, text, fg);
  }

  box(x, y, width, height, fg = colors.border) {
    this.write(x, y, '┌' + '─'.repeat(width - 2) + '┐', fg);
    for (let row = 1; row < height - 1; row += 1) {
      this.write(x, y + row, '│', fg);
      this.write(x + width - 1, y + row, '│', fg);
    }
    this.write(x, y + height - 1, '└' + '─'.repeat(width - 2) + '┘', fg);
  }

  pixelImage(x, y, pixels, dim = false) {
    for (let row = 0; row < pixels.length; row += 2) {
      const top = pixels[row];
      const bottom = pixels[row + 1];
      for (let column = 0; column < top.length; column += 1) {
        let a = top[column] ?? null;
        let b = bottom?.[column] ?? null;
        if (a === null && b === null) continue;
        if (dim) {
          if (a !== null) a = mix(a, colors.shade, 0.4);
          if (b !== null) b = mix(b, colors.shade, 0.4);
        }

        // An absent pixel uses the terminal's default background (SGR 49).
        // Use the lower half-block for a colored lower pixel so its upper
        // half stays transparent, instead of painting an explicit background.
        if (a === null) {
          this.write(x + column, y + row / 2, '▄', b, null);
        } else {
          this.write(x + column, y + row / 2, '▀', a, b);
        }
      }
    }
  }

  ansi(useColor = true) {
    return this.cells.map((line) => {
      if (!useColor) {
        return line.map((cell) => {
          if (cell.char !== '▀' && cell.char !== '▄') return cell.char;
          const brightness = [...rgb(cell.fg ?? colors.shade), ...rgb(cell.bg ?? colors.shade)].reduce((sum, value) => sum + value, 0) / 6;
          return brightness < 55 ? ' ' : brightness < 100 ? '░' : brightness < 155 ? '▒' : brightness < 205 ? '▓' : '█';
        }).join('');
      }
      let previous = '';
      let text = '';
      for (const cell of line) {
        const style = `${cell.fg}:${cell.bg}`;
        if (style !== previous) {
          const foreground = cell.fg === null ? '39' : `38;2;${rgb(cell.fg).join(';')}`;
          const background = cell.bg === null ? '49' : `48;2;${rgb(cell.bg).join(';')}`;
          text += `\x1b[${foreground};${background}m`;
          previous = style;
        }
        text += cell.char;
      }
      return text + '\x1b[0m';
    }).join('\r\n');
  }
}
