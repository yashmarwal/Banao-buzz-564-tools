'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface BanaoBuzzLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
  isDark?: boolean;
}

// 7 rows x 5 cols grid representation for letter 'B'
// 1 means tile is present, 0 means empty space
// Exactly 20 tiles per 'B', 40 tiles total for 'BB'
const B_GRID = [
  [1, 1, 1, 1, 0], // row 0: top bar (4 tiles)
  [1, 0, 0, 0, 1], // row 1: stem + upper-right curve (2 tiles)
  [1, 0, 0, 0, 1], // row 2: stem + upper-right curve (2 tiles)
  [1, 1, 1, 1, 0], // row 3: middle crossbar (4 tiles)
  [1, 0, 0, 0, 1], // row 4: stem + lower-right curve (2 tiles)
  [1, 0, 0, 0, 1], // row 5: stem + lower-right curve (2 tiles)
  [1, 1, 1, 1, 0], // row 6: bottom bar (4 tiles)
];

export function BanaoBuzzLogo({
  size = 'md',
  showText = true,
  className = '',
  isDark = false
}: BanaoBuzzLogoProps) {
  const tileSize = size === 'sm' ? 3 : size === 'lg' ? 4.5 : 3.6;
  const gap = size === 'sm' ? 1.2 : size === 'lg' ? 1.8 : 1.4;
  const radius = size === 'sm' ? 0.75 : 1;
  const bWidth = 5 * tileSize + 4 * gap;
  const bGap = size === 'sm' ? 2.5 : size === 'lg' ? 4 : 3;
  const totalWidth = bWidth * 2 + bGap;
  const totalHeight = 7 * tileSize + 6 * gap;

  // The 3 ascending cobalt-blue tiles in the upper-right of the second B:
  // (row 2, col 4), (row 1, col 4), (row 0, col 3)
  const isAscendingCobaltTile = (isSecondB: boolean, r: number, c: number) => {
    if (!isSecondB) return false;
    return (
      (r === 2 && c === 4) ||
      (r === 1 && c === 4) ||
      (r === 0 && c === 3)
    );
  };

  const getCobaltAscendingIndex = (r: number, c: number) => {
    if (r === 2 && c === 4) return 0;
    if (r === 1 && c === 4) return 1;
    if (r === 0 && c === 3) return 2;
    return -1;
  };

  // Base tile color
  const baseColor = isDark ? '#FFFFFF' : '#111827';
  const cobaltColor = '#0F62FE';

  return (
    <div id="banao-buzz-mark" className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* 40-Tile Modular BB SVG Emblem */}
      <motion.svg
        width={totalWidth}
        height={totalHeight}
        viewBox={`0 0 ${totalWidth} ${totalHeight}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        whileHover="hover"
      >
        {/* First B (20 tiles) */}
        {B_GRID.map((row, r) =>
          row.map((val, c) => {
            if (!val) return null;
            const x = c * (tileSize + gap);
            const y = r * (tileSize + gap);
            return (
              <rect
                key={`b1-${r}-${c}`}
                x={x}
                y={y}
                width={tileSize}
                height={tileSize}
                rx={radius}
                fill={baseColor}
              />
            );
          })
        )}

        {/* Second B (20 tiles with 3 ascending cobalt tiles) */}
        {B_GRID.map((row, r) =>
          row.map((val, c) => {
            if (!val) return null;
            const x = bWidth + bGap + c * (tileSize + gap);
            const y = r * (tileSize + gap);
            const isCobalt = isAscendingCobaltTile(true, r, c);
            const cobaltIdx = getCobaltAscendingIndex(r, c);

            if (isCobalt) {
              return (
                <motion.rect
                  key={`b2-cobalt-${r}-${c}`}
                  x={x}
                  y={y}
                  width={tileSize}
                  height={tileSize}
                  rx={radius}
                  fill={cobaltColor}
                  animate={{
                    opacity: [0.85, 1, 0.85],
                    scale: [1, 1.15, 1],
                  }}
                  variants={{
                    hover: {
                      scale: 1.25,
                      fill: '#0043CE',
                      transition: { duration: 0.2, delay: cobaltIdx * 0.08 }
                    }
                  }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: cobaltIdx * 0.25,
                  }}
                />
              );
            }

            return (
              <rect
                key={`b2-${r}-${c}`}
                x={x}
                y={y}
                width={tileSize}
                height={tileSize}
                rx={radius}
                fill={baseColor}
              />
            );
          })
        )}
      </motion.svg>

      {/* Typography: BANAO BUZZ & BUSINESS & UTILITY SUITE */}
      {showText && (
        <div className="flex flex-col leading-tight">
          <div className="flex items-center gap-1.5">
            <span className={`font-extrabold tracking-tight font-sans ${
              size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-lg' : 'text-sm'
            } ${isDark ? 'text-white' : 'text-[#111827]'}`}>
              BANAO BUZZ
            </span>
            <span className={`text-[10px] font-semibold px-1 py-0.5 rounded ${
              isDark ? 'bg-zinc-800 text-zinc-300' : 'bg-[#EDF5FF] text-[#0F62FE]'
            }`}>
              584
            </span>
          </div>
          <span className={`font-mono uppercase tracking-wider text-[9px] ${
            isDark ? 'text-zinc-400' : 'text-[#6B7280]'
          }`}>
            BUSINESS &amp; UTILITY SUITE
          </span>
        </div>
      )}
    </div>
  );
}
