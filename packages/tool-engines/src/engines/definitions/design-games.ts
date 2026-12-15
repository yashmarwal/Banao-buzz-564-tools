/**
 * Design, Typography & Offline Games (Phase 3 Launch Set)
 * 100% Client-Side Pure Deterministic Logic.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';

// 1. Color Palette Generator (Analogous, Complementary, Triadic)
export const colorPaletteGeneratorTool = defineTool({
  id: 'color-palette-generator',
  slug: 'color-palette-generator',
  title: 'Harmonic Color Palette Generator',
  summary: 'Generate mathematically harmonious color schemes (analogous, complementary, triadic) from any base hex code.',
  category: 'Image & Design',
  categoryId: 'image-design',
  status: 'ready',
  inputs: [
    {
      id: 'hex',
      label: 'Base HEX Color',
      type: 'color',
      defaultValue: '#0F62FE',
      required: true
    }
  ],
  examples: [
    { label: 'Carbon Blue (#0F62FE)', values: { hex: '#0F62FE' } },
    { label: 'Amber Gold (#F59E0B)', values: { hex: '#F59E0B' } }
  ],
  run(inputs) {
    let raw = String(inputs.hex ?? '#0F62FE').trim();
    if (!raw.startsWith('#')) raw = '#' + raw;
    if (!/^#[0-9A-Fa-f]{6}$/.test(raw) && !/^#[0-9A-Fa-f]{3}$/.test(raw)) {
      raw = '#0F62FE';
    }

    // Parse RGB
    let r = 15, g = 98, b = 254;
    const cleanHex = raw.replace('#', '');
    if (cleanHex.length === 6) {
      r = parseInt(cleanHex.substring(0, 2), 16);
      g = parseInt(cleanHex.substring(2, 4), 16);
      b = parseInt(cleanHex.substring(4, 6), 16);
    }

    // Convert to HSL
    const rN = r / 255, gN = g / 255, bN = b / 255;
    const max = Math.max(rN, gN, bN), min = Math.min(rN, gN, bN);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rN: h = (gN - bN) / d + (gN < bN ? 6 : 0); break;
        case gN: h = (bN - rN) / d + 2; break;
        case bN: h = (rN - gN) / d + 4; break;
      }
      h /= 6;
    }
    const hDeg = Math.round(h * 360);
    const sPct = Math.round(s * 100);
    const lPct = Math.round(l * 100);

    function hslToHex(hue: number, sat: number, lum: number): string {
      hue = ((hue % 360) + 360) % 360;
      const sN = sat / 100, lN = lum / 100;
      const c = (1 - Math.abs(2 * lN - 1)) * sN;
      const x = c * (1 - Math.abs((hue / 60) % 2 - 1));
      const m = lN - c / 2;
      let rP = 0, gP = 0, bP = 0;
      if (hue < 60) { rP = c; gP = x; }
      else if (hue < 120) { rP = x; gP = c; }
      else if (hue < 180) { gP = c; bP = x; }
      else if (hue < 240) { gP = x; bP = c; }
      else if (hue < 300) { rP = x; bP = c; }
      else { rP = c; bP = x; }
      const toHex = (val: number) => Math.round((val + m) * 255).toString(16).padStart(2, '0');
      return `#${toHex(rP)}${toHex(gP)}${toHex(bP)}`.toUpperCase();
    }

    const complementary = hslToHex(hDeg + 180, sPct, lPct);
    const analogous = [
      hslToHex(hDeg - 30, sPct, lPct),
      raw.toUpperCase(),
      hslToHex(hDeg + 30, sPct, lPct)
    ];
    const triadic = [
      raw.toUpperCase(),
      hslToHex(hDeg + 120, sPct, lPct),
      hslToHex(hDeg + 240, sPct, lPct)
    ];
    const monochromatic = [
      hslToHex(hDeg, sPct, Math.max(15, lPct - 30)),
      hslToHex(hDeg, sPct, Math.max(25, lPct - 15)),
      raw.toUpperCase(),
      hslToHex(hDeg, sPct, Math.min(85, lPct + 15)),
      hslToHex(hDeg, sPct, Math.min(95, lPct + 30))
    ];

    return {
      hex: raw.toUpperCase(),
      rgb: `rgb(${r}, ${g}, ${b})`,
      hsl: `hsl(${hDeg}, ${sPct}%, ${lPct}%)`,
      complementary,
      analogous,
      triadic,
      monochromatic
    };
  },
  present(output) {
    return {
      headline: `Base: ${output.hex} • Complementary: ${output.complementary}`,
      subheadline: `Analogous: ${output.analogous.join(', ')}`,
      badge: 'Palette ready',
      customViewer: 'color-palette',
      details: [
        { label: 'Base HEX', value: output.hex },
        { label: 'Complementary', value: output.complementary },
        { label: 'Triadic Harmonies', value: output.triadic.join(' | ') },
        { label: 'Analogous Range', value: output.analogous.join(' | ') }
      ],
      copyText: `Base: ${output.hex}, Complementary: ${output.complementary}, Triadic: ${output.triadic.join(', ')}`
    };
  }
});

// 2. CSS Gradient Generator
export const cssGradientGeneratorTool = defineTool({
  id: 'css-linear-radial-conic-gradient-generator',
  slug: 'css-linear-radial-conic-gradient-generator',
  title: 'CSS Gradient Generator (Linear, Radial & Conic)',
  summary: 'Design multi-stop CSS gradients with live angle controls and instant CSS snippet copying.',
  category: 'Image & Design',
  categoryId: 'image-design',
  status: 'ready',
  inputs: [
    {
      id: 'type',
      label: 'Gradient Type',
      type: 'select',
      defaultValue: 'linear',
      options: [
        { label: 'Linear Gradient', value: 'linear' },
        { label: 'Radial Gradient', value: 'radial' },
        { label: 'Conic Gradient', value: 'conic' }
      ]
    },
    {
      id: 'angle',
      label: 'Angle (Degrees for Linear/Conic)',
      type: 'number',
      unit: 'deg',
      defaultValue: 135,
      min: 0,
      max: 360
    },
    {
      id: 'color1',
      label: 'Start Color (Stop 0%)',
      type: 'color',
      defaultValue: '#0F62FE'
    },
    {
      id: 'color2',
      label: 'End Color (Stop 100%)',
      type: 'color',
      defaultValue: '#10B981'
    }
  ],
  examples: [
    { label: 'Ocean Breeze (135deg Blue to Emerald)', values: { type: 'linear', angle: 135, color1: '#0F62FE', color2: '#10B981' } },
    { label: 'Sunset Glow (Radial)', values: { type: 'radial', angle: 0, color1: '#F59E0B', color2: '#EF4444' } }
  ],
  run(inputs) {
    const type = String(inputs.type || 'linear');
    const angle = Number(inputs.angle ?? 135);
    const c1 = String(inputs.color1 || '#0F62FE');
    const c2 = String(inputs.color2 || '#10B981');

    let css = '';
    if (type === 'linear') {
      css = `background: linear-gradient(${angle}deg, ${c1} 0%, ${c2} 100%);`;
    } else if (type === 'radial') {
      css = `background: radial-gradient(circle at center, ${c1} 0%, ${c2} 100%);`;
    } else {
      css = `background: conic-gradient(from ${angle}deg at 50% 50%, ${c1} 0deg, ${c2} 360deg);`;
    }

    return {
      type,
      css,
      color1: c1,
      color2: c2,
      angle
    };
  },
  present(output) {
    // The result is the gradient itself: a live swatch, with its CSS underneath (see GradientViewer).
    const background = output.css.replace(/^background:\s*/, '').replace(/;$/, '');
    const kinds: Record<string, string> = { linear: 'Linear', radial: 'Radial', conic: 'Conic' };
    const kind = kinds[output.type] ?? 'Linear';
    const subheadline = output.type === 'radial'
      ? 'Radiates out from the centre'
      : `Starts at ${output.angle}°`;
    return {
      headline: `${kind} gradient: ${output.color1} to ${output.color2}`,
      subheadline,
      badge: output.type.toUpperCase(),
      customViewer: 'gradient',
      customData: {
        background,
        css: output.css,
        type: output.type,
        color1: output.color1,
        color2: output.color2,
        angle: output.angle
      },
      copyText: output.css,
      textResult: output.css
    };
  }
});

// 3. Lorem Ipsum Generator
export const loremIpsumGeneratorTool = defineTool({
  id: 'lorem-ipsum-generator',
  slug: 'lorem-ipsum-generator',
  title: 'Lorem Ipsum Dummy Text Generator',
  summary: 'Generate classic placeholder Latin typography paragraphs from Cicero\'s De Finibus.',
  category: 'Writing & Text Analysis',
  categoryId: 'writing-text-analysis',
  status: 'ready',
  inputs: [
    {
      id: 'paragraphs',
      label: 'Number of Paragraphs',
      type: 'number',
      defaultValue: 3,
      min: 1,
      max: 20,
      required: true
    },
    {
      id: 'startWithLorem',
      label: 'Start with "Lorem ipsum dolor sit amet..."',
      type: 'toggle',
      defaultValue: true
    }
  ],
  examples: [
    { label: '3 Standard Paragraphs', values: { paragraphs: 3, startWithLorem: true } }
  ],
  run(inputs) {
    const count = Math.max(1, Math.min(20, Number(inputs.paragraphs ?? 3)));
    const startLorem = inputs.startWithLorem !== false;

    const baseParagraphs = [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
      'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt.',
      'At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum deleniti atque corrupti quos dolores et quas molestias excepturi sint occaecati cupiditate non provident, similique sunt in culpa qui officia deserunt mollitia animi, id est laborum et dolorum fuga.',
      'Et harum quidem rerum facilis est et expedita distinctio. Nam libero tempore, cum soluta nobis est eligendi optio cumque nihil impedit quo minus id quod maxime placeat facere possimus, omnis voluptas assumenda est, omnis dolor repellendus.',
      'Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet ut et voluptates repudiandae sint et molestiae non recusandae. Itaque earum rerum hic tenetur a sapiente delectus, ut aut reiciendis voluptatibus maiores alias consequatur aut perferendis doloribus asperiores repellat.'
    ];

    const resultParas: string[] = [];
    for (let i = 0; i < count; i++) {
      let p = baseParagraphs[i % baseParagraphs.length];
      if (i === 0 && !startLorem) {
        p = p.replace(/^Lorem ipsum dolor sit amet, /, '');
      }
      resultParas.push(p);
    }

    const text = resultParas.join('\n\n');
    const words = text.split(/\s+/).length;

    return {
      paragraphs: count,
      wordCount: words,
      text
    };
  },
  present(output) {
    return {
      headline: `${output.paragraphs} Paragraphs Generated (${output.wordCount} words)`,
      subheadline: 'Cicero classical dummy text',
      badge: `${output.paragraphs} Paragraphs`,
      textResult: output.text,
      copyText: output.text,
      details: [
        { label: 'Paragraph Count', value: String(output.paragraphs) },
        { label: 'Word Count', value: String(output.wordCount) }
      ]
    };
  }
});

// 4. 2048 Offline Puzzle Game Engine
let persistent2048Grid: number[][] = [
  [0, 2, 0, 0],
  [0, 0, 4, 0],
  [0, 0, 0, 0],
  [2, 0, 0, 0]
];
let persistent2048Score = 8;

function slideAndMergeLine(line: number[]): { newLine: number[]; scoreEarned: number } {
  const nonZero = line.filter(x => x !== 0);
  const newLine: number[] = [];
  let scoreEarned = 0;

  for (let i = 0; i < nonZero.length; i++) {
    if (i < nonZero.length - 1 && nonZero[i] === nonZero[i + 1]) {
      const merged = nonZero[i] * 2;
      newLine.push(merged);
      scoreEarned += merged;
      i++; // Skip merged partner
    } else {
      newLine.push(nonZero[i]);
    }
  }

  while (newLine.length < 4) {
    newLine.push(0);
  }

  return { newLine, scoreEarned };
}

function spawnRandomTile(grid: number[][]): void {
  const empty: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) empty.push({ r, c });
    }
  }
  if (empty.length > 0) {
    const idx = Math.floor(Math.random() * empty.length);
    const { r, c } = empty[idx];
    grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  }
}

export const game2048Tool = defineTool({
  id: '2048-offline-puzzle-game',
  slug: '2048-offline-puzzle-game',
  title: '2048 Offline Puzzle Game',
  summary: 'Classic 4x4 tile-merging 2048 game engine running 100% offline in client browser memory.',
  category: 'Interactive & Games',
  categoryId: 'interactive-games',
  status: 'ready',
  inputs: [
    {
      id: 'action',
      label: 'Game Action',
      type: 'select',
      defaultValue: 'init',
      options: [
        { label: 'Start New Game', value: 'init' },
        { label: 'Move Up', value: 'up' },
        { label: 'Move Down', value: 'down' },
        { label: 'Move Left', value: 'left' },
        { label: 'Move Right', value: 'right' }
      ]
    }
  ],
  examples: [
    { label: 'Start Fresh 2048 Board', values: { action: 'init' } },
    { label: 'Slide Tiles Left', values: { action: 'left' } },
    { label: 'Slide Tiles Up', values: { action: 'up' } }
  ],
  run(inputs) {
    const act = String(inputs.action || 'init').toLowerCase();

    if (act === 'init') {
      persistent2048Grid = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
      ];
      spawnRandomTile(persistent2048Grid);
      spawnRandomTile(persistent2048Grid);
      persistent2048Score = 0;
    } else {
      let moved = false;
      let totalEarned = 0;

      if (act === 'left') {
        for (let r = 0; r < 4; r++) {
          const { newLine, scoreEarned } = slideAndMergeLine(persistent2048Grid[r]);
          if (newLine.some((v, idx) => v !== persistent2048Grid[r][idx])) moved = true;
          persistent2048Grid[r] = newLine;
          totalEarned += scoreEarned;
        }
      } else if (act === 'right') {
        for (let r = 0; r < 4; r++) {
          const rev = persistent2048Grid[r].slice().reverse();
          const { newLine, scoreEarned } = slideAndMergeLine(rev);
          const finalLine = newLine.reverse();
          if (finalLine.some((v, idx) => v !== persistent2048Grid[r][idx])) moved = true;
          persistent2048Grid[r] = finalLine;
          totalEarned += scoreEarned;
        }
      } else if (act === 'up') {
        for (let c = 0; c < 4; c++) {
          const col = [persistent2048Grid[0][c], persistent2048Grid[1][c], persistent2048Grid[2][c], persistent2048Grid[3][c]];
          const { newLine, scoreEarned } = slideAndMergeLine(col);
          if (newLine.some((v, idx) => v !== persistent2048Grid[idx][c])) moved = true;
          for (let r = 0; r < 4; r++) persistent2048Grid[r][c] = newLine[r];
          totalEarned += scoreEarned;
        }
      } else if (act === 'down') {
        for (let c = 0; c < 4; c++) {
          const col = [persistent2048Grid[3][c], persistent2048Grid[2][c], persistent2048Grid[1][c], persistent2048Grid[0][c]];
          const { newLine, scoreEarned } = slideAndMergeLine(col);
          const finalCol = newLine.reverse();
          if (finalCol.some((v, idx) => v !== persistent2048Grid[idx][c])) moved = true;
          for (let r = 0; r < 4; r++) persistent2048Grid[r][c] = finalCol[r];
          totalEarned += scoreEarned;
        }
      }

      if (moved) {
        persistent2048Score += totalEarned;
        spawnRandomTile(persistent2048Grid);
      }
    }

    const grid = persistent2048Grid.map(r => r.slice());
    let maxTile = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (grid[r][c] > maxTile) maxTile = grid[r][c];
      }
    }

    const status = maxTile >= 2048 ? '2048 Tile Reached!' : 'Active';

    return {
      grid,
      score: persistent2048Score,
      maxTile,
      status,
      action: act,
      formattedBoard: grid.map(r => r.map(c => String(c === 0 ? '.' : c).padStart(4, ' ')).join(' | ')).join('\n')
    };
  },
  present(output) {
    return {
      headline: `2048 Score: ${output.score}`,
      subheadline: `Highest Tile: ${output.maxTile} • 4x4 Grid Active`,
      badge: `Score: ${output.score}`,
      customViewer: '2048',
      customData: output,
      details: [
        { label: 'Current Score', value: String(output.score) },
        { label: 'Highest Tile', value: String(output.maxTile) },
        { label: 'Game Status', value: output.status },
        { label: 'Last Action', value: output.action }
      ],
      textResult: output.formattedBoard,
      copyText: `2048 Game Board (Score: ${output.score}):\n${output.formattedBoard}`
    };
  }
});
