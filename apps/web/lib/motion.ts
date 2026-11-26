/**
 * The app's motion language, in one place. Every animated component takes its timing from here, so the whole
 * product moves the same way: quick, springy, never in the way.
 */

/** Fast out, gentle landing: the default for things entering the screen. */
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** A small playful overshoot (badges, checks). Matches --ease-pop in globals.css. */
export const EASE_POP = [0.34, 1.56, 0.64, 1] as const;

/** Springs. `soft` for panels and layout, `pop` for small playful things (badges, checks), `snappy` for toggles. */
export const SPRING = {
  soft: { type: 'spring', stiffness: 380, damping: 32, mass: 0.9 },
  pop: { type: 'spring', stiffness: 520, damping: 22, mass: 0.7 },
  snappy: { type: 'spring', stiffness: 620, damping: 38 }
} as const;

/** Durations in seconds. */
export const DURATION = { fast: 0.16, base: 0.26, slow: 0.42 } as const;

/** A card or row entering: rises a little, fades in. */
export const riseIn = {
  hidden: { opacity: 0, y: 12, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: DURATION.base, ease: EASE_OUT } },
  exit: { opacity: 0, scale: 0.9, transition: { duration: DURATION.fast } }
} as const;

/** Parent variant that makes its children enter one after another. */
export const stagger = (gap = 0.045, delay = 0.06) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } }
});

/** Slides a panel in from the side it belongs to. */
export const slideIn = (from: 'left' | 'right') => ({
  hidden: { opacity: 0, x: from === 'left' ? -24 : 24 },
  show: { opacity: 1, x: 0, transition: { duration: DURATION.base, ease: EASE_OUT } },
  exit: { opacity: 0, x: from === 'left' ? -24 : 24, transition: { duration: DURATION.fast } }
});

/** A press: shrinks a touch while held. Spread onto an `m.button`. */
export const press = { whileTap: { scale: 0.96 }, transition: SPRING.snappy } as const;
