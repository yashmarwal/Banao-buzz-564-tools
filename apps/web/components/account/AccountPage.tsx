'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { account, DELETE_PHRASE } from '@/lib/cloud/account';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { CloudGate, CloudShell } from '@/components/cloud/CloudShell';
import { ErrorNotice, Panel, PrimaryButton, SecondaryButton } from '@/components/cloud/ui';
import { Avatar, AVATARS, useAvatarChoice } from '@/components/Avatar';

/** Forget everything this site saved on this device (preferences, recents, the review reminder). */
function clearDevice() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith('banao_')) localStorage.removeItem(key);
  } catch { /* storage blocked: nothing to clear */ }
}

export function AccountPage() {
  const [deleted, setDeleted] = useState(false);
  return (
    <CloudShell title="Your account" subtitle="What we keep about you, and how to remove it." back={{ href: '/', label: 'Home' }}>
      {deleted ? <Goodbye /> : <CloudGate><Inner onDeleted={() => setDeleted(true)} /></CloudGate>}
    </CloudShell>
  );
}

function Goodbye() {
  return (
    <Panel tone="mint" role="status" className="max-w-xl space-y-2">
      <h2 className="font-display text-lg font-extrabold">Your account has been deleted</h2>
      <p className="text-sm leading-relaxed">Your profile, your star rating, your landing page and everything you made are gone, and what this site saved on this device was cleared. Thank you for trying Banao Buzz. You are welcome back any time with a new account.</p>
      <Link href="/" className="mt-2 inline-flex min-h-[44px] items-center rounded-xl border-2 border-pop-ink bg-pop-sun px-4 text-[13px] font-extrabold text-pop-ink shadow-toon-sm focus-ring dark:border-black">Back to the home page</Link>
    </Panel>
  );
}

function Inner({ onDeleted }: { onDeleted: () => void }) {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CloudError | null>(null);
  const ready = typed.trim().toLowerCase() === DELETE_PHRASE;
  const [avatar, chooseAvatar] = useAvatarChoice(user?.id);

  const remove = async () => {
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      await account.deleteMine();
      clearDevice();
      onDeleted(); // show the goodbye first: signing out swaps the page back to "please sign in"
      await signOut();
    } catch (err) {
      setError(toCloudError(err));
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5 [overflow-wrap:anywhere]">
      <Panel className="space-y-3">
        <h2 className="font-display text-base font-extrabold">Signed in as</h2>
        <div className="flex items-center gap-3">
          <Avatar index={avatar} size={56} className="shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-bold">{user?.displayName || 'You'}</p>
            <p className="text-[13px] text-text-secondary">{user?.email}</p>
          </div>
        </div>
      </Panel>

      <Panel id="avatar" className="scroll-mt-20 space-y-3">
        <h2 className="font-display text-base font-extrabold">Your avatar</h2>
        <p className="text-[13px] text-text-secondary">Pick the face that shows next to your name. It is saved on this device only.</p>
        <div role="radiogroup" aria-label="Choose your avatar" className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {AVATARS.map((face, i) => (
            <button
              key={face.name} type="button" role="radio" aria-checked={avatar === i} aria-label={face.name} onClick={() => chooseAvatar(i)}
              className={`flex min-h-[56px] items-center justify-center rounded-2xl border-2 p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${avatar === i ? 'border-pop-ink bg-pop-sun shadow-toon-sm dark:border-black' : 'border-transparent'}`}
            >
              <Avatar index={i} size={48} />
            </button>
          ))}
        </div>
      </Panel>

      <Panel className="space-y-2">
        <h2 className="font-display text-base font-extrabold">What we keep about you</h2>
        <ul className="list-disc space-y-1 pl-5 text-[13px] text-text-secondary">
          <li>Your profile, from your Google sign-in: email, name and picture address (never your Google password).</li>
          <li>Your star rating, only if you gave one (it counts as one in a small total, with no name).</li>
          <li>Your landing page, only if you made one.</li>
          <li>For a short time, anything you made in Share &amp; Play, which deletes itself.</li>
          <li>One anonymous total for each tool of how many times everyone has used it. It is not about you, so it stays.</li>
        </ul>
        <p className="text-[13px] text-text-secondary">Your files and what you type into the tools never reach us. Read the <Link className="font-bold underline" href="/legal/privacy">Privacy Policy</Link> for the details and your rights.</p>
      </Panel>

      <Panel tone="coral" className="space-y-3">
        <h2 className="font-display text-base font-extrabold">Delete my account</h2>
        {!open ? (
          <>
            <p className="text-[13px]">This removes you from Banao Buzz for good. You can make a new account later, but nothing here can be brought back.</p>
            <SecondaryButton danger onClick={() => setOpen(true)}><Trash2 className="h-4 w-4" aria-hidden="true" /> Delete my account…</SecondaryButton>
          </>
        ) : (
          <div role="alertdialog" aria-label="Delete my account" className="space-y-3">
            <p className="text-[13px] font-bold">This will permanently delete:</p>
            <ul className="list-disc space-y-1 pl-5 text-[13px]">
              <li>your profile and sign-in, and your star rating (it comes out of the count)</li>
              <li>your landing page, if you have one (its address stops working)</li>
              <li>every form, poll, trip and game room you made, with the answers and votes in them</li>
              <li>your answers, votes and places in other people&apos;s forms, polls, trips and games</li>
              <li>what this site saved on this device (preferences, recent tools, results in the Tray)</li>
            </ul>
            <div className="space-y-1.5">
              <label htmlFor="delete-confirm" className="block text-[13px] font-bold">Type <span className="rounded bg-surface px-1.5 py-0.5 font-mono">{DELETE_PHRASE}</span> to confirm</label>
              <input
                id="delete-confirm" type="text" value={typed} autoComplete="off" autoCapitalize="off" spellCheck={false}
                onChange={(e) => setTyped(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
              />
            </div>
            <ErrorNotice error={error} />
            <div className="flex flex-wrap gap-3">
              <PrimaryButton busy={busy} disabled={!ready} onClick={remove}>Delete my account forever</PrimaryButton>
              <SecondaryButton disabled={busy} onClick={() => { setOpen(false); setTyped(''); setError(null); }}>Keep my account</SecondaryButton>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
