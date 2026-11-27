/*
 * From Uiverse.io by Creatlydev - https://uiverse.io/Creatlydev/fresh-goose-83
 * MIT License, Copyright (c) Creatlydev (Samir Yangua Ruiz)
 *
 * Adapted for the phone dock: the same spinning lettering around a round button, and the same icon swap on press, sized
 * to sit in the dock. Class names are prefixed (dock-share-) so they cannot collide with other styles; see dock-share.css.
 */
import React from 'react';
import Link from 'next/link';
import { Send, Users } from 'lucide-react';
import './dock-share.css';

const RING = ['S', 'H', 'A', 'R', 'E', ' ', '&', ' ', 'P', 'L', 'A', 'Y'];

/** The "Share & Play" entry in the phone dock: a spinning ring of letters around a button that swaps its icon on press. */
export function DockShare({ className = '' }: { className?: string }) {
  return (
    <Link href="/share" aria-label="Share & Play" className={`dock-share-link ${className}`}>
      <span className="dock-share" aria-hidden="true">
        <span className="dock-share-ring">
          {RING.map((letter, i) => (
            <span key={i} style={{ ['--index' as string]: i }}>{letter}</span>
          ))}
        </span>
        <span className="dock-share-circle">
          <Users className="dock-share-icon" />
          <Send className="dock-share-icon dock-share-icon-copy" />
        </span>
      </span>
      <span className="dock-share-label">Share</span>
    </Link>
  );
}
