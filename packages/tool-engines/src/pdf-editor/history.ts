import { newId, type EditorElement } from './types';

/** Undo and redo over snapshots. Snapshots are immutable lists, so keeping many is cheap. */
export class History<T> {
  private past: T[] = [];
  private future: T[] = [];

  constructor(private present: T, private readonly limit = 100) {}

  get current(): T { return this.present; }
  get canUndo(): boolean { return this.past.length > 0; }
  get canRedo(): boolean { return this.future.length > 0; }

  /** Make a change that can be undone. Setting the same value again records nothing. */
  push(next: T): T {
    if (next === this.present) return this.present;
    this.past.push(this.present);
    if (this.past.length > this.limit) this.past.shift();
    this.present = next;
    this.future = [];
    return this.present;
  }

  /** Change the current value without a new undo step (while dragging, before the gesture is finished). */
  replace(next: T): T {
    this.present = next;
    return this.present;
  }

  /** Close a gesture: `before` is how things were when it began, and it becomes the one undo step. */
  commit(before: T): T {
    if (before !== this.present) {
      this.past.push(before);
      if (this.past.length > this.limit) this.past.shift();
      this.future = [];
    }
    return this.present;
  }

  undo(): T {
    const prev = this.past.pop();
    if (prev !== undefined) { this.future.push(this.present); this.present = prev; }
    return this.present;
  }

  redo(): T {
    const next = this.future.pop();
    if (next !== undefined) { this.past.push(this.present); this.present = next; }
    return this.present;
  }
}

/* ---------------------------------------------------------------------- operations on the list of elements */

export const addElement = (list: EditorElement[], el: EditorElement): EditorElement[] => [...list, el];

export const removeElement = (list: EditorElement[], id: string): EditorElement[] => list.filter((e) => e.id !== id);

export function updateElement(list: EditorElement[], id: string, patch: Partial<EditorElement>): EditorElement[] {
  return list.map((e) => (e.id === id ? ({ ...e, ...patch } as EditorElement) : e));
}

/** A copy a little down and to the right of the original, selected by the caller. */
export function duplicateElement(list: EditorElement[], id: string, offset = 14): { list: EditorElement[]; copy: EditorElement | null } {
  const source = list.find((e) => e.id === id);
  if (!source) return { list, copy: null };
  const copy = { ...source, id: newId(), x: source.x + offset, y: source.y + offset, locked: false } as EditorElement;
  return { list: [...list, copy], copy };
}

export type Order = 'front' | 'back' | 'forward' | 'backward';

/** Move an element within the stack. Later in the list is on top. */
export function reorderElement(list: EditorElement[], id: string, order: Order): EditorElement[] {
  const i = list.findIndex((e) => e.id === id);
  if (i < 0) return list;
  const next = [...list];
  const [el] = next.splice(i, 1);
  const to = order === 'front' ? next.length : order === 'back' ? 0 : order === 'forward' ? Math.min(next.length, i + 1) : Math.max(0, i - 1);
  next.splice(to, 0, el);
  return next.every((e, k) => e === list[k]) ? list : next;
}

/** Move an element by a distance (arrow keys). */
export function nudgeElement(list: EditorElement[], id: string, dx: number, dy: number): EditorElement[] {
  const el = list.find((e) => e.id === id);
  if (!el || el.locked) return list;
  return updateElement(list, id, { x: el.x + dx, y: el.y + dy });
}
