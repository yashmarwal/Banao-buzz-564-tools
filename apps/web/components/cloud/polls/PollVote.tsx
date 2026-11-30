'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Download, FileText } from 'lucide-react';
import { pollResultsPdf } from '@banao/tool-engines';
import { saveFile } from '@/lib/tool/saveFile';
import { toCsv } from '@/lib/cloud/csv';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { percentOf, polls, type PollView } from '@/lib/cloud/polls';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { useCloudQuery } from '@/hooks/useCloudQuery';
import { CloudGate, CloudShell } from '../CloudShell';
import { Badge, ErrorNotice, Panel, PrimaryButton, SecondaryButton, daysLeft } from '../ui';

export function PollVote() {
  const { id } = useParams<{ id: string }>();
  return (
    <CloudShell title="Poll">
      <CloudGate><Inner id={id} /></CloudGate>
    </CloudShell>
  );
}

function Inner({ id }: { id: string }) {
  // Results refresh by themselves every few seconds, so a voter watches them move.
  const { data, error, loading, reload, setData } = useCloudQuery(() => polls.get(id), [id], { pollMs: 5000 });
  const [choice, setChoice] = useState<number | null>(null);
  const [changing, setChanging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [voteError, setVoteError] = useState<CloudError | null>(null);

  if (loading) return <div className="skeleton h-40 max-w-xl rounded-2xl" aria-busy="true" aria-label="Loading the poll" />;
  if (error && !data) return <div className="max-w-xl"><ErrorNotice error={error} onRetry={reload} /></div>;
  if (!data) return null;

  const showResults = data.results !== null && !changing;
  const canVote = data.status === 'open';

  const send = async () => {
    if (choice === null) return;
    setBusy(true);
    setVoteError(null);
    try {
      const updated = await polls.vote(data.id, choice);
      setData(updated);
      setChanging(false);
    } catch (err) {
      setVoteError(toCloudError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel className="max-w-xl space-y-4">
      <div className="space-y-2">
        <h2 className="font-display text-xl font-extrabold">{data.question}</h2>
        <div className="flex flex-wrap gap-2">
          <Badge tone={data.status === 'open' ? 'mint' : 'coral'}>{data.status === 'open' ? 'Open' : 'Closed'}</Badge>
          <Badge>Deleted in {daysLeft(data.expires_at)} days</Badge>
        </div>
      </div>

      {showResults ? <Results poll={data} /> : (
        <fieldset className="space-y-2.5">
          <legend className="sr-only">Choose one option</legend>
          {data.options.map((option, i) => (
            <label key={i} className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-sm font-bold ${choice === i ? 'border-pop-ink bg-[#FFF3C4] text-pop-ink' : 'border-border-strong bg-canvas'}`}>
              <input type="radio" name="poll-option" checked={choice === i} onChange={() => setChoice(i)} className="h-4 w-4" />
              <span className="min-w-0 break-words">{option}</span>
            </label>
          ))}
        </fieldset>
      )}

      <ErrorNotice error={voteError} />

      {canVote && !showResults && (
        <div className="flex flex-wrap gap-3">
          <PrimaryButton busy={busy} disabled={choice === null} onClick={send}>{data.my_vote === null ? 'Vote' : 'Change my vote'}</PrimaryButton>
          {changing && <SecondaryButton onClick={() => setChanging(false)}>Keep my vote</SecondaryButton>}
        </div>
      )}
      {canVote && showResults && data.my_vote !== null && (
        <SecondaryButton onClick={() => { setChoice(data.my_vote); setChanging(true); }}>Change my vote</SecondaryButton>
      )}
      {!canVote && <p className="text-[13px] font-semibold text-text-secondary">This poll is closed. These are the final results.</p>}
      {data.is_owner && <p className="text-[12.5px] text-text-muted">This is your poll. Close or delete it from <Link className="font-bold underline" href="/share/polls">your polls</Link>. Up to {L.poll_votes} people can vote.</p>}
    </Panel>
  );
}

function Results({ poll }: { poll: PollView }) {
  const results = poll.results!;
  return (
    <div className="space-y-3" role="group" aria-label="Results" aria-live="polite">
      <ul className="space-y-3">
        {poll.options.map((option, i) => {
          const count = results.counts[i] ?? 0;
          const pct = percentOf(count, results.total);
          const mine = poll.my_vote === i;
          return (
            <li key={i} className="space-y-1">
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="min-w-0 break-words font-bold">{option}{mine ? <span className="ml-2 rounded-full border border-border-strong bg-[#FFF3C4] px-2 py-0.5 text-[10.5px] font-extrabold text-pop-ink">Your vote</span> : null}</span>
                <span className="shrink-0 font-semibold text-text-secondary">{count} {count === 1 ? 'vote' : 'votes'} · {pct}%</span>
              </div>
              <div className="h-3.5 overflow-hidden rounded-full border-2 border-border-strong bg-canvas" aria-hidden="true">
                <div className="h-full rounded-full bg-pop-sun transition-[width] duration-500" style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-[12.5px] font-semibold text-text-muted">{results.total} {results.total === 1 ? 'vote' : 'votes'} so far</p>
      <PollExports poll={poll} />
    </div>
  );
}

/** The results as a spreadsheet or a PDF: the same numbers as on screen. */
function PollExports({ poll }: { poll: PollView }) {
  const results = poll.results!;
  const fileName = `${poll.question.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'poll'}-results`;
  const downloadCsv = () => {
    const rows = poll.options.map((option, i) => {
      const count = results.counts[i] ?? 0;
      return [option, String(count), `${percentOf(count, results.total)}%`];
    });
    saveFile({ filename: `${fileName}.csv`, mimeType: 'text/csv;charset=utf-8', content: toCsv(['Option', 'Votes', 'Share'], rows) });
  };
  const downloadPdf = async () => {
    const bytes = await pollResultsPdf({
      question: poll.question,
      status: poll.status,
      options: poll.options,
      counts: poll.options.map((_, i) => results.counts[i] ?? 0),
      total: results.total
    });
    saveFile({ filename: `${fileName}.pdf`, mimeType: 'application/pdf', content: bytes });
  };
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <SecondaryButton onClick={downloadCsv}><Download className="h-4 w-4" aria-hidden="true" /> Download as spreadsheet</SecondaryButton>
      <SecondaryButton onClick={() => void downloadPdf()}><FileText className="h-4 w-4" aria-hidden="true" /> Download as PDF</SecondaryButton>
    </div>
  );
}
