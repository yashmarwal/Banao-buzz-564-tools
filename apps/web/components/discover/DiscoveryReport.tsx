'use client';

import React, { useEffect, useState } from 'react';
import { callCloud } from '@/lib/cloud/rpc';
import { toCloudError, type CloudError } from '@/lib/cloud/errors';
import { MAX_RECOMMENDED, RETENTION_DAYS } from '@/lib/discovery/discovery';
import { factsFor } from '@/lib/discovery/card';
import { downloadRepoCard } from './drawRepoCard';

interface Entry {
  name: string; url: string; industry?: string; category: string; description: string; problem_solved: string; why_it_matters: string;
  key_features: string[]; stars: number; forks: number; license: string | null; last_updated: string; pricing: string;
  self_hosting: string; tech_stack: string[]; installation: string; documentation_url: string | null; use_cases: string;
  integration_potential: string; limitations: string; verdict: string; usefulness_score: number; hidden_gem: boolean;
}

interface Discovery {
  report: null | {
    id: number; run_at: string; window_from: string; window_to: string; candidates_checked: number;
    summary: { candidates_checked: number; recommended: number; window_hours: number };
    repositories: Entry[];
    hidden_gems: string[];
    opportunities: { repo_url: string; opportunity: string; buyer: string; differentiation: string }[];
    updates: { repo_url: string; name: string; stars: number; last_updated: string; what_changed: string }[];
  };
  recent_runs: { id: number; run_at: string }[];
}

const IST = (iso: string) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST';
const DAY = (iso: string) => (iso ? iso.slice(0, 10) : 'not stated');
const REPORT_DATE = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' });

/** One labelled value, small, with its label above it. */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[9.5px] font-bold uppercase tracking-wider text-text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-[11.5px] leading-snug text-text-primary">{children}</dd>
    </div>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {items.map((item) => (
        <span key={item} className="rounded bg-canvas px-1.5 py-0.5 text-[10.5px] font-semibold text-text-secondary">{item}</span>
      ))}
    </span>
  );
}

/**
 * One repository. The summary is on the card, small, so the five cards fit on one screen. The long write-ups sit in
 * "Full details" on the same card: nothing is removed, the reader opens it when they want it.
 */
function RepoCard({ entry, reportDate }: { entry: Entry; reportDate: string }) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setSaveError(null);
    try {
      await downloadRepoCard(entry, reportDate);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "The card could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <article aria-label={entry.name} className="flex flex-col gap-2 rounded-xl border border-border-strong bg-surface p-3 shadow-sm">
      <header className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="break-words text-[9.5px] font-bold uppercase tracking-wider text-text-muted">
            {[entry.industry, entry.category].filter(Boolean).join(" · ")}
          </p>
          <h3 className="break-all text-[14px] font-extrabold leading-tight text-text-primary">
            <a href={entry.url} target="_blank" rel="noopener noreferrer" className="underline decoration-2 underline-offset-2">{entry.name}</a>
          </h3>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="rounded border border-pop-ink bg-pop-sun px-1.5 py-0.5 text-[10.5px] font-extrabold text-pop-ink dark:border-black">{entry.usefulness_score}/10</span>
          {entry.hidden_gem && <span className="rounded border border-pop-ink bg-[#E9FBF3] px-1.5 py-0.5 text-[9.5px] font-extrabold text-pop-ink dark:border-black">Hidden gem</span>}
        </div>
      </header>

      <p className="text-[12px] leading-relaxed text-text-primary">{entry.description}</p>

      <dl className="grid grid-cols-3 gap-x-2 gap-y-1.5 rounded-lg bg-canvas p-2">
        {factsFor(entry).map((f) => <Field key={f.label} label={f.label}>{f.value}</Field>)}
        <Field label="Documentation">
          {entry.documentation_url
            ? <a href={entry.documentation_url} target="_blank" rel="noopener noreferrer" className="underline">Open</a>
            : "not stated"}
        </Field>
      </dl>

      {entry.key_features.length > 0 && (
        <div className="space-y-1">
          <p className="text-[9.5px] font-bold uppercase tracking-wider text-text-muted">Key features</p>
          <Chips items={entry.key_features} />
        </div>
      )}

      <p className="rounded border border-border-strong bg-canvas px-2 py-1 text-[11px] font-bold text-text-primary">Verdict: {entry.verdict}</p>

      <details className="group">
        <summary className="cursor-pointer text-[11px] font-extrabold text-text-primary underline decoration-2 underline-offset-2">Full details</summary>
        <dl className="mt-2 grid gap-2">
          <Field label="Problem solved">{entry.problem_solved}</Field>
          <Field label="Why it matters">{entry.why_it_matters}</Field>
          <Field label="Use cases">{entry.use_cases}</Field>
          <Field label="Integration potential">{entry.integration_potential}</Field>
          <Field label="Limitations">{entry.limitations}</Field>
          <Field label="Installation">{entry.installation}</Field>
          <Field label="Tech stack">{entry.tech_stack.length ? <Chips items={entry.tech_stack} /> : "not stated"}</Field>
        </dl>
      </details>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          aria-label={`Download as JPG: ${entry.name}`}
          className="rounded-full border border-pop-ink bg-pop-sun px-2.5 py-1 text-[11px] font-extrabold text-pop-ink disabled:opacity-60 dark:border-black"
        >
          {saving ? "Saving…" : "Download as JPG"}
        </button>
        {saveError && <p role="alert" className="text-[11px] font-semibold text-pop-coral">{saveError}</p>}
      </div>
    </article>
  );
}

/** The latest open-source report, written once a day from GitHub's own facts. Public: no sign-in needed. */
export function DiscoveryReport() {
  const [data, setData] = useState<Discovery | null>(null);
  const [error, setError] = useState<CloudError | null>(null);

  useEffect(() => {
    callCloud<Discovery>('get_discovery').then(setData).catch((err) => setError(toCloudError(err)));
  }, []);

  if (error) return <p role="alert" className="font-semibold text-pop-coral">{error.message}</p>;
  if (!data) return <div className="skeleton h-64 rounded-2xl" aria-busy="true" aria-label="Loading the report" />;
  const r = data.report;
  if (!r) {
    return (
      <p className="rounded-2xl border-2 border-border-strong bg-surface p-5 text-[14px] font-semibold text-text-secondary">
        No report yet. The first one appears at the next daily run, at 05:00 IST.
      </p>
    );
  }

  // At most five a day, even if an older report saved more.
  const shown = r.repositories.slice(0, MAX_RECOMMENDED);
  const gems = shown.filter((e) => e.hidden_gem || r.hidden_gems.includes(e.url));
  const byUrl = new Map(shown.map((e) => [e.url, e]));
  const reportDate = REPORT_DATE(r.run_at);

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <p className="text-[12px] font-bold uppercase tracking-wide text-text-muted">Open-Source Intelligence Report</p>
        <h1 className="font-display text-[26px] font-extrabold leading-tight text-text-primary">Useful open-source projects, found for you</h1>
        <p className="text-[13px] font-semibold text-text-secondary">
          {IST(r.run_at)} · looked at the last {r.summary.window_hours} hours · {r.candidates_checked} projects checked · {shown.length} recommended
        </p>
      </header>

      {shown.length === 0 && r.updates.length === 0 && (
        <p className="text-[14px] font-semibold text-text-secondary">Nothing worth reporting in this window.</p>
      )}

      <section aria-label="Recommendations" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((e) => <RepoCard key={e.url} entry={e} reportDate={reportDate} />)}
      </section>

      {gems.length > 0 && (
        <section aria-label="Hidden gems worth exploring" className="space-y-3">
          <h2 className="font-display text-[20px] font-extrabold text-text-primary">Hidden gems worth exploring</h2>
          <ul className="space-y-2 text-[14px] font-semibold text-text-primary">
            {gems.map((e) => <li key={e.url}><a href={e.url} target="_blank" rel="noopener noreferrer" className="underline">{e.name}</a> · {e.stars.toLocaleString('en-IN')} stars · {e.description}</li>)}
          </ul>
        </section>
      )}

      {r.opportunities.length > 0 && (
        <section aria-label="Product opportunities" className="space-y-3">
          <h2 className="font-display text-[20px] font-extrabold text-text-primary">Product opportunities</h2>
          <ul className="space-y-3">
            {r.opportunities.map((o) => (
              <li key={o.repo_url} className="rounded-xl border-2 border-border-strong bg-surface p-3.5 text-[13.5px] font-semibold leading-relaxed text-text-primary">
                <p className="font-extrabold">{byUrl.get(o.repo_url)?.name ?? o.repo_url}</p>
                <p>What could be built: {o.opportunity}</p>
                <p>Who would pay: {o.buyer}</p>
                <p>What makes it valuable: {o.differentiation}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.updates.length > 0 && (
        <section aria-label="Important repository updates" className="space-y-3">
          <h2 className="font-display text-[20px] font-extrabold text-text-primary">Important repository updates</h2>
          <ul className="space-y-2 text-[14px] font-semibold text-text-primary">
            {r.updates.map((u) => <li key={u.repo_url}><a href={u.repo_url} target="_blank" rel="noopener noreferrer" className="underline">{u.name}</a> · last updated {DAY(u.last_updated)} · {u.what_changed}</li>)}
          </ul>
        </section>
      )}

      {data.recent_runs.length > 1 && (
        <p className="text-[12.5px] font-semibold text-text-muted">{data.recent_runs.length} reports in the last {RETENTION_DAYS} days. Older reports are deleted automatically.</p>
      )}
    </div>
  );
}
