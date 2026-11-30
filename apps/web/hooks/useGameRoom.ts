'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { rooms, type RoomView } from '@/lib/cloud/games/api';
import { ENGINES } from '@/lib/cloud/games/registry';
import { GameSession } from '@/lib/cloud/games/session';
import type { Outcome } from '@/lib/cloud/games/types';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { cuesFor, playCue, turnCameToMe, unlockFeedback, vibrateTurn } from '@/lib/cloud/games/feedback';
import { useCloudQuery } from './useCloudQuery';

const MOVE_POLL_MS = 1500;
const OVER_POLL_MS = 3000;
const LOBBY_POLL_MS = 2000;

/**
 * One player's connection to one game room. The lobby is read every couple of seconds while people are joining; once
 * the game is on, the log is read every second or so (only while the tab is visible) and replayed through the game's
 * rules. Every action is "send the next entry, then read the log", so what is on screen is always what the rules say
 * about the log, never a guess.
 */
export function useGameRoom(code: string) {
  const [pollMs, setPollMs] = useState<number | undefined>(LOBBY_POLL_MS);
  const roomQ = useCloudQuery(() => rooms.get(code), [code], { pollMs });
  const room: RoomView | null = roomQ.data;

  // Poll the lobby only while people can still be joining.
  useEffect(() => {
    setPollMs(!room || room.status === 'waiting' ? LOBBY_POLL_MS : undefined);
  }, [room?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const sessionRef = useRef<GameSession<any> | null>(null);
  const [version, setVersion] = useState(0);
  const [serverStatus, setServerStatus] = useState<RoomView['status'] | null>(null);
  // The seats of the players in the room right now, as the last read of the log said.
  const [present, setPresent] = useState<number[]>([]);
  // The seats that have left the game being played, in the order the log says. A rematch clears them.
  const [leftSeats, setLeftSeats] = useState<number[]>([]);
  const leftRef = useRef<Set<number>>(new Set());
  // For each seat we have asked to be written out, the entry number we asked with (one ask per entry).
  const leaveAsked = useRef<Map<number, number>>(new Map());
  const [pollError, setPollError] = useState<CloudError | null>(null);
  const [actionError, setActionError] = useState<CloudError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inflight = useRef(false);
  const again = useRef(false);
  // The number of the game (its start entry) whose end has been sent to the server. Each game in a room sends its own.
  const endedGame = useRef<number | null>(null);
  // What the sound and the buzz compare against. Silent until the first read, so joining a game in progress is quiet.
  const announce = useRef<{ ready: boolean; turn: number | null; done: boolean }>({ ready: false, turn: null, done: false });

  const inGame = Boolean(room && room.my_seat !== null && room.status !== 'waiting');
  const players = room?.players.length ?? 0;

  // A different room or a different number of players is a different game.
  useEffect(() => {
    sessionRef.current = null;
    endedGame.current = null;
    announce.current = { ready: false, turn: null, done: false };
    leftRef.current = new Set();
    leaveAsked.current = new Map();
    setLeftSeats([]);
    setVersion((v) => v + 1);
  }, [code, room?.game, players, inGame]);

  // The room's own status is read once in a while; when the log says a rematch has started (or a game has ended) and the
  // room says otherwise, read the room again so the screens agree.
  useEffect(() => {
    if (serverStatus && room && serverStatus !== room.status) void roomQ.reload();
  }, [serverStatus, room?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMoves = useCallback(async (): Promise<void> => {
    if (!room || !inGame) return;
    if (inflight.current) { again.current = true; return; } // ask again straight after, so nothing is missed
    inflight.current = true;
    try {
      do {
        again.current = false;
        const session = (sessionRef.current ??= new GameSession(ENGINES[room.game], players));
        const engine = ENGINES[room.game];
        const before = session.lastSeq;
        const result = await rooms.moves(code, before);
        session.ingest(result.moves);
        setServerStatus(result.status);
        setPresent(result.present);
        setPollError(null);
        setVersion((v) => v + 1);
        const outcome: Outcome = engine.outcome(session.state);
        const turn = engine.turn(session.state);
        // Sound and buzz for what is new. The first read only remembers where things are.
        const a = announce.current;
        if (a.ready) {
          const fresh = result.moves.filter((m) => m.seq > before && m.seq <= session.lastSeq);
          const mine = room.my_seat ?? -1;
          const ended = !a.done && outcome.done ? { winner: outcome.winner, draw: outcome.draw } : null;
          const last = (session.state as { last?: { jump?: string | null; captured?: number } | null }).last ?? null;
          cuesFor(room.game, fresh, last, ended, mine).forEach(playCue);
          if (turnCameToMe(a.turn, turn, mine, outcome.done)) {
            vibrateTurn();
            playCue('turn');
          }
        }
        announce.current = { ready: true, turn, done: outcome.done };

        // Who has left: each leave in the log takes that seat out. The first read stays silent, as above.
        const leftBefore = leftRef.current.size;
        for (const m of result.moves) {
          if (m.kind === 'start') leftRef.current.clear();
          if (m.kind === 'leave' && m.seat !== null) {
            leftRef.current.add(m.seat);
            if (a.ready && m.seq > before) {
              const who = room.players.find((p) => p.seat === m.seat)?.name ?? 'Someone';
              setNotice(`${who} has left the game. Their pieces are taken off the board.`);
            }
          }
        }
        if (leftRef.current.size !== leftBefore || result.moves.some((m) => m.kind === 'start')) setLeftSeats([...leftRef.current]);

        // Someone who has been away too long is written out of the game, so the others carry on. One ask per entry; the
        // server refuses it if the person has come back, and only one of the people still here gets the entry in.
        if (result.status === 'playing' && !outcome.done && room.my_seat !== null) {
          for (const p of room.players) {
            if (p.seat === room.my_seat || result.present.includes(p.seat) || leftRef.current.has(p.seat)) continue;
            if (leaveAsked.current.get(p.seat) === session.lastSeq) continue;
            leaveAsked.current.set(p.seat, session.lastSeq);
            rooms.leaveGame(code, session.lastSeq + 1, p.seat).catch(() => { /* they came back, or someone else wrote it first */ });
          }
        }
        // When the rules say this game is over, tell the server once so the room can be played again (or closed).
        if (outcome.done && result.status === 'playing' && session.startSeq !== null && endedGame.current !== session.startSeq) {
          endedGame.current = session.startSeq;
          rooms.submit(code, session.lastSeq + 1, 'end', { winner: outcome.winner }).catch(() => { /* someone else closed it first */ });
        }
      } while (again.current);
    } catch (err) {
      setPollError(toCloudError(err));
    } finally {
      inflight.current = false;
    }
  }, [code, room, inGame, players]);

  const finished = serverStatus === 'finished' || room?.status === 'finished';
  const gameOver = Boolean(sessionRef.current && ENGINES[room?.game ?? 'tictactoe'].outcome(sessionRef.current.state).done);

  useEffect(() => {
    if (!inGame) return;
    void fetchMoves();
    // Once the game is over, keep looking, more slowly: someone may start a rematch in this room, and it shows up in the log.
    const every = finished && gameOver ? OVER_POLL_MS : MOVE_POLL_MS;
    const tick = () => { if (document.visibilityState === 'visible') void fetchMoves(); };
    const timer = setInterval(tick, every);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [inGame, fetchMoves, finished, gameOver]);

  /** Send the next entry (a move, a resignation, a draw offer...), then read the log. */
  const act = useCallback(async (kind: 'move' | 'resign' | 'offer_draw' | 'accept_draw', payload: Record<string, unknown> = {}) => {
    const session = sessionRef.current;
    if (!session || busy) return;
    unlockFeedback(); // a press: from now on the game may make sound
    setBusy(true); setActionError(null); setNotice(null);
    try {
      await rooms.submit(code, session.lastSeq + 1, kind, payload);
      await fetchMoves();
    } catch (err) {
      const e = toCloudError(err);
      if (e.code === 'bad_seq') { await fetchMoves(); setNotice('The game moved on while you were choosing. Look at the board and try again.'); }
      else setActionError(e);
    } finally {
      setBusy(false);
    }
  }, [code, busy, fetchMoves]);

  /** Play again in this room: the finished game stays in the log, and a new game starts from an empty board. */
  const restart = useCallback(async () => {
    if (busy) return;
    setBusy(true); setActionError(null); setNotice(null);
    try {
      roomQ.setData(await rooms.restart(code));
      await fetchMoves();
    } catch (err) {
      setActionError(toCloudError(err));
    } finally {
      setBusy(false);
    }
  }, [code, busy, fetchMoves, roomQ.setData]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Ask the server to roll the die for this player. */
  const roll = useCallback(async () => {
    const session = sessionRef.current;
    if (!session || busy) return;
    unlockFeedback();
    setBusy(true); setActionError(null); setNotice(null);
    try {
      await rooms.roll(code, session.lastSeq + 1);
      await fetchMoves();
    } catch (err) {
      const e = toCloudError(err);
      if (e.code === 'bad_seq') { await fetchMoves(); setNotice('The game moved on while you were choosing. Look at the board and try again.'); }
      else setActionError(e);
    } finally {
      setBusy(false);
    }
  }, [code, busy, fetchMoves]);

  return {
    room, loading: roomQ.loading, error: roomQ.error, reloadRoom: roomQ.reload, setRoom: roomQ.setData,
    session: sessionRef.current, version, serverStatus, present, leftSeats, pollError, actionError, notice, busy, act, roll, restart
  };
}
