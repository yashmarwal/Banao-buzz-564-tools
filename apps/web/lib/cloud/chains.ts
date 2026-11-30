import { callCloud } from './rpc';
import type { ChainStep } from '@/lib/studio/chain';

/** A saved chain, as the account's own list has it. */
export interface SavedChain {
  id: string;
  name: string;
  steps: ChainStep[];
  updated_at: string;
}

/** Your chains, kept on your account (only you can see them). */
export const chains = {
  list: () => callCloud<SavedChain[]>('list_chains'),
  save: (id: string | null, name: string, steps: ChainStep[]) => callCloud<{ id: string }>('save_chain', { p_id: id, p_name: name, p_steps: steps }),
  remove: (id: string) => callCloud<{ ok: true }>('delete_chain', { p_id: id })
};
