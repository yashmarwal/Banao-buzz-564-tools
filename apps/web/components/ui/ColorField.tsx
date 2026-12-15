'use client';

import React from 'react';

const QUICK = ['#000000', '#FFFFFF', '#0F62FE', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];
const isHex6 = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
/** "#abc" -> "#aabbcc", so a short code typed by hand still lights up the picker. */
const expand = (v: string) => (/^#[0-9a-f]{3}$/i.test(v) ? `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}` : v);

interface ColorFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  /** Tools that read RGB() / HSL() too keep the typing box open to any text; the picker simply writes a HEX code. */
  className?: string;
}

/** Pick any colour from the full spectrum, tap a quick swatch, or type a code. All three stay in step. */
export function ColorField({ id, value, onChange, label, className = '' }: ColorFieldProps) {
  const text = String(value ?? '');
  const picker = isHex6(expand(text)) ? expand(text) : '#000000';
  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          id={id}
          value={picker}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-label={`${label ?? 'Colour'}: pick any colour`}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border-2 border-pop-ink bg-canvas p-0.5 dark:border-black"
        />
        <input
          type="text"
          value={text}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label ?? 'Colour'} code`}
          placeholder="#000000"
          spellCheck={false}
          className="min-h-[44px] w-full min-w-0 rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 font-mono text-xs text-text-primary outline-none focus:border-accent sm:text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick colours">
        {QUICK.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            aria-label={`Use ${c}`}
            aria-pressed={picker.toUpperCase() === c}
            className={`h-8 w-8 rounded-full border-2 ${picker.toUpperCase() === c ? 'border-accent ring-2 ring-accent/40' : 'border-border-strong'}`}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
    </div>
  );
}
