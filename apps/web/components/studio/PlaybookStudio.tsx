'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Layers,
  Loader2,
  Plus,
  Receipt,
  Search,
  Sparkles,
  Tag,
  Users,
  Wallet,
  Wand2,
  X
} from 'lucide-react';
import { READY_TOOLS, searchToolsSmart } from '@banao/tool-registry';
import { getToolDefinition } from '@banao/tool-engines';
import {
  PLAYBOOKS,
  defaultBrief,
  matchPlaybook,
  type Brief,
  type Playbook
} from '@/lib/studio/playbooks';
import { CURRENCY_CHOICES } from '@/lib/studio/money';
import {
  buildPack,
  downloadResult,
  downloadText,
  fieldsForSlugs,
  packFileName,
  runChain,
  toolNeedsFiles,
  type ChainStep,
  type StepOutcome
} from '@/lib/studio/runner';
import { FieldGrid } from './FieldGrid';

type Mode = 'packs' | 'stack';

const PLAYBOOK_ICONS: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  'get-paid': Receipt,
  'price-it': Tag,
  'night-out': Users,
  'offer-check': Wallet
};

const ACCENT_BG: Record<Playbook['accent'], string> = {
  sun: 'bg-pop-sun',
  mint: 'bg-pop-mint',
  sky: 'bg-pop-sky',
  lilac: 'bg-pop-lilac',
  coral: 'bg-pop-coral'
};

function StepCard({
  outcome,
  index,
  onCopy
}: {
  outcome: StepOutcome;
  index: number;
  onCopy: (key: string, text: string) => void;
}) {
  return (
    <article
      className={`rounded-2xl border-2 border-pop-ink bg-surface p-4 shadow-toon-sm ${
        outcome.ok ? '' : 'border-red-600'
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-pop-ink font-display text-[13px] font-extrabold ${
            outcome.ok ? 'bg-pop-mint text-pop-ink' : 'bg-red-200 text-red-900'
          }`}
        >
          {outcome.ok ? index + 1 : '!'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="eyebrow text-accent">{outcome.role}</span>
            <span className="text-[11px] font-bold text-text-muted">{outcome.durationMs} ms</span>
          </div>
          <h4 className="mt-0.5 font-display text-[16px] font-extrabold leading-tight text-text-primary">
            {outcome.title}
          </h4>
          <p className="mt-1 text-[12px] font-semibold leading-snug text-text-muted">{outcome.adds}</p>
        </div>
      </div>

      {outcome.ok ? (
        <div className="mt-3 space-y-3">
          {outcome.headline ? (
            <p className="font-display text-[17px] font-extrabold leading-snug text-text-primary">
              {outcome.headline}
            </p>
          ) : null}
          {outcome.subheadline ? (
            <p className="text-[12.5px] font-semibold leading-relaxed text-text-secondary">
              {outcome.subheadline}
            </p>
          ) : null}

          {outcome.details?.length ? (
            <dl className="divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle bg-canvas">
              {outcome.details.slice(0, 6).map((detail, i) => (
                <div key={`${detail.label}-${i}`} className="flex items-baseline justify-between gap-3 px-3 py-2">
                  <dt className="text-[11.5px] font-bold text-text-muted">{detail.label}</dt>
                  <dd className="text-right text-[12.5px] font-extrabold text-text-primary">{String(detail.value)}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {outcome.download ? (
              <button
                type="button"
                onClick={() => outcome.download && downloadResult(outcome.download)}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-pop-sun px-2.5 py-1.5 text-[11.5px] font-extrabold text-pop-ink shadow-toon-sm transition-transform hover:-translate-y-0.5"
              >
                <Download className="h-3.5 w-3.5" /> {outcome.download.filename}
              </button>
            ) : null}
            {outcome.copyText ? (
              <button
                type="button"
                onClick={() => onCopy(`step-${outcome.slug}`, outcome.copyText as string)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-[11.5px] font-bold text-text-secondary hover:text-text-primary"
              >
                <Copy className="h-3.5 w-3.5" /> Copy text
              </button>
            ) : null}
            <Link
              href={outcome.href}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11.5px] font-bold text-text-muted hover:text-accent"
            >
              Open tool <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-3 rounded-xl border-2 border-red-200 bg-red-50 px-3 py-2.5">
          <p className="text-[12.5px] font-extrabold text-red-800">{outcome.error?.title}</p>
          <p className="mt-0.5 text-[12px] font-semibold text-red-700">{outcome.error?.message}</p>
          <p className="mt-1 text-[11.5px] font-semibold text-red-600">{outcome.error?.suggestion}</p>
        </div>
      )}
    </article>
  );
}

export function PlaybookStudio() {
  const [mode, setMode] = useState<Mode>('packs');
  const [goal, setGoal] = useState('');
  const [goalMiss, setGoalMiss] = useState(false);

  const [playbookId, setPlaybookId] = useState(PLAYBOOKS[0].id);
  const playbook = PLAYBOOKS.find(p => p.id === playbookId) || PLAYBOOKS[0];
  const [brief, setBrief] = useState<Brief>(() => defaultBrief(PLAYBOOKS[0], 'INR'));

  const [outcomes, setOutcomes] = useState<StepOutcome[]>([]);
  const [derived, setDerived] = useState<Array<{ label: string; value: string }>>([]);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const [stackSlugs, setStackSlugs] = useState<string[]>([]);
  const [stackQuery, setStackQuery] = useState('');
  const [stackBrief, setStackBrief] = useState<Brief>({ currency: 'INR' });

  const stackFields = useMemo(() => fieldsForSlugs(stackSlugs), [stackSlugs]);

  useEffect(() => {
    setBrief(previous => defaultBrief(playbook, String(previous.currency || 'INR')));
    setOutcomes([]);
    setDerived([]);
  }, [playbook]);

  useEffect(() => {
    setStackBrief(prev => {
      const next: Brief = { ...prev };
      for (const field of stackFields) {
        if (next[field.id] === undefined) {
          next[field.id] =
            field.defaultValue ?? (field.type === 'number' ? 0 : '');
        }
      }
      return next;
    });
  }, [stackFields]);

  const stackResults = useMemo(() => {
    const query = stackQuery.trim();
    if (!query) return [];
    return searchToolsSmart(query, undefined, 8).map(result => result.tool);
  }, [stackQuery]);

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(current => (current === key ? null : current)), 1600);
    } catch {
      setCopied(null);
    }
  };

  const handleGoal = () => {
    const match = matchPlaybook(goal);
    if (match) {
      setMode('packs');
      setPlaybookId(match.id);
      setGoalMiss(false);
    } else {
      setGoalMiss(true);
    }
  };

  const runSelected = async () => {
    if (running) return;
    setRunning(true);
    setOutcomes([]);
    setDerived([]);
    try {
      const steps: ChainStep[] = playbook.steps;
      const results = await runChain(steps, brief, (step, index) => {
        setOutcomes(prev => {
          const next = [...prev];
          next[index] = step;
          return next;
        });
      });
      const outputs: Record<string, any> = {};
      for (const result of results) {
        if (result.ok && result.raw !== undefined) outputs[result.slug] = result.raw;
      }
      setDerived(playbook.derive?.(brief, outputs) || []);
    } finally {
      setRunning(false);
    }
  };

  const runStack = async () => {
    if (running || stackSlugs.length === 0) return;
    setRunning(true);
    setOutcomes([]);
    setDerived([]);
    try {
      const steps: ChainStep[] = stackSlugs.map(slug => ({
        slug,
        role: getToolDefinition(slug)?.title || slug,
        adds: 'Runs on the shared brief, using every field it recognises.',
        inputs: (values: Brief) => values
      }));
      await runChain(steps, stackBrief, (step, index) => {
        setOutcomes(prev => {
          const next = [...prev];
          next[index] = step;
          return next;
        });
      });
    } finally {
      setRunning(false);
    }
  };

  const activeBrief = mode === 'packs' ? brief : stackBrief;
  const packTitle = mode === 'packs' ? playbook.title : `Custom stack (${stackSlugs.length} tools)`;
  const currentSteps: Array<{ slug: string; role: string }> =
    mode === 'packs'
      ? playbook.steps.map(step => ({ slug: step.slug, role: step.role }))
      : stackSlugs.map(slug => ({ slug, role: getToolDefinition(slug)?.title || slug }));

  const pack = outcomes.length
    ? buildPack(packTitle, activeBrief, outcomes, derived)
    : '';

  const addStackTool = (slug: string) => {
    setStackSlugs(prev => (prev.includes(slug) || prev.length >= 5 ? prev : [...prev, slug]));
    setStackQuery('');
  };

  return (
    <div className="space-y-8">
      {/* Goal matcher */}
      <section className="rounded-3xl border-2 border-pop-ink bg-pop-sun p-4 shadow-toon sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="studio-goal"
              className="eyebrow mb-1 block text-pop-ink"
            >
              What are you trying to get done?
            </label>
            <input
              id="studio-goal"
              value={goal}
              onChange={event => {
                setGoal(event.target.value);
                setGoalMiss(false);
              }}
              onKeyDown={event => {
                if (event.key === 'Enter') handleGoal();
              }}
              placeholder="e.g. invoice a client with GST, split last night's bill, check an offer"
              className="w-full rounded-xl border-2 border-pop-ink bg-surface px-3.5 py-3 text-[14px] font-semibold text-text-primary shadow-toon-sm outline-none placeholder:font-normal placeholder:text-text-muted"
            />
          </div>
          <button
            type="button"
            onClick={handleGoal}
            className="inline-flex h-[46px] items-center justify-center gap-2 rounded-xl border-2 border-pop-ink bg-accent px-4 font-display text-[14px] font-extrabold text-white shadow-toon-sm transition-transform hover:-translate-y-0.5"
          >
            <Wand2 className="h-4 w-4" />
            Find my playbook
          </button>
        </div>
        {goalMiss ? (
          <p className="mt-2 text-[12.5px] font-bold text-pop-ink">
            No playbook matches that wording yet — pick one below, or build your own stack of any five tools.
          </p>
        ) : null}
      </section>

      {/* Mode switch */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-xl border-2 border-pop-ink bg-surface p-1 shadow-toon-sm">
          <button
            type="button"
            onClick={() => setMode('packs')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-extrabold transition-colors ${
              mode === 'packs' ? 'bg-accent text-white' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Layers className="h-3.5 w-3.5" /> Playbooks
          </button>
          <button
            type="button"
            onClick={() => setMode('stack')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-extrabold transition-colors ${
              mode === 'stack' ? 'bg-accent text-white' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> Build your own stack
          </button>
        </div>
        <span className="text-[11.5px] font-bold text-text-muted">
          {mode === 'packs'
            ? `${playbook.steps.length} engines chained per run`
            : 'Up to 5 tools, shared inputs'}
        </span>
      </div>

      {mode === 'packs' ? (
        <section className="grid gap-3 sm:grid-cols-2">
          {PLAYBOOKS.map(item => {
            const Icon = PLAYBOOK_ICONS[item.id] || Sparkles;
            const selected = item.id === playbookId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPlaybookId(item.id)}
                className={`group relative overflow-hidden rounded-2xl border-2 border-pop-ink p-4 text-left shadow-toon-sm transition-transform hover:-translate-y-0.5 ${
                  selected ? 'bg-surface ring-4 ring-accent/30' : 'bg-surface'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-pop-ink text-pop-ink ${ACCENT_BG[item.accent]}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2.4} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-[15.5px] font-extrabold leading-tight text-text-primary">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11.5px] font-extrabold uppercase tracking-[0.06em] text-accent">
                      {item.tagline}
                    </p>
                    <p className="mt-1.5 text-[12px] font-semibold leading-snug text-text-secondary">
                      {item.outcome}
                    </p>
                  </div>
                  {selected ? (
                    <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-full border-2 border-pop-ink bg-pop-mint">
                      <Check className="h-3.5 w-3.5 text-pop-ink" strokeWidth={3} />
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
        </section>
      ) : (
        <section className="rounded-3xl border-2 border-pop-ink bg-surface p-4 shadow-toon sm:p-6">
          <h3 className="font-display text-[18px] font-extrabold text-text-primary">
            Stack any tools into one run
          </h3>
          <p className="mt-1 text-[12.5px] font-semibold text-text-secondary">
            Shared field names feed every step that asks for them — one <code className="rounded bg-canvas px-1">amount</code>{' '}
            can drive three calculators at once.
          </p>

          <div className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                value={stackQuery}
                onChange={event => setStackQuery(event.target.value)}
                placeholder={`Search ${READY_TOOLS.length} tools to add`}
                className="w-full rounded-xl border-2 border-pop-ink bg-canvas py-2.5 pl-9 pr-3 text-[13px] font-semibold text-text-primary outline-none placeholder:font-normal placeholder:text-text-muted"
              />
            </div>
          </div>

          {stackResults.length ? (
            <ul className="mt-2 max-h-64 overflow-auto rounded-xl border border-border-subtle">
              {stackResults.map(tool => {
                const needsFile = toolNeedsFiles(tool.slug);
                const already = stackSlugs.includes(tool.slug);
                return (
                  <li key={tool.slug} className="border-b border-border-subtle last:border-b-0">
                    <button
                      type="button"
                      disabled={needsFile || already || stackSlugs.length >= 5}
                      onClick={() => addStackTool(tool.slug)}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0 text-accent" />
                      <span className="min-w-0 flex-1 truncate text-[12.5px] font-bold text-text-primary">
                        {tool.title}
                      </span>
                      <span className="shrink-0 text-[10.5px] font-bold uppercase tracking-wide text-text-muted">
                        {needsFile ? 'needs a file' : already ? 'added' : tool.category}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : stackQuery.trim() ? (
            <p className="mt-2 text-[12px] font-semibold text-text-muted">No tools match that search.</p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            {stackSlugs.length === 0 ? (
              <p className="text-[12px] font-semibold text-text-muted">No tools selected yet.</p>
            ) : (
              stackSlugs.map((slug, index) => {
                const def = getToolDefinition(slug);
                return (
                  <span
                    key={slug}
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-pop-ink bg-pop-sun px-2.5 py-1 text-[11.5px] font-extrabold text-pop-ink"
                  >
                    <span className="tabular-nums">{index + 1}</span>
                    {def?.title || slug}
                    <button
                      type="button"
                      onClick={() => setStackSlugs(prev => prev.filter(item => item !== slug))}
                      aria-label={`Remove ${def?.title || slug}`}
                      className="rounded-full p-0.5 hover:bg-black/10"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* Brief */}
      <section className="rounded-3xl border-2 border-pop-ink bg-surface p-4 shadow-toon sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-[18px] font-extrabold text-text-primary">
              {mode === 'packs' ? 'One brief feeds every step' : 'Shared brief'}
            </h3>
            <p className="mt-0.5 text-[12px] font-semibold text-text-muted">
              {mode === 'packs'
                ? playbook.steps.map(step => step.role).join(' → ')
                : `${stackFields.length} fields merged from ${stackSlugs.length} tools`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="studio-currency" className="text-[11px] font-extrabold uppercase tracking-wide text-text-muted">
              Currency
            </label>
            <select
              id="studio-currency"
              value={String(activeBrief.currency || 'INR')}
              onChange={event =>
                mode === 'packs'
                  ? setBrief(prev => ({ ...prev, currency: event.target.value }))
                  : setStackBrief(prev => ({ ...prev, currency: event.target.value }))
              }
              className="rounded-lg border-2 border-pop-ink bg-canvas px-2 py-1.5 text-[12px] font-extrabold text-text-primary"
            >
              {CURRENCY_CHOICES.map(option => (
                <option key={String(option.value)} value={String(option.value)}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <FieldGrid
          fields={mode === 'packs' ? playbook.fields : stackFields}
          values={activeBrief}
          onChange={(id, value) =>
            mode === 'packs'
              ? setBrief(prev => ({ ...prev, [id]: value }))
              : setStackBrief(prev => ({ ...prev, [id]: value }))
          }
        />

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={mode === 'packs' ? runSelected : runStack}
            disabled={running || (mode === 'stack' && stackSlugs.length === 0)}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-pop-ink bg-accent px-4 py-2.5 font-display text-[14px] font-extrabold text-white shadow-toon transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {running ? 'Running the chain…' : `Run ${currentSteps.length} tool${currentSteps.length === 1 ? '' : 's'}`}
          </button>
          <span className="text-[11.5px] font-semibold text-text-muted">
            Runs locally. Nothing is uploaded.
          </span>
        </div>
      </section>

      {/* Results */}
      {outcomes.length ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow text-accent">Buzz pack</p>
              <h3 className="font-display text-[22px] font-extrabold leading-tight text-text-primary">
                {packTitle}
              </h3>
              <p className="mt-1 text-[12px] font-semibold text-text-muted">
                {outcomes.filter(item => item.ok).length} of {currentSteps.length} steps produced a result ·{' '}
                {outcomes.reduce((sum, item) => sum + item.durationMs, 0)} ms total
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copy('pack', pack)}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-pop-mint px-3 py-1.5 text-[12px] font-extrabold text-pop-ink shadow-toon-sm"
              >
                {copied === 'pack' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === 'pack' ? 'Copied' : 'Copy pack'}
              </button>
              <button
                type="button"
                onClick={() => downloadText(packFileName(packTitle), pack)}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-pop-sun px-3 py-1.5 text-[12px] font-extrabold text-pop-ink shadow-toon-sm"
              >
                <Download className="h-3.5 w-3.5" /> Download pack
              </button>
            </div>
          </div>

          {derived.length ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {derived.map(line => (
                <div
                  key={line.label}
                  className="rounded-xl border-2 border-pop-ink bg-surface px-3 py-2.5 shadow-toon-sm"
                >
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.07em] text-text-muted">
                    {line.label}
                  </p>
                  <p className="mt-0.5 font-display text-[16px] font-extrabold leading-tight text-text-primary">
                    {line.value}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          <div className="grid gap-3 lg:grid-cols-2">
            {outcomes.map((outcome, index) => (
              <StepCard key={`${outcome.slug}-${index}`} outcome={outcome} index={index} onCopy={copy} />
            ))}
          </div>

          <details className="rounded-2xl border-2 border-pop-ink bg-canvas p-4 shadow-toon-sm">
            <summary className="cursor-pointer text-[12.5px] font-extrabold text-text-primary">
              Preview the written pack
            </summary>
            <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap font-mono text-[11.5px] leading-relaxed text-text-secondary">
              {pack}
            </pre>
          </details>
        </section>
      ) : null}

      <div className="rounded-2xl border-2 border-dashed border-border-strong bg-surface/60 p-4">
        <p className="text-[12px] font-semibold leading-relaxed text-text-secondary">
          <strong className="font-extrabold text-text-primary">No invented numbers.</strong> Each step above is the
          certified engine behind its own tool page, called with the brief you typed. If an engine rejects an input,
          the step shows the error instead of a placeholder result.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-pop-ink bg-pop-lilac px-4 py-3 text-pop-ink shadow-toon-sm">
        <Users className="h-5 w-5" strokeWidth={2.5} />
        <p className="flex-1 text-[12.5px] font-bold leading-snug">
          Planning something with other people? Open a group room — everyone adds a budget and a vote, and the fair
          pick, split and calendar invite come out the other side.
        </p>
        <Link
          href="/together"
          className="inline-flex items-center gap-1 rounded-lg border-2 border-pop-ink bg-surface px-3 py-1.5 text-[12px] font-extrabold text-pop-ink"
        >
          Group room <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
