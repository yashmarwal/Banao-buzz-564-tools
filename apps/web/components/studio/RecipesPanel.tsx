'use client';

import React from 'react';
import { Layers } from 'lucide-react';
import { PlaybookStudio } from './PlaybookStudio';
import { ChainBuilder } from './chains/ChainBuilder';

const EXPLAINERS = [
  {
    title: 'Shared inputs',
    body: 'Type the brief once. Every step that understands a field — amount, client, items, tax — reads it.'
  },
  {
    title: 'Visible failures',
    body: 'If a step cannot validate your numbers it reports the error in place. No invented figures, no filler.'
  },
  {
    title: 'One deliverable',
    body: 'Download the pack as Markdown alongside the real PDFs each step produced.'
  }
];

/** Recipes = the Studio playbooks: one brief runs several tools in order. */
export function RecipesPanel() {
  return (
    <div className="h-full overflow-y-auto px-5 py-6">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 max-w-2xl">
          <h2 className="font-display text-[30px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
            One brief.
            <span className="text-accent"> The whole toolbox.</span>
          </h2>
          <p className="mt-2 text-[13.5px] font-semibold leading-relaxed text-text-secondary">
            Individually these tools are useful. Chained, they finish the job: a client quote becomes a tax invoice
            becomes a paid receipt, with the totals reconciled between steps. Same certified engines, one run.
          </p>
        </header>

        {/* Your own chains first: saved to your account, run in order. The ready-made playbooks follow as examples. */}
        <ChainBuilder />

        <h3 className="mb-3 mt-10 font-display text-[18px] font-extrabold text-text-primary">Ready-made playbooks</h3>
        <PlaybookStudio />

        <section className="mt-8 grid gap-3 sm:grid-cols-3">
          {EXPLAINERS.map((item) => (
            <div key={item.title} className="rounded-2xl border-2 border-border-strong bg-surface p-3.5">
              <p className="flex items-center gap-1.5 font-display text-[13.5px] font-extrabold text-text-primary">
                <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" /> {item.title}
              </p>
              <p className="mt-1 text-[12px] font-semibold leading-snug text-text-muted">{item.body}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
