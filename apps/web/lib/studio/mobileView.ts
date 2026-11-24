/**
 * On a phone only one pane is visible at a time (Inputs or Result). Where to look after a run finishes.
 * Import-free so it is unit-tested directly with node:test.
 */

export type MobileView = 'input' | 'result';

export function nextViewAfterRun(outcome: { hadOutput: boolean; hadError: boolean; hasFieldErrors: boolean }): MobileView {
  // A mistake in one field is shown beside that field, so stay on the inputs.
  if (outcome.hasFieldErrors) return 'input';
  // A result, or any other failure (the Result view explains what to do), is what the person is waiting for.
  if (outcome.hadOutput || outcome.hadError) return 'result';
  return 'input';
}
