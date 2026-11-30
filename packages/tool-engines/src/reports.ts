/**
 * PDF reports for the online features: the answers to a form, the results of a poll, and a trip plan. Each takes plain
 * data (no app types), so the same builders serve any screen that has the data. Built with the report writer in
 * pdf-report.ts, on the same pdf-lib the PDF tools use.
 */
import { ACCENTS, PALETTE, ReportWriter } from './pdf-report';

const exportedOn = (): string => new Date().toISOString().slice(0, 10);

export interface FormAnswersReport {
  title: string;
  status: 'open' | 'closed';
  questions: string[];
  answers: { n: number; received: string; answers: string[] }[];
}

/** The answers to a form: one block per answer, with each question and what was written. */
export async function formAnswersPdf(data: FormAnswersReport): Promise<Uint8Array> {
  const w = await ReportWriter.create('Banao Buzz · form answers');
  w.cover(data.title, [
    `${data.answers.length} ${data.answers.length === 1 ? 'answer' : 'answers'} · form ${data.status}`,
    `Exported ${exportedOn()}`
  ], 'Form answers');

  w.section('Answers');
  if (data.answers.length === 0) w.text('No answers yet.', { size: 10.5, color: PALETTE.muted });

  data.answers.forEach((entry) => {
    w.gap(8);
    w.chip(`Answer ${entry.n}`, ACCENTS[(entry.n - 1) % ACCENTS.length]);
    w.text(`Received ${entry.received}`, { size: 9.5, color: PALETTE.muted });
    w.gap(4);
    data.questions.forEach((question, i) => {
      w.text(question, { font: 'bold', size: 10, color: PALETTE.muted });
      w.text(entry.answers[i] || '—', { size: 11 });
      w.gap(5);
    });
    w.rule();
  });

  return w.save();
}

export interface PollResultsReport {
  question: string;
  status: 'open' | 'closed';
  options: string[];
  counts: number[];
  total: number;
}

/** A poll's results: each option with its votes and its share, drawn as a bar. */
export async function pollResultsPdf(data: PollResultsReport): Promise<Uint8Array> {
  const w = await ReportWriter.create('Banao Buzz · poll results');
  w.cover(data.question, [
    `${data.total} ${data.total === 1 ? 'vote' : 'votes'} · poll ${data.status}`,
    `Exported ${exportedOn()}`
  ], 'Poll results');

  w.section('Results');
  const barWidth = 340;
  data.options.forEach((option, i) => {
    const count = data.counts[i] ?? 0;
    const share = data.total > 0 ? count / data.total : 0;
    w.text(option, { font: 'bold', size: 11.5 });
    w.bar(w.marginLeft, barWidth, share, ACCENTS[i % ACCENTS.length]);
    w.text(`${count} ${count === 1 ? 'vote' : 'votes'} · ${Math.round(share * 100)}%`, { size: 10, color: PALETTE.muted });
    w.gap(10);
  });
  if (data.options.length === 0) w.text('This poll has no options.', { color: PALETTE.muted });

  return w.save();
}

export interface TripPlanReport {
  title: string;
  destination: string;
  code: string;
  currency: string;
  /** "12 May 2027 to 16 May 2027", or null when the trip has no start date. */
  dateRange: string | null;
  days: number;
  travellers: string[];
  plan: { day: number; date: string | null; items: { time: string; what: string; place: string; note: string }[] }[];
  packing: { label: string; done: boolean }[];
  expenses: { title: string; amount: string; paidBy: string; sharedBy: number }[];
  total: string | null;
  /** Lines such as "Ana pays Ben 300". */
  settlements: string[];
}

const TIME_COLUMN = 92;

/**
 * A trip plan: a cover, the itinerary as a timeline per day, the packing list, and the money (what was spent, and who
 * pays whom). Built to be printed or kept, not to be read as a plain list.
 */
export async function tripPlanPdf(data: TripPlanReport): Promise<Uint8Array> {
  const w = await ReportWriter.create(`Banao Buzz · trip ${data.code}`);
  w.cover(data.title, [
    [data.destination, `${data.days} ${data.days === 1 ? 'day' : 'days'}`, data.dateRange].filter(Boolean).join('  ·  '),
    `${data.travellers.length} ${data.travellers.length === 1 ? 'traveller' : 'travellers'}${data.currency ? ` · money in ${data.currency}` : ''}`,
    `Trip code ${data.code}`
  ], 'Trip plan');

  const textX = w.marginLeft + TIME_COLUMN;
  const textWidth = w.contentWidth - TIME_COLUMN;
  const lineX = w.marginLeft + 80;

  w.section('Itinerary');
  if (data.plan.length === 0) w.text('Nothing planned yet.', { color: PALETTE.muted });
  for (const day of data.plan) {
    const colour = ACCENTS[(day.day - 1) % ACCENTS.length];
    w.gap(10);
    w.chip(`DAY ${day.day}`, colour);
    if (day.date) w.text(day.date, { size: 10, color: PALETTE.muted });
    w.gap(4);
    if (day.items.length === 0) {
      w.text('Nothing planned for this day yet.', { size: 10, color: PALETTE.muted, x: textX, width: textWidth });
      w.gap(6);
      continue;
    }
    for (const item of day.items) {
      type Part = { text: string; font: 'bold' | 'regular'; size: number; color: typeof PALETTE.ink };
      const parts: Part[] = [
        { text: item.what, font: 'bold', size: 11.5, color: PALETTE.ink },
        ...(item.place ? [{ text: `at ${item.place}`, font: 'regular' as const, size: 10, color: PALETTE.muted }] : []),
        ...(item.note ? [{ text: item.note, font: 'regular' as const, size: 9.5, color: PALETTE.muted }] : [])
      ];
      const height = parts.reduce((sum, p) => sum + w.measure(p.text, { font: p.font, size: p.size, width: textWidth }), 0) + 8;
      w.ensure(height + 4);
      const start = w.mark();
      w.at(item.time, w.marginLeft, 2, { font: 'bold', size: 10, color: PALETTE.muted });
      for (const p of parts) w.text(p.text, { font: p.font, size: p.size, color: p.color, x: textX, width: textWidth });
      w.gap(8);
      w.verticalFrom(start, lineX, PALETTE.line);
      w.dotAt(lineX, start.y - 7, colour);
    }
    w.gap(6);
  }

  w.section('Packing list');
  if (data.packing.length === 0) w.text('Nothing on the list yet.', { color: PALETTE.muted });
  for (const item of data.packing) {
    w.ensure(16);
    w.checkbox(w.marginLeft, 0, item.done);
    w.at(item.label, w.marginLeft + 18, -2, { size: 10.5, color: item.done ? PALETTE.muted : PALETTE.ink });
    w.advance(16);
  }

  w.section('Travellers');
  w.text(data.travellers.length ? data.travellers.join('   ·   ') : 'Just you so far.', { size: 10.5 });

  w.section('Money');
  if (data.expenses.length === 0) {
    w.text('No expenses yet.', { color: PALETTE.muted });
  } else {
    const col = { paid: w.marginLeft + 250, shared: w.marginLeft + 352, amount: w.marginLeft + w.contentWidth };
    w.ensure(18);
    w.at('Expense', w.marginLeft, 0, { font: 'bold', size: 9.5, color: PALETTE.muted });
    w.at('Paid by', col.paid, 0, { font: 'bold', size: 9.5, color: PALETTE.muted });
    w.at('Shared by', col.shared, 0, { font: 'bold', size: 9.5, color: PALETTE.muted });
    w.at('Amount', col.amount, 0, { font: 'bold', size: 9.5, color: PALETTE.muted, right: true });
    w.advance(16);
    for (const e of data.expenses) {
      w.ensure(18);
      w.at(truncate(e.title, 44), w.marginLeft, 0, { size: 10.5 });
      w.at(truncate(e.paidBy, 18), col.paid, 0, { size: 10.5 });
      w.at(`${e.sharedBy} ${e.sharedBy === 1 ? 'person' : 'people'}`, col.shared, 0, { size: 10.5, color: PALETTE.muted });
      w.at(e.amount, col.amount, 0, { size: 10.5, font: 'bold', right: true });
      w.advance(18);
    }
    if (data.total) {
      w.gap(4);
      w.text(`Total spent: ${data.total}`, { font: 'bold', size: 11 });
    }
    w.gap(8);
    w.text('Who pays whom', { font: 'bold', size: 9.5, color: PALETTE.muted });
    if (data.settlements.length === 0) w.text('Everyone is square.', { size: 10.5 });
    for (const line of data.settlements) w.text(line, { size: 10.5 });
  }

  return w.save();
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
