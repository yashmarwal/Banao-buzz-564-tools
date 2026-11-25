import { callCloud } from './rpc';

export { checkLandingDraft, normalizeSlug, normalizeWhatsapp, slugProblem } from './landing-rules';
export type { LandingDraft, LandingField } from './landing-rules';

/** What a visitor is shown (no account id, no dates). */
export interface PublicLanding {
  slug: string; name: string; tagline: string; description: string; image: string | null; email: string | null; whatsapp: string | null;
}
/** What the owner sees of their own page. */
export interface MyLanding extends PublicLanding { status: 'live' | 'hidden'; updated_at: string }

export interface SaveLanding {
  slug: string; name: string; tagline: string; description: string; email: string; whatsapp: string;
  /** Leave out to keep the current picture, null to remove it, a data URL to replace it. */
  image?: string | null;
}

export const landing = {
  slugFree: (slug: string) => callCloud<{ free: boolean; reason: 'invalid' | 'reserved' | 'taken' | null }>('landing_slug_free', { p_slug: slug }),
  save: (page: SaveLanding) => callCloud<MyLanding>('save_landing', { p: page }),
  mine: () => callCloud<MyLanding | null>('my_landing'),
  setLive: (live: boolean) => callCloud<{ ok: true }>('set_landing_live', { p_live: live }),
  remove: () => callCloud<{ ok: true }>('delete_landing')
};
