'use client';

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { checkFormDraft, forms, type FormQuestion } from '@/lib/cloud/forms';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { CountedField, ErrorNotice, Panel, PrimaryButton, SecondaryButton } from '../ui';

type Draft = FormQuestion & { key: number };

/** Make a form: a title and up to 10 questions, each a short answer or a paragraph. */
export function FormBuilder({ onCreated, onCancel }: { onCreated: (id: string) => void; onCancel?: () => void }) {
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState<Draft[]>([{ key: 1, q: '', kind: 'short' }]);
  const [nextKey, setNextKey] = useState(2);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<CloudError | null>(null);

  const update = (key: number, patch: Partial<FormQuestion>) => setQuestions((qs) => qs.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const move = (index: number, by: number) => setQuestions((qs) => {
    const next = [...qs];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    return next;
  });

  const submit = async () => {
    const found = checkFormDraft(title, questions);
    setProblem(found);
    if (found) return;
    setBusy(true);
    setError(null);
    try {
      const { id } = await forms.create(title.trim(), questions.map(({ q, kind }) => ({ q: q.trim(), kind })));
      onCreated(id);
    } catch (err) {
      setError(toCloudError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel className="max-w-2xl space-y-5" aria-label="New form">
      <CountedField id="form-title" label="Form title" value={title} onChange={setTitle} max={L.form_title_chars} placeholder="For example: Event feedback" />

      <ol className="space-y-4" aria-label="Questions">
        {questions.map((item, index) => (
          <li key={item.key} className="space-y-3 rounded-xl border-2 border-border-subtle bg-canvas p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-extrabold uppercase tracking-wide text-text-muted">Question {index + 1}</span>
              <div className="flex items-center gap-1">
                <button type="button" aria-label={`Move question ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)} className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-border-strong bg-surface disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" aria-label={`Move question ${index + 1} down`} disabled={index === questions.length - 1} onClick={() => move(index, 1)} className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-border-strong bg-surface disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" aria-label={`Remove question ${index + 1}`} disabled={questions.length === 1} onClick={() => setQuestions((qs) => qs.filter((x) => x.key !== item.key))} className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-border-strong bg-surface text-pop-coral disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
              </div>
            </div>
            <CountedField id={`q-${item.key}`} label="Question" value={item.q} onChange={(v) => update(item.key, { q: v })} max={L.form_question_chars} />
            <div className="space-y-1.5">
              <label htmlFor={`kind-${item.key}`} className="block text-[13px] font-bold text-text-primary">Answer type</label>
              <select id={`kind-${item.key}`} value={item.kind} onChange={(e) => update(item.key, { kind: e.target.value as FormQuestion['kind'] })} className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-canvas px-3 text-sm text-text-primary focus:border-accent focus:ring-2 focus:ring-accent-light">
                <option value="short">Short answer (up to {L.form_short_chars} characters)</option>
                <option value="long">Paragraph (up to {L.form_long_words} words)</option>
              </select>
            </div>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center gap-3">
        <SecondaryButton
          disabled={questions.length >= L.form_questions}
          onClick={() => { setQuestions((qs) => [...qs, { key: nextKey, q: '', kind: 'short' }]); setNextKey((k) => k + 1); }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Add a question
        </SecondaryButton>
        <span className="text-[12px] font-semibold text-text-muted" aria-live="polite">{questions.length} of {L.form_questions} questions</span>
      </div>

      {problem && <p role="alert" className="text-[13px] font-bold text-pop-coral">{problem}</p>}
      <ErrorNotice error={error} />

      <div className="flex flex-wrap gap-3">
        <PrimaryButton busy={busy} onClick={submit}>Create form</PrimaryButton>
        {onCancel && <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>}
      </div>
      <p className="text-[12px] leading-relaxed text-text-muted">The form and its answers are deleted automatically after {L.form_days} days, or when you delete it. You see the answers, not who gave them.</p>
    </Panel>
  );
}
