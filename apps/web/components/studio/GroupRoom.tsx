'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  ExternalLink,
  ImageDown,
  IndianRupee,
  Link2,
  MapPin,
  MessageCircle,
  Plus,
  Receipt,
  Share2,
  Sparkles,
  Trash2,
  Users,
  Vote
} from 'lucide-react';
import { runToolEngine } from '@banao/tool-engines';
import {
  PLAN_KINDS,
  deadlineStatus,
  emptyRoom,
  encodeRoom,
  icsFor,
  ledgerFromRoom,
  mapUrlFor,
  newId,
  perHeadFor,
  rankOptions,
  readRoomFromHash,
  shareMessage,
  sharesFor,
  whenLabel,
  winnerOption,
  type Person,
  type PlanOption,
  type Room
} from '@/lib/studio/groupPlan';
import { CURRENCY_CHOICES, money } from '@/lib/studio/money';
import { downloadText } from '@/lib/studio/runner';
import { downloadPlanCard } from '@/lib/studio/shareCard';

const inputClass =
  'w-full rounded-xl border-2 border-pop-ink bg-surface px-3 py-2.5 text-[13px] font-bold text-text-primary shadow-toon-sm outline-none placeholder:font-normal placeholder:text-text-muted focus:ring-2 focus:ring-accent/40';

const labelClass = 'mb-1 block text-[11px] font-extrabold uppercase tracking-[0.07em] text-text-secondary';

function splitTags(raw: string): string[] {
  return raw
    .split(',')
    .map(tag => tag.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 8);
}

function CopyButton({
  text,
  label,
  onCopied,
  copiedKey,
  cacheKey,
  tone = 'sun'
}: {
  text: string;
  label: string;
  onCopied: (key: string) => void;
  copiedKey: string | null;
  cacheKey: string;
  tone?: 'sun' | 'mint';
}) {
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          onCopied(cacheKey);
        } catch {
          onCopied('');
        }
      }}
      className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink px-3 py-1.5 text-[12px] font-extrabold text-pop-ink shadow-toon-sm ${
        tone === 'mint' ? 'bg-pop-mint' : 'bg-pop-sun'
      }`}
    >
      {copiedKey === cacheKey ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copiedKey === cacheKey ? 'Copied' : label}
    </button>
  );
}

export function GroupRoom() {
  const [room, setRoom] = useState<Room | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [tab, setTab] = useState<'people' | 'options' | 'decide'>('people');
  const [copied, setCopied] = useState<string | null>(null);
  const [settlements, setSettlements] = useState<string[]>([]);
  const [settlementNote, setSettlementNote] = useState('');

  const [newPerson, setNewPerson] = useState({
    name: '',
    budget: '',
    paid: '',
    vote: '',
    prefs: '',
    canAttend: [] as string[]
  });
  const [newOption, setNewOption] = useState({
    name: '',
    cost: '',
    when: '',
    place: '',
    mapUrl: '',
    tags: ''
  });

  const [start, setStart] = useState({
    title: '',
    kind: 'Dinner',
    organiser: '',
    upi: '',
    currency: 'INR',
    closesAt: ''
  });

  const [showAll, setShowAll] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const decoded = readRoomFromHash(window.location.hash);
    if (decoded) {
      setRoom(decoded);
      setTab(decoded.options.length ? 'decide' : 'options');
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!room) return;
    const encoded = encodeRoom(room);
    const url = `${window.location.pathname}#p=${encoded}`;
    window.history.replaceState(null, '', url);
  }, [room]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const ranked = useMemo(() => (room ? rankOptions(room) : []), [room]);
  const winner = useMemo(() => (room ? winnerOption(room) : null), [room]);
  const deadline = useMemo(() => (room ? deadlineStatus(room) : null), [room, now]);
  const lockedOption = room?.options.find(option => option.id === room.lockedOptionId) || null;

  const inviteLink = useMemo(
    () =>
      room && typeof window !== 'undefined'
        ? `${window.location.origin}/together#p=${encodeRoom(room)}`
        : '',
    [room]
  );

  const markCopied = (key: string) => {
    setCopied(key);
    setTimeout(() => setCopied(current => (current === key ? null : current)), 1800);
  };

  const startRoom = () => {
    if (!start.title.trim() || !start.organiser.trim()) return;
    const base = emptyRoom(start.currency);
    const organiser: Person = {
      id: newId('p'),
      name: start.organiser.trim(),
      budget: null,
      canAttend: [],
      vote: null,
      paid: 0,
      travel: {},
      prefs: []
    };
    setRoom({
      ...base,
      title: start.title.trim(),
      kind: start.kind,
      organiser: start.organiser.trim(),
      upi: start.upi.trim(),
      closesAt: start.closesAt,
      people: [organiser]
    });
    setTab('options');
  };

  const updateRoom = (patch: Partial<Room>) => {
    setRoom(current => (current ? { ...current, ...patch } : current));
  };

  const addPerson = () => {
    if (!room || !newPerson.name.trim()) return;
    const person: Person = {
      id: newId('p'),
      name: newPerson.name.trim().replace(/[:\r\n]/g, ' ').slice(0, 40),
      budget: newPerson.budget === '' ? null : Number(newPerson.budget),
      canAttend: newPerson.canAttend,
      vote: newPerson.vote || null,
      paid: Number(newPerson.paid) || 0,
      travel: {},
      prefs: splitTags(newPerson.prefs)
    };
    updateRoom({ people: [...room.people, person] });
    setNewPerson({ name: '', budget: '', paid: '', vote: '', prefs: '', canAttend: [] });
  };

  const removePerson = (id: string) => {
    if (!room) return;
    updateRoom({ people: room.people.filter(person => person.id !== id) });
  };

  const patchPerson = (id: string, patch: Partial<Person>) => {
    if (!room) return;
    updateRoom({
      people: room.people.map(person => (person.id === id ? { ...person, ...patch } : person))
    });
  };

  const addOption = () => {
    if (!room || !newOption.name.trim()) return;
    const option: PlanOption = {
      id: newId('o'),
      name: newOption.name.trim().slice(0, 48),
      cost: Number(newOption.cost) || 0,
      when: newOption.when,
      place: newOption.place.trim(),
      mapUrl: newOption.mapUrl.trim() || undefined,
      tags: splitTags(newOption.tags)
    };
    updateRoom({ options: [...room.options, option] });
    setNewOption({ name: '', cost: '', when: '', place: '', mapUrl: '', tags: '' });
  };

  const removeOption = (id: string) => {
    if (!room) return;
    updateRoom({
      options: room.options.filter(option => option.id !== id),
      people: room.people.map(person => ({
        ...person,
        vote: person.vote === id ? null : person.vote,
        canAttend: person.canAttend.filter(optionId => optionId !== id)
      })),
      lockedOptionId: room.lockedOptionId === id ? null : room.lockedOptionId
    });
  };

  const lockPlan = async (option: PlanOption) => {
    if (!room) return;
    updateRoom({ lockedOptionId: option.id });
    setTab('decide');

    const ledger = ledgerFromRoom(room);
    if (!ledger) {
      setSettlements([]);
      setSettlementNote('Add what each person paid to see settlement transfers.');
      return;
    }
    const result = await runToolEngine('splitwise-style-group-expense-splitter', {
      expenses: ledger,
      currency: room.currency
    });
    if (result.success) {
      const text = String(result.resultView?.copyText || result.resultView?.subheadline || '');
      setSettlements(text.split('\n').filter(Boolean));
      setSettlementNote('Calculated by the group-expense engine with minimum transfers.');
    } else {
      setSettlements([]);
      setSettlementNote('Settlement needs at least two people with paid amounts.');
    }
  };

  const resetRoom = () => {
    setRoom(null);
    setSettlements([]);
    setSettlementNote('');
    setTab('people');
    setStart({ title: '', kind: 'Dinner', organiser: '', upi: '', currency: 'INR', closesAt: '' });
    setConfirmDelete(false);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  const downloadCard = async () => {
    const option = lockedOption || winner;
    if (!room || !option) return;
    await downloadPlanCard({
      title: room.title,
      kind: room.kind,
      optionName: option.name,
      when: whenLabel(option),
      place: option.place,
      perHead: perHeadFor(room, option),
      currency: room.currency,
      people: room.people.map(person => person.name),
      organiser: room.organiser,
      inviteLink,
      locked: Boolean(room.lockedOptionId)
    });
  };

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-3xl border-2 border-pop-ink bg-surface/60" />;
  }

  /* ---------------------------------------------------------------- */
  /* Start screen                                                      */
  /* ---------------------------------------------------------------- */
  if (!room) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border-2 border-pop-ink bg-surface p-5 shadow-toon sm:p-7">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-pop-ink bg-pop-lilac text-pop-ink">
            <Users className="h-5 w-5" strokeWidth={2.4} />
          </span>
          <div>
            <h2 className="font-display text-[20px] font-extrabold leading-tight text-text-primary">
              Start a group plan
            </h2>
            <p className="text-[12px] font-semibold text-text-muted">No account. The plan lives in the link.</p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="plan-title" className={labelClass}>What is the plan?</label>
            <input
              id="plan-title"
              value={start.title}
              onChange={event => setStart(prev => ({ ...prev, title: event.target.value }))}
              placeholder="Friday dinner · Team offsite · Flat hunt"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="plan-kind" className={labelClass}>Type</label>
            <select
              id="plan-kind"
              value={start.kind}
              onChange={event => setStart(prev => ({ ...prev, kind: event.target.value }))}
              className={inputClass}
            >
              {PLAN_KINDS.map(kind => (
                <option key={kind} value={kind}>{kind}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="plan-currency" className={labelClass}>Currency</label>
            <select
              id="plan-currency"
              value={start.currency}
              onChange={event => setStart(prev => ({ ...prev, currency: event.target.value }))}
              className={inputClass}
            >
              {CURRENCY_CHOICES.map(option => (
                <option key={String(option.value)} value={String(option.value)}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="plan-organiser" className={labelClass}>Your name</label>
            <input
              id="plan-organiser"
              value={start.organiser}
              onChange={event => setStart(prev => ({ ...prev, organiser: event.target.value }))}
              placeholder="Who is collecting?"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="plan-upi" className={labelClass}>UPI ID (optional)</label>
            <input
              id="plan-upi"
              value={start.upi}
              onChange={event => setStart(prev => ({ ...prev, upi: event.target.value }))}
              placeholder="name@bank"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="plan-closes" className={labelClass}>Close the poll (optional)</label>
            <input
              id="plan-closes"
              type="datetime-local"
              value={start.closesAt}
              onChange={event => setStart(prev => ({ ...prev, closesAt: event.target.value }))}
              className={inputClass}
            />
            <p className="mt-1 text-[11px] font-semibold text-text-muted">
              After this, the room shows “poll closed” so the organiser can lock the plan. Nothing locks automatically.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={startRoom}
          disabled={!start.title.trim() || !start.organiser.trim()}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-pop-ink bg-accent px-4 py-3 font-display text-[14px] font-extrabold text-white shadow-toon transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          Create the room <ArrowRight className="h-4 w-4" />
        </button>

        <p className="mt-4 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-[11.5px] font-semibold leading-relaxed text-text-muted">
          Everyone opens the same link, adds their budget and vote, then sends the updated link back. Nothing is
          stored on a server — the plan is carried inside the URL, so it works with no sign-up at all.
        </p>
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  /* Room                                                              */
  /* ---------------------------------------------------------------- */
  const lockedShares = lockedOption ? sharesFor(room, lockedOption) : [];
  const totalForLocked = lockedOption ? lockedOption.cost : 0;

  return (
    <div className="space-y-5">
      {/* Room header */}
      <div className="rounded-2xl border-2 border-pop-ink bg-surface p-4 shadow-toon-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow text-accent">{room.kind} · {room.people.length} people · {room.options.length} options</p>
            <h2 className="mt-0.5 font-display text-[22px] font-extrabold leading-tight text-text-primary">
              {room.title}
            </h2>
            <p className="mt-1 text-[11.5px] font-semibold text-text-muted">
              Organiser: {room.organiser}{room.upi ? ` · ${room.upi}` : ' · add a UPI ID to enable pay links'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={inviteLink} label="Copy invite link" cacheKey="invite" copiedKey={copied} onCopied={markCopied} />
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `${room.title}\n${lockedOption ? shareMessage(room, lockedOption) : 'Add your budget and vote here:'}\n${inviteLink}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-pop-mint px-3 py-1.5 text-[12px] font-extrabold text-pop-ink shadow-toon-sm"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
            </a>
            <button
              type="button"
              onClick={resetRoom}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong px-2.5 py-1.5 text-[11.5px] font-bold text-text-muted hover:text-text-primary"
            >
              New plan
            </button>
          </div>
        </div>

        <div className="mt-3 flex gap-1 rounded-xl border-2 border-pop-ink bg-canvas p-1">
          {([
            { id: 'people', label: 'People', icon: Users, count: room.people.length },
            { id: 'options', label: 'Options', icon: MapPin, count: room.options.length },
            { id: 'decide', label: 'Decide', icon: Vote, count: null }
          ] as const).map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[12px] font-extrabold transition-colors ${
                tab === item.id ? 'bg-accent text-white' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
              {item.count !== null ? (
                <span className={`rounded-full px-1.5 text-[10.5px] ${tab === item.id ? 'bg-white/20' : 'bg-surface'}`}>
                  {item.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {/* Locked summary */}
      {lockedOption ? (
        <section className="rounded-3xl border-2 border-pop-ink bg-pop-mint/40 p-4 shadow-toon sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-pop-ink bg-pop-mint px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-pop-ink">
              <Check className="h-3.5 w-3.5" /> Locked in
            </span>
            <span className="text-[11.5px] font-bold text-text-secondary">
              {money(perHeadFor(room, lockedOption), room.currency)} each · {room.people.length} people
            </span>
          </div>
          <h3 className="mt-2 font-display text-[24px] font-extrabold leading-tight text-text-primary">
            {lockedOption.name}
          </h3>
          <p className="mt-1 text-[13px] font-bold text-text-secondary">
            {whenLabel(lockedOption)}
            {lockedOption.place ? ` · ${lockedOption.place}` : ''}
          </p>

          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <div className="rounded-xl border-2 border-pop-ink bg-surface p-3 shadow-toon-sm">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-text-muted">
                Split · {money(totalForLocked, room.currency)} total
              </p>
              <ul className="mt-2 space-y-1.5">
                {lockedShares.map(share => (
                  <li key={share.name} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-[12.5px] font-bold text-text-primary">{share.name}</span>
                    <span className="flex items-center gap-2">
                      <span className="text-[12.5px] font-extrabold tabular-nums text-text-primary">
                        {money(share.amount, room.currency)}
                      </span>
                      {share.upiUri ? (
                        <a
                          href={share.upiUri}
                          className="inline-flex items-center gap-1 rounded-md border border-border-strong px-2 py-1 text-[10.5px] font-extrabold text-accent hover:bg-canvas"
                        >
                          <IndianRupee className="h-3 w-3" /> Pay
                        </a>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton
                  text={lockedShares.map(share => `${share.name}: ${money(share.amount, room.currency)}`).join('\n')}
                  label="Copy split"
                  cacheKey="split"
                  copiedKey={copied}
                  onCopied={markCopied}
                  tone="mint"
                />
                <button
                  type="button"
                  onClick={() => {
                    const file = `${(room.title || 'plan').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
                    downloadText(file, icsFor(room, lockedOption), 'text/calendar;charset=utf-8');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-surface px-3 py-1.5 text-[12px] font-extrabold text-pop-ink shadow-toon-sm"
                >
                  <CalendarPlus className="h-3.5 w-3.5" /> Calendar invite
                </button>
                {mapUrlFor(lockedOption) ? (
                  <a
                    href={mapUrlFor(lockedOption) as string}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong px-3 py-1.5 text-[12px] font-bold text-text-secondary hover:text-text-primary"
                  >
                    <MapPin className="h-3.5 w-3.5" /> Map
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={downloadCard}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-pop-sun px-3 py-1.5 text-[12px] font-extrabold text-pop-ink shadow-toon-sm"
                >
                  <ImageDown className="h-3.5 w-3.5" /> Card
                </button>
              </div>
            </div>

            <div className="rounded-xl border-2 border-pop-ink bg-surface p-3 shadow-toon-sm">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-text-muted">
                Settle up · who paid what
              </p>
              {settlements.length ? (
                <ul className="mt-2 space-y-1">
                  {settlements.map(line => (
                    <li key={line} className="rounded-lg bg-canvas px-2 py-1.5 text-[12px] font-bold text-text-primary">
                      {line}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[12px] font-semibold text-text-muted">
                  {settlementNote || 'Add paid amounts in the People tab, then lock again.'}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton
                  text={shareMessage(room, lockedOption) + '\n' + inviteLink}
                  label="Copy plan card"
                  cacheKey="card"
                  copiedKey={copied}
                  onCopied={markCopied}
                  tone="mint"
                />
                <button
                  type="button"
                  onClick={() => updateRoom({ lockedOptionId: null })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong px-2.5 py-1.5 text-[11.5px] font-bold text-text-muted hover:text-text-primary"
                >
                  Unlock to edit
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* People */}
      {tab === 'people' ? (
        <section className="rounded-2xl border-2 border-pop-ink bg-surface p-4 shadow-toon-sm">
          <h3 className="font-display text-[17px] font-extrabold text-text-primary">Who is coming?</h3>
          <p className="mt-0.5 text-[12px] font-semibold text-text-muted">
            Each person adds their cap and their vote. No cap means “anything is fine”.
          </p>

          <ul className="mt-3 space-y-2">
            {room.people.map(person => (
              <li
                key={person.id}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-border-subtle bg-canvas px-3 py-2"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-pop-ink bg-pop-lilac text-[11px] font-extrabold text-pop-ink">
                  {person.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold text-text-primary">
                  {person.name}
                </span>
                <span className="text-[11.5px] font-bold text-text-muted">
                  {person.budget === null ? 'no cap' : `cap ${money(person.budget, room.currency)}`}
                </span>
                <label className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide text-text-muted">
                  paid
                  <input
                    value={person.paid || ''}
                    onChange={event => patchPerson(person.id, { paid: Number(event.target.value) || 0 })}
                    inputMode="decimal"
                    placeholder="0"
                    aria-label={`Amount paid by ${person.name}`}
                    className="w-16 rounded-md border border-border-strong bg-surface px-1.5 py-1 text-[11px] font-extrabold text-text-primary"
                  />
                </label>
                {person.prefs.length ? (
                  <span className="text-[10.5px] font-bold text-text-muted">{person.prefs.join(' · ')}</span>
                ) : null}
                <select
                  value={person.vote || ''}
                  onChange={event => patchPerson(person.id, { vote: event.target.value || null })}
                  className="rounded-lg border border-border-strong bg-surface px-2 py-1 text-[11px] font-bold text-text-primary"
                  aria-label={`Vote for ${person.name}`}
                >
                  <option value="">No vote</option>
                  {room.options.map(option => (
                    <option key={option.id} value={option.id}>{option.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => removePerson(person.id)}
                  aria-label={`Remove ${person.name}`}
                  className="rounded p-1 text-text-muted hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-4 rounded-xl border-2 border-dashed border-border-strong p-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-text-secondary">Add yourself</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <input
                value={newPerson.name}
                onChange={event => setNewPerson(prev => ({ ...prev, name: event.target.value }))}
                placeholder="Your name"
                aria-label="Your name"
                className={inputClass}
              />
              <input
                value={newPerson.budget}
                onChange={event => setNewPerson(prev => ({ ...prev, budget: event.target.value }))}
                placeholder={`Max per head (${room.currency})`}
                inputMode="decimal"
                aria-label="Maximum per head"
                className={inputClass}
              />
              <input
                value={newPerson.paid}
                onChange={event => setNewPerson(prev => ({ ...prev, paid: event.target.value }))}
                placeholder="Already paid (optional)"
                inputMode="decimal"
                aria-label="Amount already paid"
                className={inputClass}
              />
              <input
                value={newPerson.prefs}
                onChange={event => setNewPerson(prev => ({ ...prev, prefs: event.target.value }))}
                placeholder="Prefs: veg, quiet"
                aria-label="Your preferences"
                className={inputClass}
              />
            </div>

            {room.options.length ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="self-center text-[11px] font-bold text-text-muted">Can make:</span>
                {room.options.map(option => {
                  const active = newPerson.canAttend.includes(option.id);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() =>
                        setNewPerson(prev => ({
                          ...prev,
                          canAttend: active
                            ? prev.canAttend.filter(id => id !== option.id)
                            : [...prev.canAttend, option.id]
                        }))
                      }
                      className={`rounded-full border-2 px-2.5 py-1 text-[11px] font-extrabold ${
                        active
                          ? 'border-pop-ink bg-pop-mint text-pop-ink'
                          : 'border-border-strong text-text-muted'
                      }`}
                    >
                      {option.name}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <select
                value={newPerson.vote}
                onChange={event => setNewPerson(prev => ({ ...prev, vote: event.target.value }))}
                className="rounded-lg border-2 border-pop-ink bg-surface px-2 py-2 text-[11.5px] font-bold text-text-primary"
                aria-label="Your vote"
              >
                <option value="">No vote yet</option>
                {room.options.map(option => (
                  <option key={option.id} value={option.id}>{option.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={addPerson}
                disabled={!newPerson.name.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-pop-sun px-3 py-2 text-[12px] font-extrabold text-pop-ink shadow-toon-sm disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" /> Add to plan
              </button>
              <span className="text-[11px] font-semibold text-text-muted">
                Then copy the invite link so the next person can add themselves.
              </span>
            </div>
          </div>
        </section>
      ) : null}

      {/* Options */}
      {tab === 'options' ? (
        <section className="rounded-2xl border-2 border-pop-ink bg-surface p-4 shadow-toon-sm">
          <h3 className="font-display text-[17px] font-extrabold text-text-primary">What are the choices?</h3>
          <p className="mt-0.5 text-[12px] font-semibold text-text-muted">
            Cost is the full bill for the group. The per-head figure is what decides who is stretched.
          </p>

          <div className="mt-3 grid gap-2 lg:grid-cols-2">
            {room.options.map(option => (
              <div key={option.id} className="rounded-xl border border-border-subtle bg-canvas px-3 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-extrabold text-text-primary">{option.name}</p>
                    <p className="mt-0.5 text-[11.5px] font-semibold text-text-muted">
                      {whenLabel(option)}
                      {option.place ? ` · ${option.place}` : ''}
                    </p>
                    {option.tags.length ? (
                      <p className="mt-1 flex flex-wrap gap-1">
                        {option.tags.map(tag => (
                          <span
                            key={tag}
                            className="rounded-full border border-border-strong bg-surface px-1.5 py-0.5 text-[10px] font-bold text-text-secondary"
                          >
                            {tag}
                          </span>
                        ))}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeOption(option.id)}
                    aria-label={`Remove ${option.name}`}
                    className="rounded p-1 text-text-muted hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1.5 text-[12px] font-extrabold text-accent">
                  {money(option.cost, room.currency)} total · {money(perHeadFor(room, option), room.currency)} each
                </p>
              </div>
            ))}
            {room.options.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border-strong px-3 py-4 text-center text-[12px] font-semibold text-text-muted lg:col-span-2">
                No options yet. Add two or three places, times or budgets to compare.
              </p>
            ) : null}
          </div>

          <div className="mt-4 rounded-xl border-2 border-dashed border-border-strong p-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-text-secondary">Add an option</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <input
                value={newOption.name}
                onChange={event => setNewOption(prev => ({ ...prev, name: event.target.value }))}
                placeholder="Place or idea"
                aria-label="Option name"
                className={inputClass}
              />
              <input
                value={newOption.cost}
                onChange={event => setNewOption(prev => ({ ...prev, cost: event.target.value }))}
                placeholder={`Total cost (${room.currency})`}
                inputMode="decimal"
                aria-label="Total cost"
                className={inputClass}
              />
              <input
                type="datetime-local"
                value={newOption.when}
                onChange={event => setNewOption(prev => ({ ...prev, when: event.target.value }))}
                aria-label="Date and time"
                className={inputClass}
              />
              <input
                value={newOption.place}
                onChange={event => setNewOption(prev => ({ ...prev, place: event.target.value }))}
                placeholder="Address or area (for the map)"
                aria-label="Place"
                className={inputClass}
              />
              <input
                value={newOption.tags}
                onChange={event => setNewOption(prev => ({ ...prev, tags: event.target.value }))}
                placeholder="Tags: veg, rooftop, budget"
                aria-label="Option tags"
                className={`${inputClass} sm:col-span-2`}
              />
            </div>
            <button
              type="button"
              onClick={addOption}
              disabled={!newOption.name.trim()}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-pop-sun px-3 py-2 text-[12px] font-extrabold text-pop-ink shadow-toon-sm disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" /> Add option
            </button>
          </div>
        </section>
      ) : null}

      {/* Decide */}
      {tab === 'decide' ? (
        <section className="space-y-3">
          <div className="rounded-2xl border-2 border-pop-ink bg-surface p-4 shadow-toon-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-[17px] font-extrabold text-text-primary">The fair pick</h3>
              <span className="text-[11px] font-bold text-text-muted">
                votes + attendance + preferences − budget &amp; travel stretch
              </span>
            </div>
            <p className="mt-1 text-[12px] font-semibold leading-relaxed text-text-secondary">
              Every option is scored on the same facts everyone entered: attendance, votes, budget, travel time and
              preferences. The highest fit wins; nothing is randomised.
            </p>

            {deadline?.hasDeadline ? (
              <p
                className={`mt-2 inline-flex items-center gap-1 rounded-full border-2 border-pop-ink px-2.5 py-1 text-[11px] font-extrabold text-pop-ink ${
                  deadline.closed ? 'bg-red-200' : 'bg-pop-sky'
                }`}
              >
                <Clock className="h-3 w-3" />
                {deadline.closed ? 'Poll closed — lock when the group is ready' : deadline.label}
              </p>
            ) : null}

            <ul className="mt-3 space-y-2">
              {room.options
                .slice()
                .sort(
                  (a, b) =>
                    ranked.findIndex(item => item.optionId === a.id) -
                    ranked.findIndex(item => item.optionId === b.id)
                )
                .slice(0, showAll ? undefined : 3)
                .map(option => {
                const score = ranked.find(item => item.optionId === option.id);
                if (!score) return null;
                const isWinner = winner?.id === option.id;
                const isLocked = room.lockedOptionId === option.id;
                return (
                  <li
                    key={option.id}
                    className={`rounded-xl border-2 p-3 ${
                      isWinner ? 'border-pop-ink bg-pop-sun/30' : 'border-border-subtle bg-canvas'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-extrabold text-text-primary">
                          {option.name}
                          {isWinner ? (
                            <span className="ml-2 inline-flex items-center gap-1 rounded-full border border-pop-ink bg-pop-mint px-1.5 py-0.5 align-middle text-[10px] font-extrabold uppercase tracking-wide text-pop-ink">
                              <Sparkles className="h-2.5 w-2.5" /> best fit
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-[11.5px] font-semibold text-text-muted">
                          {whenLabel(option)} · {money(option.cost, room.currency)} total
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-[17px] font-extrabold text-text-primary">
                          {money(score.perHead, room.currency)}
                        </p>
                        <p className="text-[10.5px] font-bold uppercase tracking-wide text-text-muted">per head</p>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {score.reasons.map(reason => (
                        <span
                          key={reason}
                          className="rounded-full border border-border-strong bg-surface px-2 py-0.5 text-[10.5px] font-bold text-text-secondary"
                        >
                          {reason}
                        </span>
                      ))}
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-bold text-text-muted">
                        fit {score.fit}
                      </span>
                    </div>

                    {isLocked ? (
                      <p className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-extrabold text-emerald-700">
                        <Check className="h-3.5 w-3.5" /> Locked
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => lockPlan(option)}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-surface px-2.5 py-1.5 text-[11.5px] font-extrabold text-pop-ink shadow-toon-sm"
                      >
                        Lock this plan <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </li>
                );
              })}
              {room.options.length === 0 ? (
                <li className="rounded-xl border border-dashed border-border-strong px-3 py-5 text-center text-[12px] font-semibold text-text-muted">
                  Add options first, then come back to compare them.
                </li>
              ) : null}
            </ul>

            {ranked.length > 3 ? (
              <button
                type="button"
                onClick={() => setShowAll(value => !value)}
                className="mt-2 text-[11.5px] font-extrabold text-accent hover:underline"
              >
                {showAll ? 'Show the top 3 only' : `Show all ${ranked.length} options`}
              </button>
            ) : null}

            <details className="mt-3 rounded-xl border-2 border-dashed border-border-strong bg-canvas p-3">
              <summary className="cursor-pointer text-[11.5px] font-extrabold uppercase tracking-wide text-text-secondary">
                Travel minutes (optional)
              </summary>
              <p className="mt-1 text-[11px] font-semibold leading-snug text-text-muted">
                Enter how long each person takes to reach each option. The pick prefers the option where the longest
                journey is shortest — the same fairness rule, with times you actually know.
              </p>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[420px] text-left">
                  <thead>
                    <tr>
                      <th className="pb-1 text-[10px] font-extrabold uppercase tracking-wide text-text-muted">
                        Option
                      </th>
                      {room.people.map(person => (
                        <th
                          key={person.id}
                          className="pb-1 pl-2 text-[10px] font-extrabold uppercase tracking-wide text-text-muted"
                        >
                          {person.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {room.options.map(option => (
                      <tr key={option.id} className="border-t border-border-subtle">
                        <td className="py-1 pr-2 text-[11.5px] font-bold text-text-primary">{option.name}</td>
                        {room.people.map(person => (
                          <td key={person.id} className="py-1 pl-2">
                            <input
                              value={person.travel[option.id] || ''}
                              onChange={event =>
                                patchPerson(person.id, {
                                  travel: { ...person.travel, [option.id]: Number(event.target.value) || 0 }
                                })
                              }
                              inputMode="numeric"
                              placeholder="—"
                              aria-label={`Travel minutes for ${person.name} to ${option.name}`}
                              className="w-16 rounded-md border border-border-strong bg-surface px-1.5 py-1 text-[11px] font-extrabold text-text-primary"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {ranked.length ? (
                <p className="mt-2 text-[11px] font-bold text-text-secondary">
                  Best worst-case journey: {winner?.name || '—'}
                  {ranked[0]?.longestTrip > 0 ? ` · ${Math.round(ranked[0].longestTrip)} min` : ''}
                </p>
              ) : null}
            </details>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div>
                <label htmlFor="room-upi" className={labelClass}>Collect on UPI</label>
                <input
                  id="room-upi"
                  value={room.upi}
                  onChange={event => updateRoom({ upi: event.target.value })}
                  placeholder="name@bank"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="room-organiser" className={labelClass}>Organiser name</label>
                <input
                  id="room-organiser"
                  value={room.organiser}
                  onChange={event => updateRoom({ organiser: event.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CopyButton text={inviteLink} label="Copy invite link" cacheKey="invite-decide" copiedKey={copied} onCopied={markCopied} />
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `${room.title}\n${winner ? shareMessage(room, winner) : ''}\n${inviteLink}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-pop-mint px-3 py-1.5 text-[12px] font-extrabold text-pop-ink shadow-toon-sm"
              >
                <Share2 className="h-3.5 w-3.5" /> Send the plan
              </a>
              {winner ? (
                <button
                  type="button"
                  onClick={downloadCard}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-pop-sun px-3 py-1.5 text-[12px] font-extrabold text-pop-ink shadow-toon-sm"
                >
                  <ImageDown className="h-3.5 w-3.5" /> Share card
                </button>
              ) : null}
              <Link
                href="/studio"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11.5px] font-bold text-text-muted hover:text-accent"
              >
                <Receipt className="h-3.5 w-3.5" /> Run the numbers in Studio
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas px-3 py-2.5">
            <p className="flex items-start gap-2 text-[11.5px] font-semibold leading-relaxed text-text-muted">
              <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              This plan lives entirely in the URL. Deleting clears this browser&apos;s copy and the link you are
              holding, but anyone who already saved or forwarded it still has their own copy — there is no server that
              can revoke it. Share it only with the group.
            </p>
            <button
              type="button"
              onClick={() => (confirmDelete ? resetRoom() : setConfirmDelete(true))}
              className={`mt-2 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${
                confirmDelete ? 'border-red-600 bg-red-100 text-red-800' : 'border-border-strong text-text-muted hover:text-red-700'
              }`}
            >
              <Trash2 className="h-3 w-3" />
              {confirmDelete ? 'Tap again to delete this copy' : 'Delete my copy'}
            </button>
          </div>

          {lockedOption ? (
            <div className="rounded-2xl border-2 border-pop-ink bg-pop-mint/30 p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-text-secondary">Locked total</p>
              <p className="font-display text-[26px] font-extrabold text-text-primary">
                {money(totalForLocked, room.currency)}
              </p>
              <p className="text-[12px] font-bold text-text-secondary">
                {money(perHeadFor(room, lockedOption), room.currency)} × {room.people.length} people
              </p>
              <a
                href={mapUrlFor(lockedOption) || '#'}
                target="_blank"
                rel="noreferrer"
                className={`mt-2 inline-flex items-center gap-1 text-[12px] font-extrabold ${
                  mapUrlFor(lockedOption) ? 'text-accent' : 'pointer-events-none text-text-muted'
                }`}
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open in Maps
              </a>
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('people')}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-bold text-text-muted hover:text-text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> People
            </button>
            <button
              type="button"
              onClick={() => setTab('options')}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-bold text-text-muted hover:text-text-primary"
            >
              Options <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
