'use client';

import { ColorField } from '@/components/ui/ColorField';
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Layers, Play, Plus, Save, Trash2 } from 'lucide-react';
import { getToolDefinition, runToolEngine, type FieldSpec } from '@banao/tool-engines';
import { useAuth } from '@/context/AuthContext';
import { chains, type SavedChain } from '@/lib/cloud/chains';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { ResultViewRenderer } from '@/components/surfaces/ResultViewRenderer';
import { checkChainName, checkChainSteps, runChain, type ChainStep, type StepResult } from '@/lib/studio/chain';
import { studioToolList } from '@/lib/studio/registry';

const EMPTY_NAME = '';
const FIELD = 'w-full rounded-lg border-2 border-border-strong bg-canvas px-2.5 py-2 text-[13px] font-semibold text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent';

const newStepId = () => `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** The starting value of each field a tool declares (what a step uses until the person changes it). */
function defaultsFor(slug: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of getToolDefinition(slug)?.inputs ?? []) {
    if (field.type !== 'file' && field.defaultValue !== undefined) out[field.id] = field.defaultValue;
  }
  return out;
}

function fieldsOf(slug: string): FieldSpec[] {
  return (getToolDefinition(slug)?.inputs ?? []).filter((f) => f.type !== 'file' && f.type !== 'region');
}

function hasFileInput(slug: string): boolean {
  return (getToolDefinition(slug)?.inputs ?? []).some((f) => f.type === 'file');
}

/** One setting, drawn the way the tool draws it. */
function SettingField({ field, value, onChange }: { field: FieldSpec; value: unknown; onChange: (v: unknown) => void }) {
  const id = `chain-setting-${field.id}`;
  const label = <label htmlFor={id} className="mb-1 block text-[12px] font-bold text-text-secondary">{field.label}{field.unit ? ` (${field.unit})` : ''}</label>;
  if (field.type === 'toggle' || field.type === 'checkbox' || field.type === 'boolean') {
    return (
      <label className="flex items-center gap-2 text-[13px] font-semibold text-text-primary">
        <input id={id} type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        {field.label}
      </label>
    );
  }
  if (field.type === 'select') {
    return (
      <div>
        {label}
        <select id={id} className={FIELD} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
          {(field.options ?? []).map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
        </select>
      </div>
    );
  }
  if (field.type === 'textarea') {
    return (
      <div>
        {label}
        <textarea id={id} rows={3} className={FIELD} value={String(value ?? '')} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }
  if (field.type === 'number' || field.type === 'slider') {
    return (
      <div>
        {label}
        <input id={id} type="number" className={FIELD} value={value === undefined || value === null ? '' : String(value)} min={field.min} max={field.max} step={field.step}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />
      </div>
    );
  }
  if (field.type === 'color') {
    return (
      <div>
        {label}
        <ColorField id={id} value={String(value ?? '')} onChange={onChange} label={field.label} />
      </div>
    );
  }
  return (
    <div>
      {label}
      <input id={id} type={field.type === 'date' ? 'date' : field.type === 'time' ? 'time' : field.type === 'datetime' ? 'datetime-local' : 'text'} className={FIELD} value={String(value ?? '')} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

/**
 * Chains: your own list of tools, run in order from top to bottom. Saved to your account. The ready-made playbooks
 * stay below as examples to copy from.
 */
export function ChainBuilder() {
  const { canRun, requireAuth } = useAuth();
  const tools = useMemo(() => studioToolList(), []);
  const [saved, setSaved] = useState<SavedChain[] | null>(null);
  const [loadError, setLoadError] = useState<CloudError | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState(EMPTY_NAME);
  const [steps, setSteps] = useState<ChainStep[]>([]);
  const [pick, setPick] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [results, setResults] = useState<StepResult[] | null>(null);
  const [finalView, setFinalView] = useState<{ view: any; title: string } | null>(null);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);

  const reload = async () => {
    try {
      setSaved(await chains.list());
      setLoadError(null);
    } catch (err) {
      setLoadError(toCloudError(err));
    }
  };

  useEffect(() => {
    if (canRun) void reload();
  }, [canRun]);

  if (!canRun) {
    return (
      <section aria-label="Your chains" className="space-y-2 rounded-2xl border-2 border-border-strong bg-surface p-4">
        <p className="font-display text-[15px] font-extrabold text-text-primary">Your chains</p>
        <p className="text-[13px] font-semibold text-text-muted">Sign in to build a chain. It is saved to your account, so you keep it on every device.</p>
        <button type="button" onClick={() => requireAuth()} className="inline-flex min-h-11 items-center rounded-xl border-2 border-pop-ink bg-accent px-4 font-display text-[13px] font-extrabold text-white shadow-toon-sm dark:border-black">Sign in</button>
      </section>
    );
  }

  const open = (chain: SavedChain) => {
    setEditingId(chain.id);
    setName(chain.name);
    setSteps(chain.steps);
    setResults(null);
    setFinalView(null);
    setMessage(null);
  };
  const startNew = () => {
    setEditingId(null);
    setName('');
    setSteps([]);
    setResults(null);
    setFinalView(null);
    setMessage(null);
  };

  const move = (index: number, by: number) => {
    setSteps((list) => {
      const next = list.slice();
      const target = index + by;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };
  const setSetting = (index: number, key: string, value: unknown) => {
    setSteps((list) => list.map((s, i) => (i === index ? { ...s, settings: { ...s.settings, [key]: value } } : s)));
  };
  const addStep = () => {
    if (!pick) return;
    setSteps((list) => [...list, { id: newStepId(), slug: pick, settings: {} }]);
    setPick('');
  };

  const run = async () => {
    const problem = checkChainSteps(steps);
    if (problem) {
      setMessage(problem);
      return;
    }
    setRunning(true);
    setMessage(null);
    setFinalView(null);
    try {
      const out = await runChain(steps, {
        toolFor: (slug) => tools.find((t) => t.slug === slug) ?? null,
        defaultsFor,
        run: async (slug, inputs) => {
          const res = await runToolEngine(slug, inputs, { files: inputs.__uploadedFiles });
          return res.success ? { success: true, output: res.resultView } : { success: false, message: res.error.message };
        },
        newId: () => `r-${Math.random().toString(36).slice(2, 9)}`,
        now: () => Date.now()
      });
      setResults(out);
      const last = [...out].reverse().find((r) => r.ok);
      if (last && last.ok && out.every((r) => r.ok)) setFinalView({ view: last.output, title: last.title });
    } finally {
      setRunning(false);
    }
  };

  const save = async () => {
    const problem = checkChainName(name) ?? checkChainSteps(steps);
    if (problem) {
      setMessage(problem);
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const { id } = await chains.save(editingId, name.trim(), steps);
      setEditingId(id);
      setMessage('Saved to your account.');
      await reload();
    } catch (err) {
      setMessage(toCloudError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await chains.remove(id);
      if (editingId === id) startNew();
      await reload();
    } catch (err) {
      setMessage(toCloudError(err).message);
    }
  };

  return (
    <section aria-label="Your chains" className="space-y-5 rounded-2xl border-2 border-pop-ink bg-surface p-4 shadow-toon-sm dark:border-black sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Layers className="h-5 w-5 text-accent" aria-hidden="true" />
        <h2 className="mr-auto font-display text-[18px] font-extrabold text-text-primary">Your chains</h2>
        <button type="button" onClick={startNew} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border-2 border-pop-ink bg-canvas px-3 text-[13px] font-bold text-text-primary dark:border-black"><Plus className="h-4 w-4" aria-hidden="true" /> New chain</button>
      </div>

      {saved && saved.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Saved chains">
          {saved.map((c) => (
            <li key={c.id} className={`flex items-center gap-1 rounded-xl border-2 px-2 py-1 ${editingId === c.id ? 'border-pop-ink bg-[#FFF3C4]' : 'border-border-strong bg-canvas'}`}>
              <button type="button" onClick={() => open(c)} className="min-h-9 px-1 text-[13px] font-bold text-text-primary">{c.name}<span className="ml-1 text-[11px] font-semibold text-text-muted">{c.steps.length} {c.steps.length === 1 ? 'step' : 'steps'}</span></button>
              <button type="button" aria-label={`Delete ${c.name}`} onClick={() => void remove(c.id)} className="min-h-9 min-w-9 text-text-muted"><Trash2 className="mx-auto h-4 w-4" aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
      {loadError && <p role="alert" className="text-[13px] font-bold text-pop-coral">{loadError.message}</p>}

      <div className="space-y-3">
        <div>
          <label htmlFor="chain-name" className="mb-1 block text-[12px] font-bold text-text-secondary">Name this chain</label>
          <input id="chain-name" className={FIELD} value={name} maxLength={80} placeholder="For example: Invoice pack" onChange={(e) => setName(e.target.value)} />
        </div>

        <ol className="space-y-3" aria-label="Steps, in order">
          {steps.length === 0 && <li className="text-[13px] font-semibold text-text-muted">No steps yet. Add the first tool below.</li>}
          {steps.map((step, index) => {
            const tool = tools.find((t) => t.slug === step.slug);
            const fields = fieldsOf(step.slug);
            const fileInput = hasFileInput(step.slug);
            const stepResult = results?.[index];
            return (
              <li key={step.id} className="rounded-xl border-2 border-border-strong bg-canvas p-3 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-pop-ink bg-pop-sun text-[13px] font-extrabold text-pop-ink dark:border-black">{index + 1}</span>
                  <span className="mr-auto min-w-0 truncate text-[14px] font-extrabold text-text-primary">{tool?.title ?? step.slug}</span>
                  <button type="button" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)} className="min-h-9 min-w-9 disabled:opacity-40"><ArrowUp className="mx-auto h-4 w-4" aria-hidden="true" /></button>
                  <button type="button" aria-label={`Move step ${index + 1} down`} disabled={index === steps.length - 1} onClick={() => move(index, 1)} className="min-h-9 min-w-9 disabled:opacity-40"><ArrowDown className="mx-auto h-4 w-4" aria-hidden="true" /></button>
                  <button type="button" aria-label={`Remove step ${index + 1}`} onClick={() => setSteps((list) => list.filter((_, i) => i !== index))} className="min-h-9 min-w-9 text-pop-coral"><Trash2 className="mx-auto h-4 w-4" aria-hidden="true" /></button>
                </div>
                {index > 0 && fileInput && <p className="text-[12px] font-semibold text-text-muted">Takes the result of the step before, when that result is a file.</p>}
                {index > 0 && !fileInput && <p className="text-[12px] font-semibold text-text-muted">Takes the result of the step before, when it is text.</p>}
                {fields.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {fields.map((field) => (
                      <SettingField key={field.id} field={field} value={step.settings[field.id] ?? (getToolDefinition(step.slug)?.inputs ?? []).find((f) => f.id === field.id)?.defaultValue} onChange={(v) => setSetting(index, field.id, v)} />
                    ))}
                  </div>
                )}
                {stepResult && (
                  <p role="status" className={`rounded-lg px-2.5 py-2 text-[12.5px] font-bold ${stepResult.ok ? 'bg-[#E9FBF3] text-text-primary' : 'bg-[#FFE9E3] text-text-primary'}`}>
                    {stepResult.ok ? `Done${stepResult.output?.headline ? `: ${stepResult.output.headline}` : '.'}` : stepResult.message}
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor="chain-add" className="mb-1 block text-[12px] font-bold text-text-secondary">Add a step</label>
            <select id="chain-add" className={FIELD} value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">Choose a tool…</option>
              {tools.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}
            </select>
          </div>
          <button type="button" disabled={!pick} onClick={addStep} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-pop-ink bg-canvas px-3 text-[13px] font-bold text-text-primary disabled:opacity-50 dark:border-black"><Plus className="h-4 w-4" aria-hidden="true" /> Add step</button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button type="button" disabled={running || steps.length === 0} onClick={() => void run()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-pop-ink bg-accent px-4 font-display text-[13px] font-extrabold text-white shadow-toon-sm disabled:opacity-60 dark:border-black"><Play className="h-4 w-4 fill-white" aria-hidden="true" /> {running ? 'Running…' : 'Run the chain'}</button>
          <button type="button" disabled={saving} onClick={() => void save()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-pop-ink bg-surface px-4 text-[13px] font-bold text-text-primary disabled:opacity-60 dark:border-black"><Save className="h-4 w-4" aria-hidden="true" /> {saving ? 'Saving…' : editingId ? 'Save changes' : 'Save chain'}</button>
          {message && <p role="status" className="text-[12.5px] font-bold text-text-secondary">{message}</p>}
        </div>
      </div>

      {finalView && (
        <div className="rounded-2xl border-2 border-pop-ink bg-surface p-3 dark:border-black">
          <p className="mb-2 text-[12px] font-bold uppercase tracking-wide text-text-muted">Result of {finalView.title}</p>
          <ResultViewRenderer view={finalView.view} toolTitle={finalView.title} />
        </div>
      )}
    </section>
  );
}
