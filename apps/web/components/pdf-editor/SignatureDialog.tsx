'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { canvasToPicture, pictureFromFile, trimTransparent, type LoadedPicture } from './images';

type Mode = 'draw' | 'type' | 'upload';

const INKS = [
  { name: 'Black', value: '#111827' },
  { name: 'Blue', value: '#1d4ed8' },
  { name: 'Red', value: '#b91c1c' }
];

const SCRIPTS = [
  { name: 'Flowing', css: '"Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive' },
  { name: 'Formal', css: '"Snell Roundhand", "Apple Chancery", "Palatino Linotype", Palatino, serif', italic: true },
  { name: 'Casual', css: '"Bradley Hand", "Comic Sans MS", "Segoe Print", cursive' },
  { name: 'Classic', css: 'Georgia, "Times New Roman", serif', italic: true }
];

/**
 * Make a signature three ways: draw it with a finger or mouse, type it in a handwriting style, or upload a picture of it.
 * The result is a transparent picture, trimmed to the ink, that the editor places on the page like any other picture.
 */
export function SignatureDialog({ onDone, onClose }: { onDone: (picture: LoadedPicture) => void; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>('draw');
  const [ink, setInk] = useState(INKS[0].value);
  const [width, setWidth] = useState(3);
  const [typed, setTyped] = useState('');
  const [script, setScript] = useState(0);
  const [uploaded, setUploaded] = useState<LoadedPicture | null>(null);
  const [error, setError] = useState('');
  const [hasInk, setHasInk] = useState(false);
  const pad = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<{ x: number; y: number } | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // close with Escape, and put focus inside when it opens
  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * e.currentTarget.width, y: ((e.clientY - r.top) / r.height) * e.currentTarget.height };
  };
  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    drawing.current = p;
    const ctx = e.currentTarget.getContext('2d')!;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(p.x, p.y, (width * 2) / 2, 0, Math.PI * 2); // a dot, so a tap leaves a mark
    ctx.fill();
    setHasInk(true);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const p = point(e);
    const ctx = e.currentTarget.getContext('2d')!;
    ctx.strokeStyle = ink;
    ctx.lineWidth = width * 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(drawing.current.x, drawing.current.y);
    const mid = { x: (drawing.current.x + p.x) / 2, y: (drawing.current.y + p.y) / 2 };
    ctx.quadraticCurveTo(drawing.current.x, drawing.current.y, mid.x, mid.y);
    ctx.stroke();
    drawing.current = p;
  };
  const end = () => { drawing.current = null; };
  const clearPad = () => {
    const c = pad.current;
    if (c) c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    setHasInk(false);
  };

  // the typed signature, drawn into a preview canvas
  const paintTyped = useCallback(() => {
    const c = preview.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!typed.trim()) return;
    const s = SCRIPTS[script];
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    let size = 120;
    ctx.font = `${s.italic ? 'italic ' : ''}${size}px ${s.css}`;
    while (ctx.measureText(typed).width > c.width - 40 && size > 24) { size -= 6; ctx.font = `${s.italic ? 'italic ' : ''}${size}px ${s.css}`; }
    ctx.fillText(typed, c.width / 2, c.height / 2);
  }, [typed, script, ink]);
  useEffect(() => { if (mode === 'type') paintTyped(); }, [mode, paintTyped]);

  const useIt = () => {
    setError('');
    let picture: LoadedPicture | null = null;
    if (mode === 'upload') picture = uploaded;
    else {
      const source = mode === 'draw' ? pad.current : preview.current;
      const trimmed = source ? trimTransparent(source) : null;
      picture = trimmed ? canvasToPicture(trimmed) : null;
    }
    if (!picture) {
      setError(mode === 'draw' ? 'Draw your signature first.' : mode === 'type' ? 'Type your name first.' : 'Choose a picture of your signature first.');
      return;
    }
    onDone(picture);
  };

  const tab = (id: Mode, label: string) => (
    <button
      type="button" role="tab" aria-selected={mode === id} onClick={() => { setMode(id); setError(''); }}
      className={`min-h-[44px] flex-1 rounded-xl px-3 text-[13px] font-extrabold ${mode === id ? 'bg-pop-sun text-pop-ink' : 'text-text-secondary'}`}
    >{label}</button>
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Make your signature" className="toon max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-surface p-5 focus:outline-none sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-extrabold text-text-primary">Make your signature</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-xl text-text-secondary"><X className="h-5 w-5" aria-hidden="true" /></button>
        </div>

        <div role="tablist" aria-label="How to make it" className="mt-3 flex gap-1 rounded-2xl border-2 border-border-subtle p-1">
          {tab('draw', 'Draw')}{tab('type', 'Type')}{tab('upload', 'Upload')}
        </div>

        {mode !== 'upload' && (
          <fieldset className="mt-3 flex flex-wrap items-center gap-2">
            <legend className="sr-only">Ink colour</legend>
            {INKS.map((i) => (
              <button
                key={i.value} type="button" onClick={() => setInk(i.value)} aria-label={`${i.name} ink`} aria-pressed={ink === i.value}
                className={`h-9 w-9 rounded-full border-2 ${ink === i.value ? 'border-pop-ink ring-2 ring-accent' : 'border-border-subtle'}`} style={{ background: i.value }}
              />
            ))}
            {mode === 'draw' && (
              <label className="ml-auto flex items-center gap-2 text-[12.5px] font-bold text-text-secondary">
                Pen
                <input type="range" min={1} max={8} value={width} onChange={(e) => setWidth(Number(e.target.value))} aria-label="Pen thickness" className="w-28" />
              </label>
            )}
          </fieldset>
        )}

        <div className="mt-3">
          {mode === 'draw' && (
            <>
              <canvas
                ref={pad} width={900} height={330} aria-label="Signature pad: draw here"
                className="w-full cursor-crosshair rounded-2xl border-2 border-dashed border-border-strong bg-white" style={{ touchAction: 'none', aspectRatio: '900 / 330' }}
                onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onPointerLeave={end}
              />
              <button type="button" onClick={clearPad} disabled={!hasInk} className="mt-2 min-h-[44px] rounded-xl border-2 border-pop-ink px-4 text-[13px] font-extrabold disabled:opacity-40 dark:border-black">Clear</button>
            </>
          )}
          {mode === 'type' && (
            <>
              <label className="block text-[13px] font-bold text-text-primary" htmlFor="sig-typed">Your name</label>
              <input id="sig-typed" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={40} autoComplete="off" className="mt-1 min-h-[44px] w-full rounded-xl border border-border-subtle bg-canvas px-3.5 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent-light" />
              <div role="radiogroup" aria-label="Handwriting style" className="mt-2 flex flex-wrap gap-2">
                {SCRIPTS.map((s, i) => (
                  <button key={s.name} type="button" role="radio" aria-checked={script === i} onClick={() => setScript(i)} className={`min-h-[44px] rounded-xl border-2 px-3 text-[13px] font-bold ${script === i ? 'border-pop-ink bg-pop-sun text-pop-ink dark:border-black' : 'border-border-subtle text-text-secondary'}`}>{s.name}</button>
                ))}
              </div>
              <canvas ref={preview} width={900} height={260} aria-label="Preview of your typed signature" className="mt-2 w-full rounded-2xl border-2 border-dashed border-border-strong bg-white" style={{ aspectRatio: '900 / 260' }} />
            </>
          )}
          {mode === 'upload' && (
            <div className="space-y-2">
              <label htmlFor="sig-file" className="block text-[13px] font-bold text-text-primary">A picture of your signature (best on white paper, or a transparent PNG)</label>
              <input
                id="sig-file" type="file" accept="image/*" className="block w-full text-[13px]"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try { setUploaded(await pictureFromFile(f, 1200)); setError(''); } catch (err) { setUploaded(null); setError((err as Error).message); }
                }}
              />
              {uploaded && <img src={uploaded.src} alt="Your signature picture" className="max-h-40 rounded-xl border-2 border-border-subtle bg-white p-2" />}
            </div>
          )}
        </div>

        {error && <p role="alert" className="mt-3 text-[13px] font-bold text-pop-coral">{error}</p>}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="min-h-[44px] rounded-xl border-2 border-border-subtle px-4 text-[13px] font-extrabold text-text-secondary">Cancel</button>
          <button type="button" onClick={useIt} className="min-h-[44px] rounded-xl border-2 border-pop-ink bg-pop-sun px-5 text-[13px] font-extrabold text-pop-ink shadow-toon-sm dark:border-black">Use this signature</button>
        </div>
      </div>
    </div>
  );
}
