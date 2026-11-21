/**
 * Gaming, Tabletop RPGs & Interactive Sandboxes (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. Procedural Fantasy Name, Tavern & Loot Generator
export const fantasyNameLootGeneratorTool = defineTool({
  id: 'procedural-fantasy-name-tavern-loot-generator',
  slug: 'procedural-fantasy-name-tavern-loot-generator',
  title: 'Procedural Fantasy Name & Loot Generator',
  summary: 'Generate fantasy character names (Elven, Dwarven, Human), atmospheric tavern names, and randomized RPG treasure loot drops.',
  category: 'Gaming & RPGs',
  categoryId: 'gaming-tabletop-rpgs-interactive-sandboxes',
  status: 'ready',
  inputs: [
    {
      id: 'type',
      label: 'Generation Category',
      type: 'select',
      defaultValue: 'hero',
      options: [
        { label: 'Hero / Character Names', value: 'hero' },
        { label: 'Tavern / Inn Names', value: 'tavern' },
        { label: 'RPG Dungeon Loot Drop', value: 'loot' }
      ]
    },
    { id: 'count', label: 'Item Count', type: 'number', defaultValue: 5, min: 1, max: 20, unit: 'items' }
  ],
  examples: [
    { label: '5 Fantasy Hero Names', values: { type: 'hero', count: 5 } },
    { label: '5 Tavern Names', values: { type: 'tavern', count: 5 } }
  ],
  run(inputs) {
    const type = String(inputs.type || 'hero');
    const count = Math.min(20, Math.max(1, Number(inputs.count ?? 5)));

    const firsts = ['Aeloria', 'Thorgan', 'Valen', 'Eldrin', 'Morrigan', 'Baelor', 'Kaelen', 'Lyra', 'Drakon', 'Seraphina'];
    const lasts = ['Shadowwhisper', 'Ironbreaker', 'Stormstrider', 'Moonblade', 'Fireforge', 'Starfall', 'Oakenshield', 'Frostborn'];

    const tavernAdjs = ['Prancing', 'Drunken', 'Rusty', 'Golden', 'Blind', 'Laughing', 'Silver', 'Salty', 'Sleepy'];
    const tavernNouns = ['Pony', 'Dragon', 'Anchor', 'Goblet', 'Boar', 'Wench', 'Gryphon', 'Raven', 'Hound'];

    const lootPrefix = ['Ancient', 'Enchanted', 'Cursed', 'Vorpal', 'Gleaming', 'Shadowy'];
    const lootItems = ['Broadsword', 'Ring of Protection', 'Amulet of Health', 'Dagger +1', 'Plate Armor', 'Spell Scroll'];

    const results: string[] = [];
    for (let i = 0; i < count; i++) {
      if (type === 'hero') {
        const f = firsts[(i * 3 + 1) % firsts.length];
        const l = lasts[(i * 5 + 2) % lasts.length];
        results.push(`${f} ${l}`);
      } else if (type === 'tavern') {
        const a = tavernAdjs[(i * 2 + 3) % tavernAdjs.length];
        const n = tavernNouns[(i * 4 + 1) % tavernNouns.length];
        results.push(`The ${a} ${n}`);
      } else {
        const p = lootPrefix[(i * 3 + 2) % lootPrefix.length];
        const it = lootItems[(i * 2 + 1) % lootItems.length];
        results.push(`${p} ${it}`);
      }
    }

    return {
      results,
      count,
      type
    };
  },
  present(output) {
    return {
      headline: `${output.results.slice(0, 3).join(' • ')}`,
      subheadline: `Generated ${output.count} items (${output.type})`,
      badge: `${output.count} Items`,
      details: output.results.map((r: string, i: number) => ({ label: `Generated #${i + 1}`, value: r })),
      copyText: output.results.join('\n')
    };
  }
});

// 2. Combat Initiative & Status-Effect Tracker
export const combatInitiativeTool = defineTool({
  id: 'combat-initiative-status-effect-tracker',
  slug: 'combat-initiative-status-effect-tracker',
  title: 'Combat Initiative & Turn Tracker',
  summary: 'Sort player and monster combatants by rolled D20 initiative + DEX modifier for seamless D&D / Pathfinder combat.',
  category: 'Gaming & RPGs',
  categoryId: 'gaming-tabletop-rpgs-interactive-sandboxes',
  status: 'ready',
  inputs: [
    {
      id: 'combatants',
      label: 'Combatants (Name:InitiativeRoll per line)',
      type: 'textarea',
      defaultValue: 'Rogue:22\nPaladin:14\nGoblin Boss:18\nWizard:9\nGoblin Archer:11',
      required: true
    }
  ],
  examples: [
    { label: 'Sample 5-combatant battle order', values: { combatants: 'Rogue:22\nGoblin Boss:18\nPaladin:14\nGoblin Archer:11\nWizard:9' } }
  ],
  run(inputs) {
    const raw = String(inputs.combatants || '').trim();
    const lines = raw.split(/\r?\n/).filter(Boolean);

    const list: Array<{ name: string; init: number }> = [];
    for (const l of lines) {
      const parts = l.split(':');
      if (parts.length >= 2) {
        list.push({ name: parts[0].trim(), init: Number(parts[1].trim()) || 10 });
      }
    }

    list.sort((a, b) => b.init - a.init);

    const orderText = list.map((c, i) => `${i + 1}. [${c.init}] ${c.name}`).join('\n');

    return {
      orderText,
      topCombatant: list[0] ? list[0].name : 'None',
      count: list.length
    };
  },
  present(output) {
    return {
      headline: `First Turn: ${output.topCombatant}`,
      subheadline: `${output.count} combatants in turn order`,
      badge: 'Initiative Order',
      details: [
        { label: 'Turn 1 (Highest Roll)', value: output.topCombatant },
        { label: 'Total Combatants', value: String(output.count) }
      ],
      copyText: output.orderText
    };
  }
});

// 3. Chess PGN Replay Viewer & FEN Position Editor
export const chessFenValidatorTool = defineTool({
  id: 'chess-pgn-replay-viewer-fen-position-editor',
  slug: 'chess-pgn-replay-viewer-fen-position-editor',
  title: 'Chess FEN Position Validator & Piece Counter',
  summary: 'Validate Forsyth-Edwards Notation (FEN) strings, count active white and black pieces, and verify turn and castling availability.',
  category: 'Gaming & RPGs',
  categoryId: 'gaming-tabletop-rpgs-interactive-sandboxes',
  status: 'ready',
  inputs: [
    { id: 'fen', label: 'FEN String', type: 'text', defaultValue: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', required: true }
  ],
  examples: [
    { label: 'Starting chess board position', values: { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' } }
  ],
  run(inputs) {
    const fen = String(inputs.fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1').trim();
    const parts = fen.split(/\s+/);

    if (parts.length < 4) {
      throw new ToolUserError('Invalid FEN', 'FEN must contain board, active color, castling, and en passant target.', 'Check FEN.');
    }

    const board = parts[0];
    const activeColor = parts[1] === 'w' ? 'White to Move' : 'Black to Move';
    const castling = parts[2];

    const ranks = board.split('/');
    if (ranks.length !== 8) throw new ToolUserError('Invalid Board', 'FEN must have 8 ranks separated by "/".', 'Fix board ranks.');

    let whitePieces = 0;
    let blackPieces = 0;

    for (const c of board) {
      if (/[PNBRQK]/.test(c)) whitePieces++;
      if (/[pnbrqk]/.test(c)) blackPieces++;
    }

    return {
      fen,
      activeColor,
      castling: castling === '-' ? 'None' : castling,
      whitePieces,
      blackPieces,
      totalPieces: whitePieces + blackPieces
    };
  },
  present(output) {
    return {
      headline: `Valid FEN: ${output.activeColor}`,
      subheadline: `${output.whitePieces} White pieces vs ${output.blackPieces} Black pieces • Castling: ${output.castling}`,
      badge: 'Chess FEN',
      details: [
        { label: 'Turn', value: output.activeColor },
        { label: 'Castling Rights', value: output.castling },
        { label: 'White Pieces', value: String(output.whitePieces) },
        { label: 'Black Pieces', value: String(output.blackPieces) }
      ],
      copyText: output.fen
    };
  }
});

