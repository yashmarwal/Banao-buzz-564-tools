import type { Outcome } from '@/lib/cloud/games/types';

export type ActKind = 'move' | 'resign' | 'offer_draw' | 'accept_draw';

/** What every game board is given. `canAct` is true when it is this player's turn in a game still going. */
export interface BoardProps<S> {
  state: S;
  /** This player's seat. */
  seat: number;
  /** Everyone's names, by seat. */
  names: string[];
  outcome: Outcome;
  canAct: boolean;
  busy: boolean;
  act: (kind: ActKind, payload?: Record<string, unknown>) => void;
  roll: () => void;
}
