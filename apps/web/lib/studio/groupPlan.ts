/**
 * Group planning engine.
 *
 * Chalmilo-style flow — one link, everyone adds their constraints, one fair pick,
 * then lock, split and share. The difference: there is no server copy. The plan
 * travels inside the invite link itself, so the arithmetic below is fully
 * inspectable and the app never claims live sync it cannot provide.
 */

import { money } from './money';

export interface Person {
  id: string;
  name: string;
  /** Maximum this person will pay per head. null = no cap. */
  budget: number | null;
  /** Option ids this person can attend. Empty = no restriction given. */
  canAttend: string[];
  vote: string | null;
  /** What this person already paid toward the plan. */
  paid: number;
  /** Travel minutes to each option, keyed by option id. */
  travel: Record<string, number>;
  /** Things this person cares about, e.g. ["veg", "quiet"]. */
  prefs: string[];
}

export interface PlanOption {
  id: string;
  name: string;
  cost: number;
  /** datetime-local value, e.g. 2026-11-28T20:00 */
  when: string;
  place: string;
  mapUrl?: string;
  /** Tags the group can match preferences against, e.g. ["veg", "rooftop"]. */
  tags: string[];
}

export interface Room {
  v: 1;
  id: string;
  title: string;
  kind: string;
  currency: string;
  organiser: string;
  upi: string;
  people: Person[];
  options: PlanOption[];
  lockedOptionId: string | null;
  /** Optional poll deadline (datetime-local). Empty = no deadline. */
  closesAt: string;
}

export interface OptionScore {
  optionId: string;
  perHead: number;
  longestTrip: number;
  fit: number;
  reasons: string[];
}

export const PLAN_KINDS = [
  'Dinner',
  'Café',
  'Movie',
  'Gaming',
  'Active',
  'Trip',
  'House party',
  'Rent / flat',
  'Team offsite',
  'Other'
];

export function newId(prefix: string): string {
  const raw =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${raw}`;
}

export function emptyRoom(currency = 'INR'): Room {
  return {
    v: 1,
    id: newId('room'),
    title: '',
    kind: 'Dinner',
    currency,
    organiser: '',
    upi: '',
    people: [],
    options: [],
    lockedOptionId: null,
    closesAt: ''
  };
}

export function perHeadFor(room: Room, option: PlanOption): number {
  const headcount = Math.max(1, room.people.length);
  return option.cost / headcount;
}

/**
 * Fit score. Positive for votes and people who can make it, negative for people
 * the option blocks and for stretching budgets. Deterministic and shown in the UI
 * so nobody has to trust a black box.
 */
export function scoreOption(room: Room, option: PlanOption): OptionScore {
  const headcount = Math.max(1, room.people.length);
  const perHead = option.cost / headcount;

  const blocked = room.people
    .filter(person => person.canAttend.length > 0 && !person.canAttend.includes(option.id))
    .map(person => person.name);

  const overBudget = room.people
    .filter(person => person.budget !== null && perHead > person.budget + 0.005)
    .map(person => ({
      name: person.name,
      over: perHead - (person.budget as number)
    }));

  const votes = room.people.filter(person => person.vote === option.id).length;
  const attendees = headcount - blocked.length;
  const worstOverspend = overBudget.reduce((max, entry) => Math.max(max, entry.over), 0);
  const overspendRatio = perHead > 0 ? worstOverspend / perHead : 0;

  // Chalmilo-style travel fairness: the option whose longest trip is shortest
  // wins. Times are entered by people (or the organiser), never guessed.
  const travelMinutes = room.people
    .map(person => person.travel?.[option.id])
    .filter(
      (minutes): minutes is number =>
        typeof minutes === 'number' && Number.isFinite(minutes) && minutes > 0
    );
  const longestTrip = travelMinutes.length ? Math.max(...travelMinutes) : 0;

  const prefTotal = room.people.reduce((count, person) => count + person.prefs.length, 0);
  const prefMatched = room.people.reduce(
    (count, person) =>
      count +
      person.prefs.filter(pref =>
        option.tags.some(tag => tag.toLowerCase() === pref.toLowerCase())
      ).length,
    0
  );

  const fit =
    votes * 4 +
    attendees * 2 +
    (prefTotal ? (prefMatched / prefTotal) * 3 : 0) -
    blocked.length * 5 -
    overBudget.length * 3 -
    Math.min(8, overspendRatio * 10) -
    Math.min(10, longestTrip / 6);

  const reasons: string[] = [];
  reasons.push(
    room.people.length === 0
      ? 'Nobody has joined yet'
      : `${attendees} of ${room.people.length} can make it`
  );
  if (votes > 0) reasons.push(`${votes} vote${votes === 1 ? '' : 's'}`);
  if (overBudget.length > 0) {
    reasons.push(
      `${overBudget.length} over budget by up to ${money(worstOverspend, room.currency)}`
    );
  } else if (room.people.length > 0) {
    reasons.push('everyone within budget');
  }
  if (longestTrip > 0) reasons.push(`longest trip ${Math.round(longestTrip)} min`);
  if (prefTotal > 0) reasons.push(`${prefMatched} of ${prefTotal} preferences met`);
  reasons.push(`${money(perHead, room.currency)} per head`);

  return {
    optionId: option.id,
    perHead,
    longestTrip,
    fit: Math.round(fit * 10) / 10,
    reasons
  };
}

export interface DeadlineStatus {
  hasDeadline: boolean;
  closed: boolean;
  label: string;
}

export function deadlineStatus(room: Room): DeadlineStatus {
  if (!room.closesAt) return { hasDeadline: false, closed: false, label: '' };
  const target = new Date(room.closesAt).getTime();
  if (!Number.isFinite(target)) return { hasDeadline: false, closed: false, label: '' };
  const msLeft = target - Date.now();
  if (msLeft <= 0) {
    return { hasDeadline: true, closed: true, label: 'Poll closed' };
  }
  const minutes = Math.floor(msLeft / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const label =
    days >= 1
      ? `Closes in ${days}d ${hours % 24}h`
      : hours >= 1
        ? `Closes in ${hours}h ${minutes % 60}m`
        : `Closes in ${minutes}m`;
  return { hasDeadline: true, closed: false, label };
}

export function rankOptions(room: Room): OptionScore[] {
  return room.options
    .map(option => scoreOption(room, option))
    .sort((a, b) => (b.fit - a.fit) || (a.perHead - b.perHead));
}

export function winnerOption(room: Room): PlanOption | null {
  if (!room.options.length) return null;
  const ranked = rankOptions(room);
  return room.options.find(option => option.id === ranked[0].optionId) || null;
}

/** Exact split that always adds back to the total, down to the last paisa. */
function splitEqually(total: number, people: number): number[] {
  const count = Math.max(1, Math.floor(people));
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / count);
  const remainder = cents - base * count;
  return Array.from({ length: count }, (_, index) => (base + (index < remainder ? 1 : 0)) / 100);
}

interface ShareLine {
  name: string;
  amount: number;
  upiUri: string | null;
}

export function sharesFor(room: Room, option: PlanOption): ShareLine[] {
  const amounts = splitEqually(option.cost, Math.max(1, room.people.length));
  return room.people.map((person, index) => ({
    name: person.name,
    amount: amounts[index] ?? 0,
    upiUri: room.upi ? upiUri({
      vpa: room.upi,
      name: room.organiser || 'Organiser',
      amount: amounts[index] ?? 0,
      note: `${room.title || 'Plan'} · ${option.name}`,
      currency: room.currency
    }) : null
  }));
}

function upiUri(params: {
  vpa: string;
  name: string;
  amount: number;
  note: string;
  currency: string;
}): string {
  const query = new URLSearchParams({
    pa: params.vpa,
    pn: params.name,
    am: params.amount.toFixed(2),
    cu: params.currency || 'INR',
    tn: params.note.slice(0, 50)
  });
  return `upi://pay?${query.toString()}`;
}

export function mapUrlFor(option: PlanOption): string | null {
  if (option.mapUrl && /^https?:\/\//i.test(option.mapUrl)) return option.mapUrl;
  if (!option.place.trim()) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(option.place.trim())}`;
}

function parseWhen(when: string): Date | null {
  if (!when) return null;
  const parsed = new Date(when);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function whenLabel(option: PlanOption): string {
  const date = parseWhen(option.when);
  if (!date) return 'Time not set';
  return date.toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit'
  });
}

export function icsFor(room: Room, option: PlanOption): string {
  const start = parseWhen(option.when) || new Date();
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const stamp = (date: Date) =>
    [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('') +
    'T' +
    [
      String(date.getHours()).padStart(2, '0'),
      String(date.getMinutes()).padStart(2, '0'),
      '00'
    ].join('');

  const escape = (text: string) =>
    text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  const headcount = Math.max(1, room.people.length);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Buzz Studio//Group Plan//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${room.id}@banaobuzz`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(room.title || option.name)}`,
    `LOCATION:${escape(option.place || '')}`,
    `DESCRIPTION:${escape(
      `${option.name} · ${money(option.cost / headcount, room.currency)} per head · ${headcount} people`
    )}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ];
  return lines.join('\r\n');
}

export function shareMessage(room: Room, option: PlanOption | null): string {
  const headcount = Math.max(1, room.people.length);
  if (!option) {
    return `${room.title || 'Our plan'} — add your budget and vote: ${typeof window !== 'undefined' ? window.location.href : ''}`;
  }
  const bits = [
    `${room.title || 'Our plan'}`,
    `${option.name}${option.when ? ` · ${whenLabel(option)}` : ''}`,
    option.place ? `at ${option.place}` : '',
    `${money(option.cost / headcount, room.currency)} each (${headcount} people)`,
    'Locked in Buzz Studio'
  ].filter(Boolean);
  return bits.join('\n');
}

/* ------------------------------------------------------------------ */
/* Link state                                                          */
/* ------------------------------------------------------------------ */

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '===='.slice((padded.length % 4) || 4));
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeRoom(room: Room): string {
  return toBase64Url(JSON.stringify(room));
}

export function decodeRoom(encoded: string): Room | null {
  try {
    const parsed = JSON.parse(fromBase64Url(encoded));
    if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.people) || !Array.isArray(parsed.options)) {
      return null;
    }
    const base = emptyRoom(typeof parsed.currency === 'string' ? parsed.currency : 'INR');
    return {
      ...base,
      ...parsed,
      people: parsed.people.map((person: any) => ({
        id: String(person.id || newId('p')),
        name: String(person.name || 'Guest'),
        budget:
          person.budget === null || person.budget === undefined || person.budget === ''
            ? null
            : Number(person.budget),
        canAttend: Array.isArray(person.canAttend) ? person.canAttend.map(String) : [],
        vote: person.vote ? String(person.vote) : null,
        paid: Number(person.paid) || 0,
        travel:
          person.travel && typeof person.travel === 'object'
            ? Object.fromEntries(
                Object.entries(person.travel).map(([key, value]) => [key, Number(value) || 0])
              )
            : {},
        prefs: Array.isArray(person.prefs) ? person.prefs.map(String).slice(0, 8) : []
      })),
      options: parsed.options.map((option: any) => ({
        id: String(option.id || newId('o')),
        name: String(option.name || 'Option'),
        cost: Number(option.cost) || 0,
        when: String(option.when || ''),
        place: String(option.place || ''),
        mapUrl: option.mapUrl ? String(option.mapUrl) : undefined,
        tags: Array.isArray(option.tags) ? option.tags.map(String).slice(0, 10) : []
      })),
      lockedOptionId: parsed.lockedOptionId ? String(parsed.lockedOptionId) : null,
      closesAt: typeof parsed.closesAt === 'string' ? parsed.closesAt : ''
    };
  } catch {
    return null;
  }
}

export function readRoomFromHash(hash: string): Room | null {
  const value = hash.replace(/^#/, '');
  if (!value) return null;
  const params = new URLSearchParams(value);
  const payload = params.get('p');
  return payload ? decodeRoom(payload) : null;
}

/** Build a settlement ledger for the real splitwise engine. */
export function ledgerFromRoom(room: Room): string {
  // Include everyone once anybody has paid, so the settlement engine can offset
  // the payers against the people who still owe their share.
  const anyonePaid = room.people.some(person => person.paid > 0);
  if (!anyonePaid) return '';
  return room.people
    .map(person => `${person.name.replace(/[:\r\n]/g, ' ').trim()}:${person.paid}`)
    .join('\n');
}
