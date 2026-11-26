'use client';

import React from 'react';
import { AlignCenter, AlignLeft, AlignRight, ArrowDownToLine, ArrowUpToLine, ChevronDown, ChevronUp, Copy, Lock, LockOpen, Trash2 } from 'lucide-react';
import { parsePageList, type EditorElement, type Font } from '@banao/tool-engines/src/pdf-editor/types';
import type { Order } from '@banao/tool-engines/src/pdf-editor/history';

const INPUT = 'min-h-[44px] w-full rounded-xl border border-border-subtle bg-canvas px-3 text-[14px] text-text-primary outline-none focus:border-accent focus:ring-2 focus:ring-accent-light';
const BTN = 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border-2 border-border-subtle px-3 text-[13px] font-bold text-text-primary hover:border-pop-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent';

const SWATCHES = ['#111111', '#dc2626', '#2563eb', '#16a34a', '#ca8a04', '#9333ea', '#ffffff'];
const HIGHLIGHTS = ['#ffe600', '#7cf29a', '#6ee7ff', '#ff9ec7', '#ffb84d'];

function Row({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-[12px] font-extrabold uppercase tracking-wide text-text-muted">{label}</label>
      {children}
    </div>
  );
}

function NumberBox({ id, label, value, onChange, min, max, step = 1 }: { id: string; label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <Row label={label} htmlFor={id}>
      <input
        id={id} type="number" inputMode="decimal" className={INPUT} value={Number.isFinite(value) ? Math.round(value * 100) / 100 : 0} min={min} max={max} step={step}
        onChange={(e) => { const n = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(n)) onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n))); }}
      />
    </Row>
  );
}

function Slider({ id, label, value, min, max, step = 1, unit = '', onChange }: { id: string; label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (n: number) => void }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label htmlFor={id} className="text-[12px] font-extrabold uppercase tracking-wide text-text-muted">{label}</label>
        <output htmlFor={id} className="text-[13px] font-bold text-text-primary">{Math.round(value * 100) / 100}{unit}</output>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-11 w-full" />
    </div>
  );
}

function ColorPicker({ id, label, value, presets, onChange }: { id: string; label: string; value: string; presets: string[]; onChange: (c: string) => void }) {
  return (
    <Row label={label} htmlFor={id}>
      <div className="flex flex-wrap items-center gap-1.5">
        {presets.map((c) => (
          <button
            key={c} type="button" onClick={() => onChange(c)} aria-label={`${label} ${c}`} aria-pressed={value.toLowerCase() === c}
            className={`h-9 w-9 rounded-full border-2 ${value.toLowerCase() === c ? 'border-pop-ink ring-2 ring-accent' : 'border-border-subtle'}`} style={{ background: c }}
          />
        ))}
        <input id={id} type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border-2 border-border-subtle bg-transparent p-0.5" aria-label={`${label}, pick any colour`} />
      </div>
    </Row>
  );
}

export interface InspectorProps {
  el: EditorElement;
  pageCount: number;
  onPatch: (patch: Partial<EditorElement>) => void;
  onOrder: (o: Order) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

/** The controls for the selected element: what it says, how it looks, exactly where it is, and where it appears. */
export function Inspector({ el, pageCount, onPatch, onOrder, onDuplicate, onDelete }: InspectorProps) {
  const id = (s: string) => `pe-${s}`;
  const customList = el.repeat?.pages === 'custom' ? parsePageList(el.repeat.custom ?? '', pageCount) : [];
  const canRepeat = el.kind === 'text' || el.kind === 'image';

  return (
    <div className="space-y-4" aria-label={`Properties of the selected ${el.kind === 'redact' ? 'black-out' : el.kind === 'mark' ? el.style : el.kind}`}>
      {el.kind === 'text' && (
        <>
          <Row label="Text" htmlFor={id('text')}>
            <textarea id={id('text')} data-pe="text-input" rows={3} className={`${INPUT} resize-y py-2`} value={el.text} onChange={(e) => onPatch({ text: e.target.value } as Partial<EditorElement>)} />
          </Row>
          <div className="grid grid-cols-2 gap-3">
            <Row label="Font" htmlFor={id('font')}>
              <select id={id('font')} className={INPUT} value={el.font} onChange={(e) => onPatch({ font: e.target.value as Font } as Partial<EditorElement>)}>
                <option value="Helvetica">Sans (Helvetica)</option>
                <option value="Times">Serif (Times)</option>
                <option value="Courier">Typewriter (Courier)</option>
              </select>
            </Row>
            <NumberBox id={id('size')} label="Size (pt)" value={el.size} min={4} max={400} onChange={(n) => onPatch({ size: n } as Partial<EditorElement>)} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={BTN} aria-pressed={el.bold} onClick={() => onPatch({ bold: !el.bold } as Partial<EditorElement>)}><b>B</b><span className="sr-only">Bold</span></button>
            <button type="button" className={BTN} aria-pressed={el.italic} onClick={() => onPatch({ italic: !el.italic } as Partial<EditorElement>)}><i>I</i><span className="sr-only">Italic</span></button>
            {([['left', AlignLeft], ['center', AlignCenter], ['right', AlignRight]] as const).map(([a, Icon]) => (
              <button key={a} type="button" className={BTN} aria-pressed={el.align === a} aria-label={`Align ${a}`} onClick={() => onPatch({ align: a } as Partial<EditorElement>)}><Icon className="h-4 w-4" aria-hidden="true" /></button>
            ))}
          </div>
          <ColorPicker id={id('color')} label="Text colour" value={el.color} presets={SWATCHES} onChange={(c) => onPatch({ color: c } as Partial<EditorElement>)} />
        </>
      )}

      {el.kind === 'mark' && (
        <>
          <Row label="Style" htmlFor={id('style')}>
            <select id={id('style')} className={INPUT} value={el.style} onChange={(e) => onPatch({ style: e.target.value } as Partial<EditorElement>)}>
              <option value="highlight">Highlight</option>
              <option value="underline">Underline</option>
              <option value="strike">Strike-through</option>
            </select>
          </Row>
          <ColorPicker id={id('markcolor')} label="Colour" value={el.color} presets={el.style === 'highlight' ? HIGHLIGHTS : SWATCHES} onChange={(c) => onPatch({ color: c } as Partial<EditorElement>)} />
          {el.style !== 'highlight' && <Slider id={id('thickness')} label="Line thickness" value={el.thickness} min={0.5} max={8} step={0.5} unit=" pt" onChange={(n) => onPatch({ thickness: n } as Partial<EditorElement>)} />}
        </>
      )}

      {el.kind === 'redact' && (
        <>
          <p className="rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3 text-[12.5px] font-semibold text-pop-ink">
            This area is blacked out for good. When you save, the page it is on becomes a picture, so what is underneath cannot be copied or recovered.
          </p>
          <ColorPicker id={id('fill')} label="Box colour" value={el.fill} presets={['#000000', '#ffffff', '#374151']} onChange={(c) => onPatch({ fill: c } as Partial<EditorElement>)} />
        </>
      )}

      {el.kind === 'image' && (
        <label className="flex min-h-[44px] items-center gap-2 text-[13.5px] font-bold text-text-primary">
          <input type="checkbox" checked={el.lockAspect} onChange={(e) => onPatch({ lockAspect: e.target.checked } as Partial<EditorElement>)} className="h-5 w-5" />
          Keep the picture&apos;s proportions when resizing
        </label>
      )}

      {el.kind !== 'redact' && <Slider id={id('opacity')} label="Opacity" value={Math.round(el.opacity * 100)} min={5} max={100} unit="%" onChange={(n) => onPatch({ opacity: n / 100 })} />}
      <Slider id={id('rotation')} label="Rotation" value={Math.round(((el.rotation + 180) % 360 + 360) % 360 - 180)} min={-180} max={180} unit="°" onChange={(n) => onPatch({ rotation: (n + 360) % 360 })} />

      <div className="grid grid-cols-2 gap-3">
        <NumberBox id={id('x')} label="X (pt)" value={el.x} onChange={(n) => onPatch({ x: n })} />
        <NumberBox id={id('y')} label="Y (pt)" value={el.y} onChange={(n) => onPatch({ y: n })} />
        {el.kind !== 'text' && (
          <>
            <NumberBox id={id('w')} label="Width (pt)" value={el.w} min={4} max={5000} onChange={(n) => onPatch(el.kind === 'image' && el.lockAspect ? { w: n, h: n / el.aspect } : { w: n })} />
            <NumberBox id={id('h')} label="Height (pt)" value={el.h} min={4} max={5000} onChange={(n) => onPatch(el.kind === 'image' && el.lockAspect ? { h: n, w: n * el.aspect } : { h: n })} />
          </>
        )}
      </div>

      {canRepeat && (
        <div className="space-y-3 rounded-2xl border-2 border-border-subtle p-3">
          <Row label="Show on" htmlFor={id('repeat')}>
            <select
              id={id('repeat')} className={INPUT} value={el.repeat ? el.repeat.pages : 'this'}
              onChange={(e) => {
                const v = e.target.value;
                onPatch({ repeat: v === 'this' ? undefined : { pages: v as 'all' | 'custom', custom: el.repeat?.custom ?? '', tile: el.repeat?.tile, gap: el.repeat?.gap ?? 40 } });
              }}
            >
              <option value="this">This page only</option>
              <option value="all">Every page</option>
              <option value="custom">Chosen pages…</option>
            </select>
          </Row>
          {el.repeat?.pages === 'custom' && (
            <Row label="Pages (for example 1,3,5-8)" htmlFor={id('pages')}>
              <input id={id('pages')} className={INPUT} value={el.repeat.custom ?? ''} onChange={(e) => onPatch({ repeat: { ...el.repeat!, custom: e.target.value } })} aria-invalid={!customList} />
              {!customList && <p role="alert" className="mt-1 text-[12.5px] font-bold text-pop-coral">Use page numbers from 1 to {pageCount}, like 1,3,5-8.</p>}
            </Row>
          )}
          {el.repeat && (
            <>
              <label className="flex min-h-[44px] items-center gap-2 text-[13.5px] font-bold text-text-primary">
                <input type="checkbox" checked={!!el.repeat.tile} onChange={(e) => onPatch({ repeat: { ...el.repeat!, tile: e.target.checked } })} className="h-5 w-5" />
                Tile it across the whole page
              </label>
              {el.repeat.tile && <Slider id={id('gap')} label="Space between tiles" value={el.repeat.gap ?? 40} min={0} max={300} step={5} unit=" pt" onChange={(n) => onPatch({ repeat: { ...el.repeat!, gap: n } })} />}
            </>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Arrange">
        <button type="button" className={BTN} onClick={() => onOrder('front')} aria-label="Bring to front"><ArrowUpToLine className="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" className={BTN} onClick={() => onOrder('forward')} aria-label="Bring forward"><ChevronUp className="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" className={BTN} onClick={() => onOrder('backward')} aria-label="Send backward"><ChevronDown className="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" className={BTN} onClick={() => onOrder('back')} aria-label="Send to back"><ArrowDownToLine className="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" className={BTN} aria-pressed={!!el.locked} onClick={() => onPatch({ locked: !el.locked })}>
          {el.locked ? <Lock className="h-4 w-4" aria-hidden="true" /> : <LockOpen className="h-4 w-4" aria-hidden="true" />}
          {el.locked ? 'Locked' : 'Lock'}
        </button>
        <button type="button" className={BTN} onClick={onDuplicate}><Copy className="h-4 w-4" aria-hidden="true" /> Duplicate</button>
        <button type="button" className={`${BTN} text-red-600`} onClick={onDelete}><Trash2 className="h-4 w-4" aria-hidden="true" /> Delete</button>
      </div>
    </div>
  );
}
