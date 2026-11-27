'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft, ChevronRight, Download, EyeOff, FileUp, Highlighter, ImagePlus, Layers, MousePointer2, PenLine, Redo2,
  Search, Stamp, Strikethrough, Type, Underline, Undo2, ZoomIn, ZoomOut
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { saveFile } from '@/lib/tool/saveFile';
import {
  History, addElement, duplicateElement, nudgeElement, removeElement, reorderElement, updateElement, type Order
} from '@banao/tool-engines/src/pdf-editor/history';
import { applyEdits, ExportError } from '@banao/tool-engines/src/pdf-editor/export';
import { drawElement, drawElements, measureTextBox, textToCanvas } from '@banao/tool-engines/src/pdf-editor/render';
import { findTextBoxes, type TextRun } from '@banao/tool-engines/src/pdf-editor/text-find';
import {
  appearsOnPage, newId, type EditorElement, type ImageElement, type MarkElement, type PageSize, type RedactElement, type TextElement
} from '@banao/tool-engines/src/pdf-editor/types';
import {
  centeredBox, fitWithin, handleAt, handlePositions, keepOnPage, resizeFromHandle, rotationToward, snapToPage, topElementAt,
  cornersOf, type Handle, type Point
} from '@banao/tool-engines/src/pdf-editor/geometry';
import { Inspector } from './Inspector';
import { SignatureDialog } from './SignatureDialog';
import { loadImage, pictureFromFile, type LoadedPicture } from './images';

type Tool = 'select' | 'text' | 'highlight' | 'underline' | 'strike' | 'redact';

const BTN = 'inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border-2 px-3 text-[13px] font-extrabold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40';
const IDLE = 'border-border-subtle bg-surface text-text-primary hover:border-pop-ink';
const ACTIVE = 'border-pop-ink bg-pop-sun text-pop-ink shadow-toon-sm dark:border-black';
/** The buttons inside the page and zoom pills: compact, so both pills fit side by side on a phone. */
const VIEW_BTN = 'inline-flex h-10 min-w-[36px] shrink-0 items-center justify-center rounded-xl border-2 border-border-subtle bg-surface px-1.5 text-text-primary hover:border-pop-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40';

interface Drag {
  mode: 'move' | 'resize' | 'rotate' | 'draw';
  id: string;
  start: Point;
  orig: EditorElement;
  before: EditorElement[];
  handle?: Handle;
}

const defaultText = (page: number, at: Point): TextElement => ({
  id: newId(), kind: 'text', page, x: at.x, y: at.y, w: 80, h: 22, rotation: 0, opacity: 1,
  text: 'Your text', font: 'Helvetica', bold: false, italic: false, size: 18, color: '#111111', align: 'left'
});

const friendly = (e: unknown): string => {
  const err = e as { name?: string; message?: string };
  if (err?.name === 'PasswordException') return 'This PDF is protected with a password. Remove the password first, then open it here.';
  if (e instanceof ExportError) return err.message || 'Could not save this file.';
  if (/encrypt/i.test(err?.message ?? '')) return 'This PDF is encrypted, so it cannot be edited here. Remove the protection first.';
  return err?.message || 'Something went wrong.';
};

/**
 * The PDF editor: open a PDF, put text, highlights, logos, a signature, a watermark or a black-out box anywhere on it,
 * drag and resize them, set their opacity and more, and save. Everything happens in this browser tab.
 */
export function PdfEditor() {
  const { requireAuth, recordToolUsage } = useAuth();

  /* ---------------------------------------------------------------- the document */
  const [file, setFile] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const pdfRef = useRef<any>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState<PageSize>({ width: 595, height: 842 });
  const [zoom, setZoom] = useState(1);
  const [boxWidth, setBoxWidth] = useState(640);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  /* ---------------------------------------------------------------- the edits */
  const history = useRef(new History<EditorElement[]>([]));
  const [elements, setElements] = useState<EditorElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>('select');
  const [draft, setDraft] = useState<EditorElement | null>(null);
  const [guides, setGuides] = useState({ x: false, y: false });
  const [showSign, setShowSign] = useState(false);
  const [cursor, setCursor] = useState('default');
  const drag = useRef<Drag | null>(null);
  const coalesce = useRef<{ key: string; at: number } | null>(null);
  const images = useRef(new Map<string, HTMLImageElement>());
  const [imageTick, setImageTick] = useState(0);
  const measureCtx = useRef<CanvasRenderingContext2D | null>(null);

  const baseRef = useRef<HTMLCanvasElement>(null);
  const currentDraw = useRef<any>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const markInput = useRef<HTMLInputElement>(null);

  const dpr = typeof window === 'undefined' ? 1 : Math.min(2, window.devicePixelRatio || 1);
  const fit = Math.max(0.3, (boxWidth - 24) / pageSize.width);
  const scale = fit * zoom;

  const onPage = useCallback((el: EditorElement) => appearsOnPage(el, pageIndex, pageCount), [pageIndex, pageCount]);
  const pageElements = useMemo(() => elements.filter(onPage), [elements, onPage]);
  const selected = useMemo(() => elements.find((e) => e.id === selectedId) ?? null, [elements, selectedId]);
  const hasRedact = elements.some((e) => e.kind === 'redact');

  /* ---------------------------------------------------------------- changing the list */
  const setList = useCallback((next: EditorElement[]) => { history.current.push(next); setElements(history.current.current); }, []);
  const preview = useCallback((next: EditorElement[]) => { history.current.replace(next); setElements(next); }, []);
  const undo = useCallback(() => { setElements(history.current.undo()); coalesce.current = null; }, []);
  const redo = useCallback(() => { setElements(history.current.redo()); coalesce.current = null; }, []);

  const measure = useCallback((t: Pick<TextElement, 'text' | 'font' | 'bold' | 'italic' | 'size'>) => {
    if (!measureCtx.current) measureCtx.current = document.createElement('canvas').getContext('2d');
    return measureTextBox(measureCtx.current!, t);
  }, []);

  /** Change the selected element. Quick repeats of the same change (typing, dragging a slider) are one undo step. */
  const patchSelected = useCallback((patch: Partial<EditorElement>) => {
    if (!selected) return;
    let next = { ...selected, ...patch } as EditorElement;
    if (next.kind === 'text' && ('text' in patch || 'font' in patch || 'bold' in patch || 'italic' in patch || 'size' in patch)) {
      const box = measure(next);
      // keep the edge that matches the alignment where it was
      const anchor = next.align === 'center' ? selected.x + selected.w / 2 : next.align === 'right' ? selected.x + selected.w : selected.x;
      next = { ...next, w: box.w, h: box.h, x: next.align === 'center' ? anchor - box.w / 2 : next.align === 'right' ? anchor - box.w : anchor };
    }
    const key = `${selected.id}:${Object.keys(patch).sort().join(',')}`;
    const now = Date.now();
    const list = elements.map((e) => (e.id === next.id ? next : e));
    if (coalesce.current && coalesce.current.key === key && now - coalesce.current.at < 900) preview(list);
    else setList(list);
    coalesce.current = { key, at: now };
  }, [selected, elements, measure, preview, setList]);

  const placeAtCentre = useCallback((w: number, h: number) => centeredBox(w, h, pageSize), [pageSize]);

  const addAndSelect = useCallback((el: EditorElement) => {
    setList(addElement(history.current.current, el));
    setSelectedId(el.id);
    setTool('select');
    coalesce.current = null;
  }, [setList]);

  /* ---------------------------------------------------------------- opening a PDF */
  const openFile = useCallback(async (f: File) => {
    setError(''); setNotice('');
    try {
      const looksPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
      if (!looksPdf) throw new Error('Please choose a PDF file.');
      setBusy('Opening your PDF…');
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (String.fromCharCode(...bytes.subarray(0, 5)) !== '%PDF-') throw new Error('That file does not look like a PDF.');
      const { loadPdf } = await import('@banao/tool-engines/src/pdf-render');
      const pdf = await loadPdf(bytes);
      // the first page's real size, before anything is drawn, so the page does not appear at a default size and jump
      const firstView = (await pdf.getPage(1)).getViewport({ scale: 1 });
      setPageSize({ width: firstView.width, height: firstView.height });
      pdfRef.current?.destroy?.();
      pdfRef.current = pdf;
      history.current = new History<EditorElement[]>([]);
      setElements([]); setSelectedId(null); setTool('select'); setDraft(null); setZoom(1); setPageIndex(0);
      setPageCount(pdf.numPages);
      setFile({ name: f.name, bytes });
    } catch (e) {
      setError(friendly(e));
    } finally {
      setBusy('');
    }
  }, []);

  const pickFile = (list: FileList | null) => { const f = list?.[0]; if (f) void openFile(f); };

  useEffect(() => () => { pdfRef.current?.destroy?.(); }, []);

  // the width available for the page, measured before the first paint so the page is drawn at its final size
  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return undefined;
    setBoxWidth(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => setBoxWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [file]);

  /* ---------------------------------------------------------------- showing the page */
  useEffect(() => {
    const pdf = pdfRef.current;
    if (!pdf || !file) return undefined;
    let alive = true;
    pdf.getPage(pageIndex + 1).then((p: any) => {
      if (!alive) return;
      const v = p.getViewport({ scale: 1 });
      setPageSize((old) => (old.width === v.width && old.height === v.height ? old : { width: v.width, height: v.height }));
    });
    return () => { alive = false; };
  }, [pageIndex, file]);

  useEffect(() => {
    const pdf = pdfRef.current;
    const canvas = baseRef.current;
    if (!pdf || !canvas || !file) return undefined;
    let alive = true;
    (async () => {
      // A canvas can only be drawn into by one draw at a time: wait for the one before (cancelled) to finish first.
      try { await currentDraw.current?.promise; } catch { /* a cancelled draw ends with an error: that is expected */ }
      if (!alive) return;
      const page = await pdf.getPage(pageIndex + 1);
      if (!alive) return;
      const viewport = page.getViewport({ scale: scale * dpr });
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.style.width = `${pageSize.width * scale}px`;
      canvas.style.height = `${pageSize.height * scale}px`;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const task = page.render({ canvasContext: ctx, viewport });
      currentDraw.current = task;
      await task.promise;
    })().catch((e) => { if (alive && e?.name !== 'RenderingCancelledException') setError(friendly(e)); });
    return () => { alive = false; currentDraw.current?.cancel?.(); };
  }, [file, pageIndex, scale, dpr, pageSize]);

  // pictures used by the edits must be loaded before they can be drawn
  useEffect(() => {
    let alive = true;
    for (const el of elements) {
      if (el.kind === 'image' && !images.current.has(el.src)) {
        loadImage(el.src).then((img) => { if (alive) { images.current.set(el.src, img); setImageTick((n) => n + 1); } }).catch(() => undefined);
      }
    }
    return () => { alive = false; };
  }, [elements]);

  const lookup = useCallback((src: string) => images.current.get(src) ?? null, []);

  /* ---------------------------------------------------------------- drawing the edits and the selection frame */
  useEffect(() => {
    const canvas = overlayRef.current;
    if (!canvas || !file) return;
    const w = Math.ceil(pageSize.width * scale * dpr);
    const h = Math.ceil(pageSize.height * scale * dpr);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    canvas.style.width = `${pageSize.width * scale}px`;
    canvas.style.height = `${pageSize.height * scale}px`;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const k = scale * dpr;
    drawElements(ctx, draft ? [...pageElements, draft] : pageElements, k, lookup);

    // snapping guides
    ctx.save();
    ctx.strokeStyle = '#6d28d9';
    ctx.lineWidth = 1 * dpr;
    ctx.setLineDash([4 * dpr, 4 * dpr]);
    if (guides.x) { ctx.beginPath(); ctx.moveTo((pageSize.width / 2) * k, 0); ctx.lineTo((pageSize.width / 2) * k, canvas.height); ctx.stroke(); }
    if (guides.y) { ctx.beginPath(); ctx.moveTo(0, (pageSize.height / 2) * k); ctx.lineTo(canvas.width, (pageSize.height / 2) * k); ctx.stroke(); }
    ctx.restore();

    // the frame and handles of the selected element
    const sel = selected && onPage(selected) ? selected : draft;
    if (sel) {
      const c = cornersOf(sel);
      ctx.save();
      ctx.strokeStyle = '#6d28d9';
      ctx.lineWidth = 1.5 * dpr;
      ctx.setLineDash(sel.locked ? [2 * dpr, 3 * dpr] : []);
      ctx.beginPath();
      c.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x * k, p.y * k) : ctx.lineTo(p.x * k, p.y * k)));
      ctx.closePath();
      ctx.stroke();
      if (!sel.locked && sel === selected) {
        const pos = handlePositions(sel);
        ctx.setLineDash([]);
        ctx.fillStyle = '#ffffff';
        for (const hnd of ['nw', 'ne', 'se', 'sw'] as const) {
          const s = 9 * dpr;
          ctx.fillRect(pos[hnd].x * k - s / 2, pos[hnd].y * k - s / 2, s, s);
          ctx.strokeRect(pos[hnd].x * k - s / 2, pos[hnd].y * k - s / 2, s, s);
        }
        const top = { x: (c[0].x + c[1].x) / 2, y: (c[0].y + c[1].y) / 2 };
        ctx.beginPath(); ctx.moveTo(top.x * k, top.y * k); ctx.lineTo(pos.rotate.x * k, pos.rotate.y * k); ctx.stroke();
        ctx.beginPath(); ctx.arc(pos.rotate.x * k, pos.rotate.y * k, 6 * dpr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
  }, [file, pageSize, scale, dpr, pageElements, draft, selected, guides, lookup, imageTick, onPage]);

  /* ---------------------------------------------------------------- pointer gestures */
  const toPage = (e: React.PointerEvent): Point => {
    const r = overlayRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };

  const startMark = (p: Point): EditorElement => {
    const base = { id: newId(), page: pageIndex, x: p.x, y: p.y, w: 0, h: 0, rotation: 0 };
    if (tool === 'redact') return { ...base, kind: 'redact', opacity: 1, fill: '#000000' } as RedactElement;
    const style = tool === 'underline' ? 'underline' : tool === 'strike' ? 'strike' : 'highlight';
    return { ...base, kind: 'mark', style, opacity: style === 'highlight' ? 0.45 : 1, color: style === 'highlight' ? '#ffe600' : '#dc2626', thickness: 1.5 } as MarkElement;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const p = toPage(e);
    const reach = 14 / scale;
    e.currentTarget.setPointerCapture(e.pointerId);
    const before = history.current.current;

    if (tool === 'text') {
      const el = defaultText(pageIndex, p);
      const box = measure(el);
      addAndSelect({ ...el, ...box, x: p.x - 4, y: p.y - box.h / 2 });
      requestAnimationFrame(() => { const t = document.querySelector<HTMLTextAreaElement>('[data-pe="text-input"]'); t?.focus(); t?.select(); });
      return;
    }
    if (tool !== 'select') {
      drag.current = { mode: 'draw', id: 'draft', start: p, orig: startMark(p), before };
      setDraft(drag.current.orig);
      return;
    }
    if (selected && onPage(selected) && !selected.locked) {
      const h = handleAt(selected, p, reach);
      if (h) {
        drag.current = { mode: h === 'rotate' ? 'rotate' : 'resize', id: selected.id, start: p, orig: selected, before, handle: h };
        return;
      }
    }
    const hit = topElementAt(elements, p, onPage, 3 / scale);
    if (hit) {
      setSelectedId(hit.id);
      drag.current = { mode: 'move', id: hit.id, start: p, orig: hit, before };
    } else {
      setSelectedId(null);
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = toPage(e);
    const d = drag.current;
    if (!d) {
      // just hovering: show what a press would do
      let c = tool === 'select' ? 'default' : 'crosshair';
      if (tool === 'select') {
        if (selected && onPage(selected) && !selected.locked) {
          const h = handleAt(selected, p, 14 / scale);
          if (h) c = h === 'rotate' ? 'grab' : h === 'nw' || h === 'se' ? 'nwse-resize' : 'nesw-resize';
        }
        if (c === 'default' && topElementAt(elements, p, onPage, 3 / scale)) c = 'move';
      }
      if (c !== cursor) setCursor(c);
      return;
    }

    if (d.mode === 'draw') {
      const x = Math.min(d.start.x, p.x); const y = Math.min(d.start.y, p.y);
      setDraft({ ...d.orig, x, y, w: Math.abs(p.x - d.start.x), h: Math.abs(p.y - d.start.y) } as EditorElement);
      return;
    }
    const orig = d.orig;
    let patch: Partial<EditorElement> = {};
    if (d.mode === 'move') {
      let x = orig.x + (p.x - d.start.x);
      let y = orig.y + (p.y - d.start.y);
      const kept = keepOnPage({ x, y, w: orig.w, h: orig.h }, pageSize);
      x = kept.x; y = kept.y;
      if (!e.altKey) {
        const s = snapToPage({ x, y, w: orig.w, h: orig.h }, pageSize, 5 / scale);
        x = s.x; y = s.y;
        if (s.guideX !== guides.x || s.guideY !== guides.y) setGuides({ x: s.guideX, y: s.guideY });
      }
      patch = { x, y };
    } else if (d.mode === 'rotate') {
      let deg = rotationToward(orig, p, e.shiftKey ? 15 : 0);
      for (const target of [0, 45, 90, 135, 180, 225, 270, 315, 360]) if (Math.abs(deg - target) <= 3) deg = target % 360;
      patch = { rotation: deg };
    } else if (d.mode === 'resize' && d.handle && d.handle !== 'rotate') {
      if (orig.kind === 'text') {
        const r = resizeFromHandle(orig, d.handle, p, true);
        const size = Math.min(400, Math.max(4, orig.size * (r.w / orig.w)));
        const box = measure({ ...orig, size });
        patch = { size, w: box.w, h: box.h, x: r.x + r.w / 2 - box.w / 2, y: r.y + r.h / 2 - box.h / 2 };
      } else {
        const keep = e.shiftKey || (orig.kind === 'image' && orig.lockAspect);
        patch = resizeFromHandle(orig, d.handle, p, keep);
      }
    }
    preview(elements.map((el) => (el.id === d.id ? ({ ...orig, ...patch } as EditorElement) : el)));
  };

  const endGesture = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    drag.current = null;
    if (guides.x || guides.y) setGuides({ x: false, y: false });
    if (!d) return;
    if (d.mode === 'draw') {
      const p = toPage(e);
      let el = draft;
      setDraft(null);
      if (!el) return;
      const dragged = Math.hypot(p.x - d.start.x, p.y - d.start.y) > 3 / scale;
      if (!dragged || el.w < 4 || el.h < 3) {
        // a plain tap: put down a standard-size box centred on the tap
        const w = 110; const h = tool === 'redact' ? 22 : 16;
        el = { ...el, x: d.start.x - w / 2, y: d.start.y - h / 2, w, h } as EditorElement;
      }
      setList(addElement(history.current.current, el));
      setSelectedId(el.id);
      return;
    }
    history.current.commit(d.before);
    setElements(history.current.current);
  };

  /* ---------------------------------------------------------------- keyboard */
  const onKeyDown = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest('input, textarea, select, [contenteditable="true"]')) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    if (e.key === 'Escape') { setTool('select'); setSelectedId(null); return; }
    if (!selected) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); setList(removeElement(elements, selected.id)); setSelectedId(null); return; }
    if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); const r = duplicateElement(elements, selected.id); setList(r.list); if (r.copy) setSelectedId(r.copy.id); return; }
    const step = e.shiftKey ? 10 : 1;
    const move: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (move[e.key]) { e.preventDefault(); setList(nudgeElement(elements, selected.id, move[e.key][0], move[e.key][1])); }
  };

  /* ---------------------------------------------------------------- adding things */
  const addPicture = (pic: LoadedPicture, label: ImageElement['label'], opts: { watermark?: boolean; width?: number } = {}) => {
    const maxW = opts.width ?? (label === 'signature' ? 170 : opts.watermark ? pageSize.width * 0.6 : Math.min(200, pageSize.width * 0.35));
    const { w, h } = fitWithin(pic.aspect, maxW, pageSize.height * 0.5);
    const box = placeAtCentre(w, h);
    addAndSelect({
      id: newId(), kind: 'image', page: pageIndex, ...box, rotation: opts.watermark ? -30 : 0, opacity: opts.watermark ? 0.2 : 1,
      src: pic.src, mime: pic.mime, aspect: pic.aspect, lockAspect: true, label,
      repeat: opts.watermark ? { pages: 'all' } : undefined
    });
  };

  const onLogoFile = async (list: FileList | null, watermark: boolean) => {
    const f = list?.[0];
    if (!f) return;
    try { addPicture(await pictureFromFile(f), watermark ? 'image' : 'logo', { watermark }); setError(''); } catch (e) { setError(friendly(e)); }
  };

  const addTextWatermark = () => {
    const base = defaultText(pageIndex, { x: 0, y: 0 });
    const el: TextElement = { ...base, text: 'CONFIDENTIAL', size: 72, bold: true, color: '#6b7280', opacity: 0.22, rotation: 325, align: 'center', repeat: { pages: 'all' } };
    const box = measure(el);
    addAndSelect({ ...el, ...box, ...placeAtCentre(box.w, box.h) });
  };

  /* ---------------------------------------------------------------- finding words */
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{ page: number; boxes: ReturnType<typeof findTextBoxes> }[] | null>(null);

  const runFind = async () => {
    const pdf = pdfRef.current;
    if (!pdf || !query.trim()) return;
    setBusy('Searching the pages…');
    try {
      const results: { page: number; boxes: ReturnType<typeof findTextBoxes> }[] = [];
      for (let i = 0; i < Math.min(pdf.numPages, 300); i += 1) {
        const page = await pdf.getPage(i + 1);
        const vp = page.getViewport({ scale: 1 });
        if (vp.rotation !== 0) continue; // upright pages only
        const content = await page.getTextContent();
        const runs: TextRun[] = [];
        for (const it of content.items as any[]) {
          if (!it.str || Math.abs(it.transform[1]) > 0.01 || Math.abs(it.transform[2]) > 0.01) continue;
          const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5]);
          runs.push({ text: it.str, x, y, width: it.width, height: Math.hypot(it.transform[2], it.transform[3]) || Math.abs(it.transform[3]) });
        }
        const boxes = findTextBoxes(runs, query);
        if (boxes.length) results.push({ page: i, boxes });
      }
      setFound(results);
    } catch (e) { setError(friendly(e)); } finally { setBusy(''); }
  };
  const foundCount = found?.reduce((n, r) => n + r.boxes.length, 0) ?? 0;

  const markAllFound = (kind: 'highlight' | 'redact') => {
    if (!found) return;
    const made: EditorElement[] = [];
    for (const r of found) {
      for (const b of r.boxes) {
        const base = { id: newId(), page: r.page, x: b.x, y: b.y, w: b.w, h: b.h, rotation: 0 };
        made.push(kind === 'redact'
          ? ({ ...base, kind: 'redact', opacity: 1, fill: '#000000' } as RedactElement)
          : ({ ...base, kind: 'mark', style: 'highlight', opacity: 0.45, color: '#ffe600', thickness: 1.5 } as MarkElement));
      }
    }
    setList([...history.current.current, ...made]);
    setNotice(`${made.length} ${kind === 'redact' ? 'black-out boxes' : 'highlights'} added. Check them on each page before you save.`);
  };

  /* ---------------------------------------------------------------- saving */
  const ensureImages = async () => {
    for (const el of elements) {
      if (el.kind === 'image' && !images.current.has(el.src)) images.current.set(el.src, await loadImage(el.src));
    }
  };

  const flattenPage = async (i: number, placed: EditorElement[]) => {
    const page = await pdfRef.current.getPage(i + 1);
    const base = page.getViewport({ scale: 1 });
    const s = Math.min(3, Math.max(1.5, 3200 / Math.max(base.width, base.height)));
    const vp = page.getViewport({ scale: s });
    const c = document.createElement('canvas');
    c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    drawElements(ctx, placed, s, lookup);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, 'image/png'));
    if (!blob) throw new ExportError('Could not turn the page into a picture.');
    return { png: new Uint8Array(await blob.arrayBuffer()) };
  };

  const rasterText = async (el: TextElement) => {
    const blob: Blob | null = await new Promise((r) => textToCanvas(el, 3).toBlob(r, 'image/png'));
    if (!blob) throw new ExportError('Could not draw that text.');
    return { png: new Uint8Array(await blob.arrayBuffer()) };
  };

  const save = async () => {
    if (!file || !requireAuth()) return;
    setError(''); setNotice('');
    setBusy('Saving your PDF…');
    try {
      await ensureImages();
      const out = await applyEdits(file.bytes, elements, { flattenPage, rasterText });
      saveFile({ filename: `${file.name.replace(/\.pdf$/i, '')}-edited.pdf`, mimeType: 'application/pdf', content: out });
      setNotice('Saved. Your edited PDF has been downloaded.');
      void recordToolUsage('pdf-editor', 'pdf-documents');
    } catch (e) {
      setError(friendly(e));
    } finally {
      setBusy('');
    }
  };

  /* ---------------------------------------------------------------- screen */
  const toolBtn = (id: Tool, label: string, Icon: React.ComponentType<{ className?: string }>) => (
    <button key={id} type="button" aria-pressed={tool === id} onClick={() => setTool(id)} className={`${BTN} ${tool === id ? ACTIVE : IDLE}`}>
      <Icon className="h-4 w-4" aria-hidden="true" /><span>{label}</span>
    </button>
  );

  if (!file) {
    return (
      <div data-testid="pdf-editor" className="space-y-4">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); pickFile(e.dataTransfer.files); }}
          className={`toon flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-3xl border-dashed bg-surface p-8 text-center ${dragOver ? 'ring-4 ring-accent' : ''}`}
        >
          <FileUp className="h-10 w-10 text-accent" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-extrabold text-text-primary">Open a PDF to edit</h2>
            <p className="mx-auto mt-1 max-w-md text-[13.5px] text-text-secondary">Add text, highlights, a logo, your signature, a watermark, or black out private details. Everything happens on your device and nothing is uploaded.</p>
          </div>
          <button type="button" onClick={() => fileInput.current?.click()} className={`${BTN} ${ACTIVE} px-6`}>Choose a PDF</button>
          <input ref={fileInput} type="file" accept="application/pdf,.pdf" className="sr-only" aria-label="PDF file" onChange={(e) => { pickFile(e.target.files); e.target.value = ''; }} />
          {busy && <p role="status" className="text-[13px] font-bold text-text-secondary">{busy}</p>}
          {error && <p role="alert" className="text-[13px] font-bold text-pop-coral">{error}</p>}
          <p className="text-[12px] text-text-muted">or drop a file here</p>
        </div>
      </div>
    );
  }

  const layers = [...pageElements].reverse();
  const label = (el: EditorElement) => (el.kind === 'text' ? `Text: ${el.text.replace(/\s+/g, ' ').slice(0, 22)}` : el.kind === 'image' ? el.label[0].toUpperCase() + el.label.slice(1) : el.kind === 'mark' ? el.style[0].toUpperCase() + el.style.slice(1) : 'Black-out box');

  return (
    <div data-testid="pdf-editor" className="space-y-3" onKeyDown={onKeyDown}>
      {/* the controls stay in view while you work on a big screen */}
      <div className="space-y-3">
      {/* the tools */}
      <div role="toolbar" aria-label="PDF editing tools" className="toon -mx-1 flex gap-2 overflow-x-auto rounded-2xl bg-surface p-2 sm:mx-0 sm:flex-wrap">
        {toolBtn('select', 'Select', MousePointer2)}
        {toolBtn('text', 'Text', Type)}
        {toolBtn('highlight', 'Highlight', Highlighter)}
        {toolBtn('underline', 'Underline', Underline)}
        {toolBtn('strike', 'Strike', Strikethrough)}
        {toolBtn('redact', 'Black out', EyeOff)}
        <button type="button" className={`${BTN} ${IDLE}`} onClick={() => logoInput.current?.click()}><ImagePlus className="h-4 w-4" aria-hidden="true" /> Logo or picture</button>
        <button type="button" className={`${BTN} ${IDLE}`} onClick={() => setShowSign(true)}><PenLine className="h-4 w-4" aria-hidden="true" /> Sign</button>
        <button type="button" className={`${BTN} ${IDLE}`} onClick={addTextWatermark}><Stamp className="h-4 w-4" aria-hidden="true" /> Text watermark</button>
        <button type="button" className={`${BTN} ${IDLE}`} onClick={() => markInput.current?.click()}><Stamp className="h-4 w-4" aria-hidden="true" /> Logo watermark</button>
        <input ref={logoInput} type="file" accept="image/*" className="sr-only" aria-label="Logo or picture file" onChange={(e) => { void onLogoFile(e.target.files, false); e.target.value = ''; }} />
        <input ref={markInput} type="file" accept="image/*" className="sr-only" aria-label="Logo watermark file" onChange={(e) => { void onLogoFile(e.target.files, true); e.target.value = ''; }} />
      </div>

      {/* the view: pages and zoom, side by side on a phone; each is its own small pill */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
        <div role="group" aria-label="Pages" className="toon flex items-center justify-between gap-1 rounded-2xl bg-surface p-1">
          <button type="button" className={VIEW_BTN} onClick={() => setPageIndex((p) => Math.max(0, p - 1))} disabled={pageIndex === 0} aria-label="Previous page"><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
          <span className="px-1 text-center text-[13px] font-bold whitespace-nowrap text-text-primary" aria-live="polite">Page {pageIndex + 1} of {pageCount}</span>
          <button type="button" className={VIEW_BTN} onClick={() => setPageIndex((p) => Math.min(pageCount - 1, p + 1))} disabled={pageIndex >= pageCount - 1} aria-label="Next page"><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
        </div>
        <div role="group" aria-label="Zoom" className="toon flex items-center justify-between gap-1 rounded-2xl bg-surface p-1">
          <button type="button" className={VIEW_BTN} onClick={() => setZoom((z) => Math.max(0.4, Math.round((z - 0.2) * 10) / 10))} aria-label="Zoom out"><ZoomOut className="h-4 w-4" aria-hidden="true" /></button>
          <span className="min-w-[40px] text-center text-[13px] font-bold text-text-primary">{Math.round(zoom * 100)}%</span>
          <button type="button" className={VIEW_BTN} onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.2) * 10) / 10))} aria-label="Zoom in"><ZoomIn className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" className={`${VIEW_BTN} px-2.5 text-[12.5px]`} onClick={() => setZoom(1)}>Fit</button>
        </div>
      </div>

      {/* the actions: undo and redo on their own, then open and download */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Undo and redo" className="flex items-center gap-2">
          <button type="button" className={`${BTN} ${IDLE}`} onClick={undo} disabled={!history.current.canUndo} aria-label="Undo"><Undo2 className="h-4 w-4" aria-hidden="true" /> Undo</button>
          <button type="button" className={`${BTN} ${IDLE}`} onClick={redo} disabled={!history.current.canRedo} aria-label="Redo"><Redo2 className="h-4 w-4" aria-hidden="true" /> Redo</button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {confirmOpen ? (
            <>
              <span className="text-[12.5px] font-bold text-text-secondary">Discard your edits and open another PDF?</span>
              <button type="button" className={`${BTN} ${IDLE}`} onClick={() => { setConfirmOpen(false); fileInput.current?.click(); }}>Yes, open another</button>
              <button type="button" className={`${BTN} ${IDLE}`} onClick={() => setConfirmOpen(false)}>Keep editing</button>
            </>
          ) : (
            <button type="button" className={`${BTN} ${IDLE}`} onClick={() => (elements.length ? setConfirmOpen(true) : fileInput.current?.click())}><FileUp className="h-4 w-4" aria-hidden="true" /> Open another</button>
          )}
          <input ref={fileInput} type="file" accept="application/pdf,.pdf" className="sr-only" aria-label="PDF file" onChange={(e) => { pickFile(e.target.files); e.target.value = ''; }} />
          <button type="button" className={`${BTN} ${ACTIVE} px-5`} onClick={() => void save()} disabled={!!busy}><Download className="h-4 w-4" aria-hidden="true" /> Download PDF</button>
        </div>
      </div>

      </div>

      {hasRedact && (
        <p className="rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3 text-[12.5px] font-semibold text-pop-ink">
          Pages with black-out boxes are saved as pictures, so what is underneath is gone for good. You will not be able to select text on those pages.
        </p>
      )}
      {error && <p role="alert" className="rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3 text-[13px] font-bold text-pop-ink">{error}</p>}
      {(busy || notice) && <p role="status" className="text-[13px] font-bold text-text-secondary">{busy || notice}</p>}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
        {/* the page */}
        <div ref={areaRef} className="toon min-w-0 overflow-auto rounded-2xl bg-[#ece7dc] p-2 dark:bg-[#241f3a]" style={{ maxHeight: '78vh' }}>
          <div className="relative mx-auto w-fit shadow-lg" style={{ width: pageSize.width * scale, height: pageSize.height * scale }}>
            <canvas ref={baseRef} aria-hidden="true" className="absolute left-0 top-0 block bg-white" />
            <canvas
              ref={overlayRef}
              role="img"
              tabIndex={0}
              aria-label={`Page ${pageIndex + 1} of ${pageCount}. Use the toolbar to add things, and the layers list to select them.`}
              data-testid="pdf-page"
              className="absolute left-0 top-0 block focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              style={{ cursor, touchAction: tool !== 'select' || selected ? 'none' : 'pan-x pan-y pinch-zoom' }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endGesture}
              onPointerCancel={endGesture}
            />
          </div>
        </div>

        {/* properties, layers, find */}
        <aside className="toon min-w-0 space-y-4 rounded-2xl bg-surface p-4" aria-label="Properties">
          {selected ? (
            <Inspector
              el={selected}
              pageCount={pageCount}
              onPatch={patchSelected}
              onOrder={(o: Order) => setList(reorderElement(elements, selected.id, o))}
              onDuplicate={() => { const r = duplicateElement(elements, selected.id); setList(r.list); if (r.copy) setSelectedId(r.copy.id); }}
              onDelete={() => { setList(removeElement(elements, selected.id)); setSelectedId(null); }}
            />
          ) : (
            <div className="space-y-3">
              <h2 className="font-display text-[15px] font-extrabold text-text-primary">How to edit</h2>
              <ul className="list-disc space-y-1 pl-5 text-[13px] text-text-secondary">
                <li>Pick a tool, then click or drag on the page.</li>
                <li>Click anything to select it. Drag to move, use the corners to resize and the round handle to turn it.</li>
                <li>Arrow keys nudge (Shift for bigger steps). Delete removes. Ctrl+Z undoes.</li>
              </ul>
              <div className="rounded-2xl border-2 border-border-subtle p-3">
                <label htmlFor="pe-find" className="mb-1 block text-[12px] font-extrabold uppercase tracking-wide text-text-muted">Find words in the PDF</label>
                <div className="flex gap-2">
                  <input id="pe-find" value={query} onChange={(e) => { setQuery(e.target.value); setFound(null); }} onKeyDown={(e) => { if (e.key === 'Enter') void runFind(); }} className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-border-subtle bg-canvas px-3 text-[14px] outline-none focus:border-accent focus:ring-2 focus:ring-accent-light" />
                  <button type="button" onClick={() => void runFind()} className={`${BTN} ${IDLE}`} aria-label="Find"><Search className="h-4 w-4" aria-hidden="true" /></button>
                </div>
                {found && (
                  <div className="mt-2 space-y-2" role="status">
                    <p className="text-[13px] font-bold text-text-primary">{foundCount === 0 ? 'No matches on upright pages.' : `${foundCount} match${foundCount === 1 ? '' : 'es'} on ${found.length} page${found.length === 1 ? '' : 's'}.`}</p>
                    {foundCount > 0 && (
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className={`${BTN} ${IDLE}`} onClick={() => markAllFound('highlight')}>Highlight all</button>
                        <button type="button" className={`${BTN} ${IDLE}`} onClick={() => markAllFound('redact')}>Black out all</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div>
            <h2 className="mb-1 flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wide text-text-muted"><Layers className="h-3.5 w-3.5" aria-hidden="true" /> On this page ({layers.length})</h2>
            {layers.length === 0 ? (
              <p className="text-[12.5px] text-text-muted">Nothing added to this page yet.</p>
            ) : (
              <ul className="space-y-1" aria-label="Layers on this page">
                {layers.map((el) => (
                  <li key={`${el.id}-${el.x}-${el.y}`}>
                    <button type="button" onClick={() => { setSelectedId(el.id); setTool('select'); }} aria-pressed={el.id === selectedId} className={`flex min-h-[44px] w-full items-center gap-2 rounded-xl border-2 px-3 text-left text-[13px] font-bold ${el.id === selectedId ? 'border-pop-ink bg-pop-sun text-pop-ink dark:border-black' : 'border-border-subtle text-text-primary'}`}>
                      <span className="min-w-0 flex-1 truncate">{label(el)}</span>
                      {el.repeat && <span className="text-[11px] font-semibold opacity-70">every page</span>}
                      {el.locked && <span className="text-[11px] font-semibold opacity-70">locked</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {showSign && <SignatureDialog onClose={() => setShowSign(false)} onDone={(pic) => { setShowSign(false); addPicture(pic, 'signature'); }} />}
    </div>
  );
}
