'use client';

import React, { useMemo, useState } from 'react';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { checkExpenseDraft, formatMoney, splitExpenses, trips, type TripFull } from '@/lib/cloud/trips';
import { CountedField, Panel, PrimaryButton, SecondaryButton } from '../ui';
import { FIELD, Problem, type Act } from './shared';

export function ExpensesTab({ trip, act }: { trip: TripFull; act: Act }) {
  const money = (n: number) => formatMoney(n, trip.currency);
  const nameOf = (m: number) => trip.members.find((x) => x.member === m)?.name ?? 'Someone who left';
  const split = useMemo(() => splitExpenses(trip.members, trip.expenses), [trip.members, trip.expenses]);
  const total = trip.expenses.reduce((a, e) => a + e.amount, 0);

  return (
    <div className="space-y-4">
      <AddExpense trip={trip} act={act} />

      <Panel className="space-y-3" role="group" aria-label="Who owes whom">
        <h3 className="font-display text-base font-extrabold">Who owes whom</h3>
        {trip.expenses.length === 0 ? (
          <p className="text-[13px] text-text-secondary">Add an expense and this shows who should pay whom to settle up.</p>
        ) : split.payments.length === 0 ? (
          <p role="status" className="text-sm font-bold">Everyone is settled up. Total spent: {money(total)}.</p>
        ) : (
          <>
            <p className="text-[13px] text-text-secondary">Total spent: {money(total)}. To settle up:</p>
            <ul className="space-y-2" aria-label="Payments to settle up">
              {split.payments.map((p, i) => (
                <li key={i} className="rounded-xl border-2 border-border-strong bg-canvas px-3.5 py-2.5 text-sm font-bold">{nameOf(p.from)} pays {nameOf(p.to)} {money(p.amount)}</li>
              ))}
            </ul>
          </>
        )}
        {trip.expenses.length > 0 && (
          <ul className="space-y-1 text-[13px] text-text-secondary" aria-label="Each person">
            {split.balances.map((b) => (
              <li key={b.member}>{b.name}: paid {money(b.paid)}, share {money(b.owed)}, {b.balance > 0 ? `is owed ${money(b.balance)}` : b.balance < 0 ? `owes ${money(-b.balance)}` : 'is settled'}</li>
            ))}
          </ul>
        )}
        <p className="text-[12px] text-text-muted">Each expense is shared equally between the people who were on the trip when it was added.</p>
      </Panel>

      <Panel className="space-y-3">
        <h3 className="font-display text-base font-extrabold">Expenses <span className="text-[12px] font-semibold text-text-muted">{trip.expenses.length} of {L.trip_expenses}</span></h3>
        {trip.expenses.length === 0 && <p className="text-[13px] text-text-secondary">No expenses yet.</p>}
        <ul className="space-y-2" aria-label="Expenses">
          {[...trip.expenses].reverse().map((e) => <ExpenseRow key={e.id} trip={trip} act={act} expense={e} paidBy={nameOf(e.paid_by)} money={money} />)}
        </ul>
      </Panel>
    </div>
  );
}

function AddExpense({ trip, act }: { trip: TripFull; act: Act }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState<number>(trip.my_member);
  const [problem, setProblem] = useState<string | null>(null);
  const full = trip.expenses.length >= L.trip_expenses;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const checked = checkExpenseDraft({ title, amount, paidBy });
    if (!checked.ok) { setProblem(checked.message); return; }
    setProblem(null);
    if (await act.run(() => trips.addExpense(trip.code, checked.value.title, checked.value.amount, checked.value.paidBy))) { setTitle(''); setAmount(''); }
  };

  return (
    <form onSubmit={submit} noValidate>
      <Panel className="space-y-3">
        <h3 className="font-display text-base font-extrabold">Add an expense</h3>
        <CountedField id="expense-title" label="What was it for?" value={title} onChange={setTitle} max={L.trip_expense_title_chars} placeholder="Dinner" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="expense-amount" className="block text-[13px] font-bold">Amount{trip.currency ? ` (${trip.currency})` : ''}</label>
            <input id="expense-amount" type="text" inputMode="numeric" autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1200" className={FIELD} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="expense-paid-by" className="block text-[13px] font-bold">Who paid?</label>
            <select id="expense-paid-by" value={paidBy} onChange={(e) => setPaidBy(Number(e.target.value))} className={FIELD}>
              {trip.members.map((m) => <option key={m.member} value={m.member}>{m.name}{m.member === trip.my_member ? ' (you)' : ''}</option>)}
            </select>
          </div>
        </div>
        <Problem message={problem} />
        <PrimaryButton type="submit" busy={act.busy} disabled={full}>{full ? 'Too many expenses' : 'Add the expense'}</PrimaryButton>
      </Panel>
    </form>
  );
}

function ExpenseRow({ trip, act, expense, paidBy, money }: { trip: TripFull; act: Act; expense: TripFull['expenses'][number]; paidBy: string; money: (n: number) => string }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="space-y-2 rounded-xl border-2 border-border-strong bg-canvas p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="min-w-0 break-words text-sm font-bold">{expense.title}</span>
        <span className="text-sm font-extrabold tabular-nums">{money(expense.amount)}</span>
      </div>
      <p className="text-[12.5px] text-text-secondary">Paid by {paidBy} · shared by {expense.participants.length} {expense.participants.length === 1 ? 'person' : 'people'}</p>
      {confirming ? (
        <div role="alertdialog" aria-label={`Delete ${expense.title}`} className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-[13px] font-bold">Delete this expense?</span>
          <SecondaryButton danger disabled={act.busy} onClick={() => void act.run(() => trips.deleteExpense(trip.code, expense.id)).then(() => setConfirming(false))}>Yes, delete</SecondaryButton>
          <SecondaryButton onClick={() => setConfirming(false)}>Keep it</SecondaryButton>
        </div>
      ) : (
        <SecondaryButton danger onClick={() => setConfirming(true)} aria-label={`Delete ${expense.title}`}>Delete</SecondaryButton>
      )}
    </li>
  );
}
