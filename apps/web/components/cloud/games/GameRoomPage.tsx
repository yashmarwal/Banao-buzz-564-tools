'use client';

import React, { useEffect, useState } from 'react';
import { feedbackOn, onFeedbackChange, setFeedbackOn, unlockFeedback } from '@/lib/cloud/games/feedback';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Crown, LogIn, Play, Trash2, Users, Volume2, VolumeX } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { gameInfo, ENGINES, SEAT_COLOURS, seatColour } from '@/lib/cloud/games/registry';
import { rooms, type RoomView } from '@/lib/cloud/games/api';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { useGameRoom } from '@/hooks/useGameRoom';
import { Disclosure } from '@/components/ui/Disclosure';
import { CloudGate, CloudShell } from '../CloudShell';
import { Badge, CopyLink, CountedField, ErrorNotice, Panel, PrimaryButton, SecondaryButton } from '../ui';
import { BOARDS } from './boards';

export function GameRoomPage() {
  const { code } = useParams<{ code: string }>();
  return (
    <CloudShell title="Game" back={{ href: '/share/games', label: 'Games' }}>
      <CloudGate><Inner code={String(code).toLowerCase()} /></CloudGate>
    </CloudShell>
  );
}

const roomLink = (code: string) => `${typeof window === 'undefined' ? '' : window.location.origin}/g/${code}`;

function Inner({ code }: { code: string }) {
  const g = useGameRoom(code);
  const { room } = g;

  if (g.loading) return <div className="skeleton h-48 max-w-xl rounded-2xl" aria-busy="true" aria-label="Loading the game" />;
  if (!room) {
    // The server turns away anyone who is not in a game that has started, with the code "started".
    if (g.error?.code === 'started') return <StartedWithoutYou />;
    return <div className="max-w-xl"><ErrorNotice error={g.error} onRetry={g.reloadRoom} /></div>;
  }
  if (room.my_seat === null) return <JoinPanel room={room} onJoined={g.setRoom} />;
  if (room.status === 'waiting') return <Waiting room={room} onChanged={g.reloadRoom} />;
  return <Playing g={g} room={room} />;
}

function StartedWithoutYou() {
  return (
    <Panel tone="coral" role="status" className="max-w-xl space-y-3">
      <h2 className="font-display text-lg font-extrabold">This game has already started</h2>
      <p className="text-sm leading-relaxed">Nobody can join a game once it is under way. Ask the host to start a new one, or start your own.</p>
      <Link href="/share/games" className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-pop-ink bg-pop-sun px-4 text-[13px] font-extrabold text-pop-ink shadow-toon-sm dark:border-black">Back to games</Link>
    </Panel>
  );
}

function PlayerList({ room }: { room: RoomView }) {
  return (
    <ul className="space-y-2" aria-label="Players">
      {Array.from({ length: room.max_players }, (_, seat) => {
        const p = room.players.find((x) => x.seat === seat);
        return (
          <li key={seat} className="flex min-h-[44px] items-center gap-3 rounded-xl border-2 border-border-strong bg-canvas px-3 py-2 text-sm">
            <span className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-pop-ink dark:border-black" style={{ background: p ? SEAT_COLOURS[seat] : 'transparent' }} aria-hidden="true" />
            {p ? <span className="min-w-0 flex-1 truncate font-bold">{p.name}{seat === room.my_seat ? ' (you)' : ''}{seat === 0 ? ' · host' : ''}</span> : <span className="flex-1 font-semibold text-text-muted">Waiting for someone to join…</span>}
          </li>
        );
      })}
    </ul>
  );
}

function RulesBox({ game }: { game: RoomView['game'] }) {
  const info = gameInfo(game);
  return (
    <Disclosure className="rounded-xl border-2 border-border-strong bg-canvas px-3.5 py-2.5" summaryClassName="min-h-[40px] text-[13px] font-extrabold" summary="How to play">
      <ul className="list-disc space-y-1.5 pb-2 pl-5 pt-2 text-[13px] leading-relaxed text-text-secondary">
        {info.rules.map((rule) => <li key={rule}>{rule}</li>)}
      </ul>
    </Disclosure>
  );
}

function JoinPanel({ room, onJoined }: { room: RoomView; onJoined: (room: RoomView) => void }) {
  const { user } = useAuth();
  const [name, setName] = useState(user?.displayName ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CloudError | null>(null);
  const info = gameInfo(room.game);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { onJoined(await rooms.join(room.code, name.trim())); } catch (err) { setError(toCloudError(err)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={join} className="max-w-xl">
      <Panel className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-extrabold">Join a game of {info.title}</h2>
          <p className="mt-1 text-sm text-text-secondary">{room.players.length} of {room.max_players} players are here: {room.players.map((p) => p.name).join(', ')}.</p>
        </div>
        <CountedField id="join-name" label="Your name in this game" value={name} onChange={setName} max={L.room_name_chars} hint="The other players will see this" />
        <ErrorNotice error={error} />
        <PrimaryButton type="submit" busy={busy} disabled={name.trim() === ''}><LogIn className="h-4 w-4" aria-hidden="true" /> Join the game</PrimaryButton>
        <RulesBox game={room.game} />
      </Panel>
    </form>
  );
}

function Waiting({ room, onChanged }: { room: RoomView; onChanged: () => Promise<void> }) {
  const router = useRouter();
  const info = gameInfo(room.game);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<CloudError | null>(null);
  const run = async (action: () => Promise<unknown>, then?: () => void) => {
    setBusy(true); setError(null);
    try { await action(); then ? then() : await onChanged(); } catch (err) { setError(toCloudError(err)); } finally { setBusy(false); }
  };
  const enough = room.players.length >= L.room_min_players;

  return (
    <div className="max-w-xl space-y-4">
      <Panel className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-display text-xl font-extrabold">{info.title}</h2>
          <Badge><Users className="mr-1 h-3.5 w-3.5" aria-hidden="true" />{room.players.length} of {room.max_players}</Badge>
        </div>
        <div className="rounded-xl border-2 border-dashed border-border-strong bg-canvas p-3 text-center">
          <p className="text-[12px] font-bold uppercase tracking-wide text-text-muted">Game code</p>
          <p className="font-mono text-3xl font-extrabold tracking-[0.25em]" aria-label={`Game code ${room.code.split('').join(' ')}`}>{room.code.toUpperCase()}</p>
        </div>
        <CopyLink url={roomLink(room.code)} label="Copy invite link" />
        <PlayerList room={room} />
        <ErrorNotice error={error} />
        {room.is_host ? (
          confirming ? (
            <div role="alertdialog" aria-label="Delete this game" className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3">
              <p className="mr-auto text-[13px] font-bold">Delete this game? Everyone is sent away.</p>
              <SecondaryButton danger disabled={busy} onClick={() => run(() => rooms.remove(room.code), () => router.push('/share/games'))}>Yes, delete it</SecondaryButton>
              <SecondaryButton onClick={() => setConfirming(false)}>Keep it</SecondaryButton>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <PrimaryButton busy={busy} disabled={!enough} onClick={() => run(() => rooms.start(room.code))}><Play className="h-4 w-4" aria-hidden="true" /> Start the game</PrimaryButton>
              <SecondaryButton danger onClick={() => setConfirming(true)}><Trash2 className="h-4 w-4" aria-hidden="true" /> Delete</SecondaryButton>
              {!enough && <span className="text-[12.5px] font-semibold text-text-muted">Waiting for at least one more player.</span>}
            </div>
          )
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="mr-auto text-[13px] font-semibold text-text-secondary" role="status">Waiting for the host to start the game…</p>
            <SecondaryButton disabled={busy} onClick={() => run(() => rooms.leave(room.code), () => router.push('/share/games'))}>Leave</SecondaryButton>
          </div>
        )}
        <RulesBox game={room.game} />
      </Panel>
      <p className="text-[12px] leading-relaxed text-text-muted">The game is deleted automatically a day after the last move.</p>
    </div>
  );
}

function Playing({ g, room }: { g: ReturnType<typeof useGameRoom>; room: RoomView }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  // Sound and buzz: on by default, remembered on this device. The first tap on the game unlocks sound for the browser.
  const [feedback, setFeedback] = useState(true);
  useEffect(() => {
    setFeedback(feedbackOn());
    const off = onFeedbackChange(setFeedback);
    const unlock = () => unlockFeedback();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => { off(); window.removeEventListener('pointerdown', unlock); };
  }, []);
  const info = gameInfo(room.game);
  const engine = ENGINES[room.game];
  const Board = BOARDS[room.game];
  const session = g.session;
  const seat = room.my_seat!;

  if (!Board) return <ErrorNotice error={new CloudError('unavailable')} />;
  if (!session) return <div className="skeleton h-72 max-w-xl rounded-2xl" aria-busy="true" aria-label="Loading the game" />;

  const state = session.state;
  const outcome = engine.outcome(state);
  const turnSeat = engine.turn(state);
  const names = room.players.map((p) => p.name);
  const myTurn = !outcome.done && turnSeat === seat;
  // Who is still here: seated, seen recently, and not left the game. The room says who is here, from the last read.
  const leftSet = new Set(g.leftSeats);
  const stillHere = room.players.filter((p) => g.present.includes(p.seat) && !leftSet.has(p.seat));
  const away = room.players.filter((p) => !stillHere.includes(p) && !leftSet.has(p.seat));
  const iLeft = leftSet.has(seat);
  const ended = room.status === 'finished' && !outcome.done; // everyone left before the game was decided

  let status: string;
  if (outcome.done) {
    status = outcome.draw ? `It is a draw${outcome.reason ? ` (${outcome.reason})` : ''}.` : outcome.winner === seat ? `You won!${outcome.reason ? ` (${outcome.reason})` : ''}` : `${names[outcome.winner!]} won${outcome.reason ? ` (${outcome.reason})` : ''}.`;
  } else if (ended) {
    status = 'Everyone has left this game, so it has ended.';
  } else if (iLeft) {
    status = 'You have left this game.';
  } else {
    status = myTurn ? 'Your turn' : `Waiting for ${names[turnSeat ?? 0] ?? 'the other player'}…`;
  }

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-display text-xl font-extrabold">{info.title}</h2>
        <Badge>Code {room.code.toUpperCase()}</Badge>
        <button
          type="button"
          aria-pressed={feedback}
          onClick={() => setFeedbackOn(!feedback)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-2 border-border-strong bg-canvas px-3 text-[12px] font-bold text-text-secondary focus-ring"
        >
          {feedback ? <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> : <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
          Sound and buzz {feedback ? 'on' : 'off'}
        </button>
      </div>

      <ul className="flex flex-wrap gap-2" aria-label="Players">
        {room.players.map((p) => {
          const active = !outcome.done && turnSeat === p.seat;
          return (
            <li key={p.seat} aria-current={active ? 'true' : undefined} className={`flex min-h-[40px] items-center gap-2 rounded-full border-2 px-3 py-1 text-[13px] font-bold ${active ? 'border-pop-ink bg-[#FFF3C4] text-pop-ink' : 'border-border-strong bg-canvas'}`}>
              <span className="h-3 w-3 rounded-full border-2 border-pop-ink dark:border-black" style={{ background: seatColour(room.game, room.players.length, p.seat) }} aria-hidden="true" />
              {p.name}{p.seat === seat ? ' (you)' : ''}
              {room.game === 'tictactoe' ? <span className="text-text-muted">· {p.seat === 0 ? 'X' : 'O'}</span> : null}
              {room.game === 'chess' ? <span className="text-text-muted">· {p.seat === 0 ? 'White' : 'Black'}</span> : null}
              {leftSet.has(p.seat) ? <span className="text-pop-coral">· left</span> : (state as any).out?.[p.seat] ? <span className="text-text-muted">· resigned</span> : null}
            </li>
          );
        })}
      </ul>

      <p role="status" aria-live="polite" className={`rounded-xl border-2 px-3.5 py-2.5 text-[14px] font-extrabold ${outcome.done ? (outcome.winner === seat ? 'win-pop border-pop-ink bg-[#E9FBF3]' : 'border-pop-ink bg-[#FFF3C4] text-pop-ink') : myTurn ? 'border-pop-ink bg-[#FFF3C4] text-pop-ink' : 'border-border-strong bg-canvas'}`}>{status}</p>

      {g.pollError && g.pollError.code === 'network' && <p role="status" className="text-[12.5px] font-semibold text-pop-coral">Connection trouble. Trying again…</p>}
      {g.notice && <p role="status" className="text-[13px] font-bold text-text-primary">{g.notice}</p>}
      <ErrorNotice error={g.actionError} />

      <Board state={state} seat={seat} names={names} outcome={outcome} canAct={myTurn} busy={g.busy} act={g.act} roll={g.roll} />

      <div className="flex flex-wrap items-center gap-3 pt-1">
        {outcome.done ? (
          <>
            {stillHere.length >= 2 ? (
              <PrimaryButton busy={g.busy} onClick={() => g.restart()}><Play className="h-4 w-4" aria-hidden="true" /> Play again</PrimaryButton>
            ) : (
              <p role="status" className="text-[13px] font-semibold text-text-secondary">Play again needs at least two people still in the room.</p>
            )}
            {stillHere.length >= 2 && away.length > 0 && (
              <p className="basis-full text-[12.5px] font-semibold text-text-muted">
                {away.map((p) => p.name).join(', ')} {away.length === 1 ? 'is' : 'are'} not here, so they will be taken out of the room when you play again.
              </p>
            )}
            <Link href="/share/games" className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-pop-ink bg-canvas px-4 text-[13px] font-extrabold text-pop-ink shadow-toon-sm focus-ring dark:border-black"><Crown className="mr-2 h-4 w-4" aria-hidden="true" /> Back to games</Link>
            {room.is_host && <SecondaryButton onClick={async () => { try { await rooms.remove(room.code); } catch { /* it will expire */ } router.push('/share/games'); }}>Delete this game</SecondaryButton>}
          </>
        ) : confirming ? (
          <div role="alertdialog" aria-label="Resign" className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3">
            <p className="text-[13px] font-bold">Resign this game?</p>
            <SecondaryButton danger onClick={() => { setConfirming(false); g.act('resign'); }}>Yes, resign</SecondaryButton>
            <SecondaryButton onClick={() => setConfirming(false)}>Keep playing</SecondaryButton>
          </div>
        ) : iLeft || ended ? null : (
          <SecondaryButton danger onClick={() => setConfirming(true)}>Resign</SecondaryButton>
        )}
      </div>
      <RulesBox game={room.game} />
    </div>
  );
}
