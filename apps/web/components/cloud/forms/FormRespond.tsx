'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { checkAnswers, forms, type FormView } from '@/lib/cloud/forms';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { useCloudQuery } from '@/hooks/useCloudQuery';
import { CloudGate, CloudShell } from '../CloudShell';
import { CountedField, ErrorNotice, Panel, PrimaryButton, daysLeft } from '../ui';

export function FormRespond() {
  const { id } = useParams<{ id: string }>();
  return (
    <CloudShell title="Answer a form">
      <CloudGate><Inner id={id} /></CloudGate>
    </CloudShell>
  );
}

function Inner({ id }: { id: string }) {
  const { data, error, loading, reload } = useCloudQuery(() => forms.get(id), [id]);
  const [thanks, setThanks] = useState(false);

  if (loading) return <div className="skeleton h-40 max-w-xl rounded-2xl" aria-busy="true" aria-label="Loading the form" />;
  if (error && !data) return <div className="max-w-xl"><ErrorNotice error={error} onRetry={reload} /></div>;
  if (!data) return null;

  if (data.is_owner) {
    return (
      <Panel className="max-w-xl space-y-3">
        <h2 className="font-display text-lg font-extrabold">{data.title}</h2>
        <p className="text-sm leading-relaxed text-text-secondary">This is your own form, so you cannot answer it. Share this page&apos;s link with the people you want answers from.</p>
        <Link href={`/share/forms/${data.id}`} className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-pop-ink bg-pop-sun px-4 text-[13px] font-extrabold text-pop-ink shadow-toon-sm focus-ring dark:border-black">See the answers</Link>
      </Panel>
    );
  }
  if (thanks || data.answered) {
    return (
      <Panel tone="mint" role="status" className="max-w-xl space-y-2">
        <p className="flex items-center gap-2 font-display text-lg font-extrabold"><CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" /> {thanks ? 'Thank you!' : 'You have already answered'}</p>
        <p className="text-sm leading-relaxed">{thanks ? 'Your answers were sent.' : 'Each person can answer once.'} The person who made &ldquo;{data.title}&rdquo; can read them, without your name.</p>
      </Panel>
    );
  }
  if (data.status !== 'open') {
    return (
      <Panel tone="coral" role="status" className="max-w-xl space-y-1">
        <p className="font-extrabold">This form is closed</p>
        <p className="text-sm leading-relaxed">The person who made &ldquo;{data.title}&rdquo; is not taking any more answers.</p>
      </Panel>
    );
  }
  return <Questions form={data} onDone={() => setThanks(true)} />;
}

function Questions({ form, onDone }: { form: FormView; onDone: () => void }) {
  const [answers, setAnswers] = useState<string[]>(() => form.questions.map(() => ''));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<CloudError | null>(null);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = checkAnswers(form.questions, answers);
    setProblem(found);
    if (found) return;
    setBusy(true);
    setError(null);
    try {
      await forms.submit(form.id, answers.map((a) => a.trim()));
      onDone();
    } catch (err) {
      setError(toCloudError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={send} noValidate className="max-w-xl">
      <Panel className="space-y-5">
        <div>
          <h2 className="font-display text-xl font-extrabold">{form.title}</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-text-muted">Every question needs an answer. The person who made this sees your answers, not your name. Everything is deleted in {daysLeft(form.expires_at)} days.</p>
        </div>
        {form.questions.map((q, i) => (
          <CountedField
            key={i}
            id={`answer-${i}`}
            label={`${i + 1}. ${q.q}`}
            value={answers[i]}
            onChange={(v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)))}
            max={q.kind === 'short' ? L.form_short_chars : L.form_long_chars}
            multiline={q.kind === 'long'}
            words={q.kind === 'long' ? L.form_long_words : undefined}
          />
        ))}
        {problem && <p role="alert" className="text-[13px] font-bold text-pop-coral">{problem}</p>}
        <ErrorNotice error={error} />
        <PrimaryButton type="submit" busy={busy}>Send my answers</PrimaryButton>
      </Panel>
    </form>
  );
}
