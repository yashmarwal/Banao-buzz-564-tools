import { callCloud } from './rpc';

/** The exact words the database wants before it will delete an account. */
export const DELETE_PHRASE = 'delete my account';

export const account = {
  /** Erases the signed-in person completely: profile, star, landing page and everything they made or joined. */
  deleteMine: () => callCloud<{ ok: true }>('delete_my_account', { p_confirm: DELETE_PHRASE })
};
