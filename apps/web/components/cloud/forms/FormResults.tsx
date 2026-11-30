'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Download, FileText } from 'lucide-react';
import { formAnswersPdf } from '@banao/tool-engines';
import { saveFile } from '@/lib/tool/saveFile';
import { forms } from '@/lib/cloud/forms';
import { toCsv } from '@/lib/cloud/csv';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { useCloudQuery } from '@/hooks/useCloudQuery';
import { CloudGate, CloudShell } from '../CloudShell';
import { Badge, CopyLink, ErrorNotice, Panel, PrimaryButton, SecondaryButton, daysLeft } from '../ui';
import { formLink } from './FormsDashboard';

export function FormResults() {
  const { id } = useParams<{ id: string }>();
  return (
    <CloudShell title="Answers" back={{ href: '/share/forms', label: 'Your forms' }}>
      <CloudGate><Inner id={id} /></CloudGate>
    </CloudShell>
  );
}

function Inner({ id }: { id: string }) {
  const router = useRouter();
  const { data, error, loading, reload } = useCloudQuery(() => forms.answers(id), [id], { pollMs: 15000 });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<CloudError | null>(null);
  const [confirming, setConfirming] = useState(false);

  if (loading) return <div className="skeleton h-40 max-w-2xl rounded-2xl" aria-busy="true" aria-label="Loading answers" />;
  if (error && !data) return <ErrorNotice error={error} onRetry={reload} />;
  if (!data) return null;

  const run = async (action: () => Promise<unknown>, then?: () => void) => {
    setBusy(true);
    setActionError(null);
    try { await action(); then ? then() : await reload(); } catch (err) { setActionError(toCloudError(err)); } finally { setBusy(false); }
  };

  const fileName = `${data.title.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'form'}-answers`;
  const download = () => {
    const csv = toCsv(['#', 'Received', ...data.questions.map((q) => q.q)], data.answers.map((a) => [String(a.n), new Date(a.at).toISOString(), ...a.a]));
    saveFile({ filename: `${fileName}.csv`, mimeType: 'text/csv;charset=utf-8', content: csv });
  };
  const downloadPdf = async () => {
    const bytes = await formAnswersPdf({
      title: data.title,
      status: data.status,
      questions: data.questions.map((q) => q.q),
      answers: data.answers.map((a) => ({ n: a.n, received: new Date(a.at).toISOString().replace('T', ' ').slice(0, 16) + ' UTC', answers: a.a }))
    });
    saveFile({ filename: `${fileName}.pdf`, mimeType: 'application/pdf', content: bytes });
  };

  return (
    <div className="space-y-5">
      <Panel className="max-w-2xl space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-display text-lg font-extrabold">{data.title}</h2>
          <Badge tone={data.status === 'open' ? 'mint' : 'coral'}>{data.status === 'open' ? 'Open' : 'Closed'}</Badge>
          <Badge>{data.answers.length} {data.answers.length === 1 ? 'answer' : 'answers'}</Badge>
          <Badge>Deleted in {daysLeft(data.expires_at)} days</Badge>
        </div>
        <CopyLink url={formLink(data.id)} />
        <ErrorNotice error={actionError} />
        {confirming ? (
          <div role="alertdialog" aria-label="Delete this form" className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3">
            <p className="mr-auto text-[13px] font-bold">Delete this form and all its answers? This cannot be undone.</p>
            <SecondaryButton danger disabled={busy} onClick={() => run(() => forms.remove(id), () => router.push('/share/forms'))}>Yes, delete</SecondaryButton>
            <SecondaryButton onClick={() => setConfirming(false)}>Keep it</SecondaryButton>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <PrimaryButton disabled={data.answers.length === 0} onClick={download}><Download className="h-4 w-4" aria-hidden="true" /> Download as spreadsheet</PrimaryButton>
            <SecondaryButton disabled={data.answers.length === 0} onClick={() => void downloadPdf()}><FileText className="h-4 w-4" aria-hidden="true" /> Download as PDF</SecondaryButton>
            <SecondaryButton disabled={busy} onClick={() => run(() => forms.setClosed(id, data.status === 'open'))}>{data.status === 'open' ? 'Close it' : 'Reopen it'}</SecondaryButton>
            <SecondaryButton danger onClick={() => setConfirming(true)}>Delete</SecondaryButton>
          </div>
        )}
      </Panel>

      {data.answers.length === 0 ? (
        <p className="max-w-2xl text-sm text-text-secondary">No answers yet. Share the link above. New answers appear here by themselves.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border-2 border-pop-ink bg-surface shadow-toon-sm dark:border-black">
          <table className="w-full min-w-[480px] border-collapse text-left text-[13px]">
            <caption className="sr-only">Answers to {data.title}</caption>
            <thead>
              <tr className="border-b-2 border-border-strong bg-canvas">
                <th scope="col" className="px-3 py-2.5 font-extrabold">#</th>
                {data.questions.map((q, i) => <th key={i} scope="col" className="px-3 py-2.5 font-extrabold">{q.q}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.answers.map((a) => (
                <tr key={a.n} className="border-b border-border-subtle align-top last:border-0">
                  <th scope="row" className="px-3 py-2.5 font-bold text-text-muted">{a.n}</th>
                  {a.a.map((text, i) => <td key={i} className="max-w-[320px] whitespace-pre-wrap break-words px-3 py-2.5">{text}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
