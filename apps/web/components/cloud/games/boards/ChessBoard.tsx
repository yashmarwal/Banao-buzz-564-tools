'use client';

import React, { useEffect, useRef, useState } from 'react';
import { chess, type ChessState } from '@/lib/cloud/games/chess';
import { PrimaryButton, SecondaryButton } from '../../ui';
import type { BoardProps } from './types';

const FILES = 'abcdefgh';
// The same solid shapes for both sides, coloured white or black (the pawn gets a marker that stops phones drawing it as an emoji).
const GLYPH: Record<string, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟︎' };
const NAME: Record<string, string> = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const PROMOTIONS: [string, string][] = [['q', 'Queen'], ['r', 'Rook'], ['b', 'Bishop'], ['n', 'Knight']];

const WHITE_PIECE = 'text-white [text-shadow:0_0_2px_#000,0_0_2px_#000,0_0_1px_#000,1px_1px_0_#000]';
const BLACK_PIECE = 'text-[#1b1b1b] [text-shadow:0_0_1px_#fff,0_0_1px_#fff]';

type Piece = { square: string; type: string; color: 'w' | 'b' };

export function ChessBoard({ state, seat, names, outcome, canAct, busy, act }: BoardProps<ChessState>) {
  const flipped = seat === 1;
  const myColor = seat === 0 ? 'w' : 'b';
  const [selected, setSelected] = useState<string | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null);
  const [focusSq, setFocusSq] = useState(seat === 0 ? 'e1' : 'e8');
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  // A new position (mine or theirs) clears any half-made move.
  useEffect(() => { setSelected(null); setPromo(null); }, [state.fen]);

  const board = state.game.board() as (Piece | null)[][];
  const pieceAt = (sq: string): Piece | null => board[8 - Number(sq[1])][FILES.indexOf(sq[0])];
  const targets = selected ? chess.legalTargets(state, selected) : [];
  const kingSquare = state.check ? board.flat().find((p) => p && p.type === 'k' && p.color === (state.turn === 0 ? 'w' : 'b'))?.square : undefined;

  const ranks = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const files = flipped ? [...FILES].reverse() : [...FILES];
  const squares = ranks.map((r) => files.map((f) => `${f}${r}`));

  const isPromotion = (from: string, to: string) => {
    const piece = pieceAt(from);
    return piece?.type === 'p' && (to[1] === '8' || to[1] === '1');
  };

  const onSquare = (sq: string) => {
    if (!canAct || busy || outcome.done) return;
    if (selected && targets.includes(sq)) {
      if (isPromotion(selected, sq)) setPromo({ from: selected, to: sq });
      else act('move', { from: selected, to: sq });
      setSelected(null);
      return;
    }
    const piece = pieceAt(sq);
    setSelected(piece && piece.color === myColor && sq !== selected ? sq : null);
  };

  const onKeyDown = (e: React.KeyboardEvent, sq: string) => {
    const arrows: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const delta = arrows[e.key];
    if (!delta) return;
    e.preventDefault();
    const row = squares.findIndex((r) => r.includes(sq));
    const col = squares[row].indexOf(sq);
    const next = squares[Math.min(7, Math.max(0, row + delta[0]))][Math.min(7, Math.max(0, col + delta[1]))];
    setFocusSq(next);
    refs.current[next]?.focus();
  };

  const moves: string[][] = [];
  state.history.forEach((san, i) => { if (i % 2 === 0) moves.push([san]); else moves[moves.length - 1].push(san); });
  const mine = state.captured[seat], theirs = state.captured[1 - seat];

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,560px)_1fr]">
      <div className="space-y-2">
        <CapturedRow label={`${names[1 - seat]} has taken`} pieces={theirs} pieceColor={myColor} />
        <div role="group" aria-label="Chess board" className="mx-auto grid w-full max-w-[560px] grid-cols-8 overflow-hidden rounded-xl border-2 border-pop-ink dark:border-black">
          {squares.flat().map((sq) => {
            const piece = pieceAt(sq);
            const file = FILES.indexOf(sq[0]);
            const dark = (file + Number(sq[1])) % 2 === 0;
            const isSelected = selected === sq;
            const isTarget = targets.includes(sq);
            const isLast = state.lastMove?.from === sq || state.lastMove?.to === sq;
            const inCheck = kingSquare === sq;
            const label = `${sq}, ${piece ? `${piece.color === 'w' ? 'white' : 'black'} ${NAME[piece.type]}` : 'empty'}${isSelected ? ', selected' : ''}${isTarget ? ', legal move' : ''}${inCheck ? ', in check' : ''}`;
            const lastCol = flipped ? sq[0] === 'h' : sq[0] === 'a';
            const lastRow = flipped ? sq[1] === '8' : sq[1] === '1';
            return (
              <button
                key={sq}
                ref={(el) => { refs.current[sq] = el; }}
                type="button"
                aria-label={label}
                tabIndex={sq === focusSq ? 0 : -1}
                onFocus={() => setFocusSq(sq)}
                onKeyDown={(e) => onKeyDown(e, sq)}
                onClick={() => onSquare(sq)}
                className={`relative flex aspect-square items-center justify-center text-[clamp(1.6rem,8vw,3rem)] leading-none focus-visible:z-10 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-accent ${dark ? 'bg-[#B58863]' : 'bg-[#F0D9B5]'}`}
              >
                {isLast && <span className="absolute inset-0 bg-[#F6E75C]/55" aria-hidden="true" />}
                {inCheck && <span className="absolute inset-0 bg-[radial-gradient(circle,#FF3B30_0%,rgba(255,59,48,0)_70%)]" aria-hidden="true" />}
                {isSelected && <span className="absolute inset-0 ring-4 ring-inset ring-[#3B82F6]" aria-hidden="true" />}
                {lastCol && <span className="absolute bottom-0.5 right-1 text-[10px] font-extrabold opacity-60" aria-hidden="true" style={{ color: dark ? '#F0D9B5' : '#B58863' }}>{flipped ? sq[1] : sq[1]}</span>}
                {lastRow && <span className="absolute bottom-0.5 left-1 text-[10px] font-extrabold opacity-60" aria-hidden="true" style={{ color: dark ? '#F0D9B5' : '#B58863' }}>{sq[0]}</span>}
                {piece && <span className={`relative ${piece.color === 'w' ? WHITE_PIECE : BLACK_PIECE}`} aria-hidden="true">{GLYPH[piece.type]}</span>}
                {isTarget && <span className={`absolute rounded-full ${piece ? 'inset-1 border-4 border-[#3B82F6]/70' : 'h-[28%] w-[28%] bg-[#3B82F6]/60'}`} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        <CapturedRow label="You have taken" pieces={mine} pieceColor={myColor === 'w' ? 'b' : 'w'} />
      </div>

      <div className="space-y-3">
        {promo && (
          <div role="dialog" aria-label="Choose a piece for your pawn" className="space-y-2 rounded-2xl border-2 border-pop-ink bg-surface p-3 shadow-toon-sm dark:border-black">
            <p className="text-[13px] font-extrabold">Your pawn is promoted. Choose a piece:</p>
            <div className="flex flex-wrap gap-2">
              {PROMOTIONS.map(([letter, name]) => (
                <SecondaryButton key={letter} onClick={() => { act('move', { from: promo.from, to: promo.to, promotion: letter }); setPromo(null); }}>
                  <span className={`text-2xl leading-none ${myColor === 'w' ? WHITE_PIECE : BLACK_PIECE}`} aria-hidden="true">{GLYPH[letter]}</span> {name}
                </SecondaryButton>
              ))}
              <SecondaryButton onClick={() => setPromo(null)}>Cancel</SecondaryButton>
            </div>
          </div>
        )}

        {!outcome.done && (
          state.drawOffer === null ? (
            <SecondaryButton disabled={busy} onClick={() => act('offer_draw')}>Offer a draw</SecondaryButton>
          ) : state.drawOffer === seat ? (
            <p role="status" className="text-[13px] font-semibold text-text-secondary">You offered a draw. {names[1 - seat]} can accept it, or play on.</p>
          ) : (
            <div role="alertdialog" aria-label="Draw offer" className="space-y-2 rounded-2xl border-2 border-pop-ink bg-[#FFF3C4] p-3 text-pop-ink dark:border-black">
              <p className="text-[13px] font-extrabold">{names[state.drawOffer]} offers a draw.</p>
              <div className="flex flex-wrap items-center gap-3">
                <PrimaryButton disabled={busy} onClick={() => act('accept_draw')}>Accept the draw</PrimaryButton>
                <span className="text-[12.5px] font-semibold">To say no, just make your move.</span>
              </div>
            </div>
          )
        )}

        <div className="rounded-2xl border-2 border-border-strong bg-canvas p-3">
          <h3 className="mb-1.5 text-[13px] font-extrabold">Moves</h3>
          {moves.length === 0 ? <p className="text-[12.5px] text-text-muted">No moves yet. White starts.</p> : (
            <ol className="grid max-h-56 grid-cols-[auto_1fr_1fr] gap-x-3 gap-y-0.5 overflow-y-auto font-mono text-[13px]" aria-label="Moves so far">
              {moves.map((pair, i) => (
                <li key={i} className="contents">
                  <span className="text-text-muted">{i + 1}.</span><span className="font-bold">{pair[0]}</span><span className="font-bold">{pair[1] ?? ''}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

function CapturedRow({ label, pieces, pieceColor }: { label: string; pieces: string[]; pieceColor: 'w' | 'b' }) {
  return (
    <p className="flex min-h-[28px] flex-wrap items-center gap-1 text-[12px] font-semibold text-text-secondary">
      <span>{label}:</span>
      {pieces.length === 0 ? <span className="text-text-muted">nothing yet</span> : pieces.map((p, i) => (
        <span key={i} className={`text-lg leading-none ${pieceColor === 'w' ? WHITE_PIECE : BLACK_PIECE}`} role="img" aria-label={NAME[p]}>{GLYPH[p]}</span>
      ))}
    </p>
  );
}
