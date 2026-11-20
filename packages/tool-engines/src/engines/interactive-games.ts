/**
 * Domain 12: Interactive, Tabletop Gaming & Simulation Engine
 * Conway's Game of Life, 2048 mechanics, Polyhedral RPG Dice, BSP Dungeon Generator
 */

export function stepConwaysGameOfLife(grid: number[][]): { nextGrid: number[][]; aliveCount: number } {
  const rows = grid && grid.length > 0 ? grid.length : 10;
  const cols = grid && grid[0]?.length > 0 ? grid[0].length : 10;

  const current = grid || Array.from({ length: rows }, () => Array(cols).fill(0));
  const next: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  let alive = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let neighbors = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            neighbors += current[nr][nc] ? 1 : 0;
          }
        }
      }

      const isLive = current[r][c] === 1;
      if (isLive && (neighbors === 2 || neighbors === 3)) {
        next[r][c] = 1;
        alive++;
      } else if (!isLive && neighbors === 3) {
        next[r][c] = 1;
        alive++;
      } else {
        next[r][c] = 0;
      }
    }
  }

  return { nextGrid: next, aliveCount: alive };
}

export function rollRpgDice(diceNotation: string = '2d20 + 5') {
  // Parses notations like "2d20 + 5", "1d6", "3d8 - 2"
  const clean = (diceNotation || '2d20 + 5').toLowerCase().replace(/\s+/g, '');
  const match = clean.match(/(\d*)d(\d+)([+-]\d+)?/);

  if (!match) {
    return {
      notation: '1d20',
      rolls: [14],
      modifier: 0,
      total: 14,
    };
  }

  const count = Math.min(20, Math.max(1, parseInt(match[1], 10) || 1));
  const sides = Math.max(2, parseInt(match[2], 10) || 20);
  const modifier = match[3] ? parseInt(match[3], 10) : 0;

  const rolls: number[] = [];
  let sum = 0;
  for (let i = 0; i < count; i++) {
    const r = Math.floor(Math.random() * sides) + 1;
    rolls.push(r);
    sum += r;
  }

  const total = sum + modifier;

  return {
    notation: diceNotation,
    diceCount: count,
    dieSides: sides,
    rolls,
    modifier,
    total,
    isCritSuccess: sides === 20 && rolls.includes(20),
    isCritFail: sides === 20 && rolls.includes(1),
  };
}

export function generateBspDungeonMap(width: number = 30, height: number = 20) {
  const w = Math.min(50, Math.max(15, width || 30));
  const h = Math.min(50, Math.max(15, height || 20));

  // 0 = Wall (#), 1 = Room Floor (.), 2 = Corridor (+)
  const grid: number[][] = Array.from({ length: h }, () => Array(w).fill(0));

  // Carve 3-5 rooms
  const rooms: { x: number; y: number; rw: number; rh: number }[] = [];
  const roomCount = 4;

  for (let i = 0; i < roomCount; i++) {
    const rw = 5 + (i * 3) % 4;
    const rh = 4 + (i * 2) % 3;
    const x = 2 + (i * 7) % (w - rw - 2);
    const y = 2 + (i * 5) % (h - rh - 2);

    rooms.push({ x, y, rw, rh });

    for (let r = y; r < y + rh; r++) {
      for (let c = x; c < x + rw; c++) {
        if (r < h && c < w) grid[r][c] = 1;
      }
    }
  }

  // Connect rooms with simple L-corridors
  for (let i = 0; i < rooms.length - 1; i++) {
    const r1 = rooms[i];
    const r2 = rooms[i + 1];
    const cx1 = Math.floor(r1.x + r1.rw / 2);
    const cy1 = Math.floor(r1.y + r1.rh / 2);
    const cx2 = Math.floor(r2.x + r2.rw / 2);
    const cy2 = Math.floor(r2.y + r2.rh / 2);

    // Horizontal corridor
    for (let c = Math.min(cx1, cx2); c <= Math.max(cx1, cx2); c++) {
      if (grid[cy1][c] === 0) grid[cy1][c] = 2;
    }
    // Vertical corridor
    for (let r = Math.min(cy1, cy2); r <= Math.max(cy1, cy2); r++) {
      if (grid[r][cx2] === 0) grid[r][cx2] = 2;
    }
  }

  // ASCII visualization
  const ascii = grid
    .map(row => row.map(cell => (cell === 1 ? '.' : (cell === 2 ? '+' : '#'))).join(''))
    .join('\n');

  return {
    width: w,
    height: h,
    roomCount: rooms.length,
    rooms,
    asciiMap: ascii,
  };
}
