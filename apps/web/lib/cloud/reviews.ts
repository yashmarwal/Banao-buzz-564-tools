import { callCloud } from './rpc';

/** One rating per account, from 1 to 5. Giving another one replaces the first, so it is never counted twice. */
export const reviews = {
  submit: (stars: number) => callCloud<{ ok: true; stars: number }>('submit_review', { p_stars: stars })
};
