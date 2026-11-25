'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { GAMES, gameInfo } from '@/lib/cloud/games/registry';
import { rooms, type MyRoom } from '@/lib/cloud/games/api';
import type { GameId } from '@/lib/cloud/games/types';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { useCloudQuery } from '@/hooks/useCloudQuery';
import { CloudGate, CloudShell } from '../CloudShell';
import { Badge, CountedField, ErrorNotice, Panel, PrimaryButton, SecondaryButton } from '../ui';
import { BOARDS } from './boards';

export function GamesLobby() {
  return (
    <CloudShell title="Games" subtitle="Play with friends. Host a game, share the link, and everyone joins from their own phone. Games are deleted a day after the last move." back={{ href: '/share', label: 'Share & Play' }}>
      <CloudGate><Inner /></CloudGate>
    </CloudShell>
  );
}

const AVAILABLE = GAMES.filter((g) => g.id in BOARDS);

function Inner() {
  const { user } = useAuth();
  const router = useRouter();
  const { data, error, loading, reload } = useCloudQuery(rooms.mine, []);
  const [game, setGame] = useState<GameId>(AVAILABLE[0]?.id ?? 'tictactoe');
  const [count, setCount] = useState(2);
  const [name, setName] = useState(user?.displayName ?? '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<CloudError | null>(null);

  const info = gameInfo(game);
  const players = info.players.includes(count) ? count : info.players[0];

  const host = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setProblem(null);
    try {
      const { code: made } = await rooms.create(game, players, name.trim());
      router.push(`/g/${made}`);
    } catch (err) {
      setProblem(toCloudError(err));
      setBusy(false);
    }
  };

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toLowerCase().replace(/^.*\/g\//, ''); // a pasted link works too
    if (clean) router.push(`/g/${clean}`);
  };

  return (
    <div className="max-w-2xl space-y-8">
      {!loading && data && data.length > 0 && (
        <section aria-labelledby="my-games" className="space-y-3">
          <h2 id="my-games" className="font-display text-lg font-extrabold">Your games</h2>
          <ul className="space-y-2">
            {data.map((r) => <RoomRow key={r.code} room={r} onChanged={reload} />)}
          </ul>
        </section>
      )}
      {error && !data && <ErrorNotice error={error} onRetry={reload} />}

      <section aria-labelledby="host-title">
        <form onSubmit={host}>
          <Panel className="space-y-5">
            <h2 id="host-title" className="font-display text-lg font-extrabold">Host a game</h2>
            <fieldset className="space-y-2">
              <legend className="mb-1 text-[13px] font-bold">Choose a game</legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {AVAILABLE.map((g) => (
                  <label key={g.id} className={`flex min-h-[64px] cursor-pointer flex-col gap-0.5 rounded-xl border-2 px-3.5 py-2.5 ${game === g.id ? 'border-pop-ink bg-[#FFF3C4] text-pop-ink' : 'border-border-strong bg-canvas'}`}>
                    <span className="flex items-center gap-2 text-[14px] font-extrabold">
                      <input type="radio" name="game" value={g.id} checked={game === g.id} onChange={() => setGame(g.id)} className="h-4 w-4" />
                      {g.title}
                    </span>
                    <span className="pl-6 text-[12.5px] font-semibold opacity-80">{g.blurb}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            {info.players.length > 1 && (
              <div className="space-y-1.5">
                <label htmlFor="player-count" className="block text-[13px] font-bold">How many players?</label>
                <select id="player-count" value={players} onChange={(e) => setCount(Number(e.target.value))} className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-canvas px-3 text-sm focus:border-accent focus:ring-2 focus:ring-accent-light">
                  {info.players.map((n) => <option key={n} value={n}>{n} players</option>)}
                </select>
              </div>
            )}
            <CountedField id="host-name" label="Your name in the game" value={name} onChange={setName} max={L.room_name_chars} hint="The other players will see this" />
            <ErrorNotice error={problem} />
            <PrimaryButton type="submit" busy={busy} disabled={name.trim() === ''}>Start a room</PrimaryButton>
            <p className="text-[12px] leading-relaxed text-text-muted">You can host one game at a time. You get a link to share; the game starts when you press Start.</p>
          </Panel>
        </form>
      </section>

      <section aria-labelledby="join-title">
        <form onSubmit={join}>
          <Panel className="space-y-3">
            <h2 id="join-title" className="font-display text-lg font-extrabold">Join with a code</h2>
            <div className="flex gap-2">
              <input aria-label="Game code or link" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Paste a code or link" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-border-subtle bg-canvas px-3.5 font-mono text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent-light" />
              <SecondaryButton type="submit" disabled={code.trim() === ''}>Join</SecondaryButton>
            </div>
          </Panel>
        </form>
      </section>
    </div>
  );
}

function RoomRow({ room, onChanged }: { room: MyRoom; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CloudError | null>(null);
  return (
    <li>
      <Panel className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto font-extrabold">{gameInfo(room.game).title}</span>
          <Badge tone={room.status === 'playing' ? 'mint' : room.status === 'finished' ? 'coral' : 'plain'}>{room.status === 'waiting' ? 'Waiting' : room.status === 'playing' ? 'In play' : 'Finished'}</Badge>
          <Badge>{room.players} {room.players === 1 ? 'player' : 'players'}</Badge>
          {room.is_host && <Badge>You host</Badge>}
        </div>
        <ErrorNotice error={error} />
        <div className="flex flex-wrap gap-2">
          <Link href={`/g/${room.code}`} className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-pop-ink bg-pop-sun px-4 text-[13px] font-extrabold text-pop-ink shadow-toon-sm focus-ring dark:border-black">{room.status === 'finished' ? 'See the result' : 'Open'}</Link>
          {room.is_host && (
            <SecondaryButton danger disabled={busy} onClick={async () => { setBusy(true); try { await rooms.remove(room.code); await onChanged(); } catch (err) { setError(toCloudError(err)); } finally { setBusy(false); } }}>Delete</SecondaryButton>
          )}
        </div>
      </Panel>
    </li>
  );
}
