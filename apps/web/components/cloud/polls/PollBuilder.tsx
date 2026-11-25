'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { checkPollDraft, polls } from '@/lib/cloud/polls';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { CountedField, ErrorNotice, Panel, PrimaryButton, SecondaryButton } from '../ui';

/** Make a poll: one question and 2 to 6 options. */
export function PollBuilder({ onCreated, onCancel }: { onCreated: (id: string) => void; onCancel?: () => void }) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<{ key: number; text: string }[]>([{ key: 1, text: '' }, { key: 2, text: '' }]);
  const [nextKey, setNextKey] = useState(3);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<CloudError | null>(null);

  const submit = async () => {
    const found = checkPollDraft(question, options.map((o) => o.text));
    setProblem(found);
    if (found) return;
    setBusy(true);
    setError(null);
    try {
      const { id } = await polls.create(question.trim(), options.map((o) => o.text.trim()));
      onCreated(id);
    } catch (err) {
      setError(toCloudError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel className="max-w-2xl space-y-5" aria-label="New poll">
      <CountedField id="poll-question" label="Your question" value={question} onChange={setQuestion} max={L.poll_question_chars} placeholder="For example: Where should we eat?" />
      <ol className="space-y-3" aria-label="Options">
        {options.map((o, i) => (
          <li key={o.key} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <CountedField id={`option-${o.key}`} label={`Option ${i + 1}`} value={o.text} max={L.poll_option_chars} onChange={(v) => setOptions((all) => all.map((x) => (x.key === o.key ? { ...x, text: v } : x)))} />
            </div>
            <button
              type="button"
              aria-label={`Remove option ${i + 1}`}
              disabled={options.length <= L.poll_options_min}
              onClick={() => setOptions((all) => all.filter((x) => x.key !== o.key))}
              className="mt-7 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-border-strong bg-surface text-pop-coral disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        <SecondaryButton disabled={options.length >= L.poll_options_max} onClick={() => { setOptions((all) => [...all, { key: nextKey, text: '' }]); setNextKey((k) => k + 1); }}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add an option
        </SecondaryButton>
        <span className="text-[12px] font-semibold text-text-muted" aria-live="polite">{options.length} of {L.poll_options_max} options</span>
      </div>
      {problem && <p role="alert" className="text-[13px] font-bold text-pop-coral">{problem}</p>}
      <ErrorNotice error={error} />
      <div className="flex flex-wrap gap-3">
        <PrimaryButton busy={busy} onClick={submit}>Create poll</PrimaryButton>
        {onCancel && <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>}
      </div>
      <p className="text-[12px] leading-relaxed text-text-muted">People sign in to vote, one vote each, and can change it until you close the poll. The poll and its votes are deleted automatically after {L.poll_days} days. Nobody can see who voted for what.</p>
    </Panel>
  );
}
