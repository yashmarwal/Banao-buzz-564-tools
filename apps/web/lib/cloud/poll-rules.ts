import { CLOUD_LIMITS as L } from './limits';

/**
 * The same checks the database makes for a new poll, so a person is told what to fix before sending. The database
 * still decides; scripts/test-phase23-cloud-app.mjs runs both on the same inputs. Returns a sentence, or null.
 */
export function checkPollDraft(question: string, options: string[]): string | null {
  const q = question.trim();
  if (q === '' || q.length > L.poll_question_chars) return `Write the poll question, up to ${L.poll_question_chars} characters.`;
  if (options.length < L.poll_options_min || options.length > L.poll_options_max) return `A poll needs ${L.poll_options_min} to ${L.poll_options_max} options.`;
  const seen = new Set<string>();
  for (let i = 0; i < options.length; i++) {
    const o = options[i].trim();
    if (o === '') return `Option ${i + 1} is empty.`;
    if (o.length > L.poll_option_chars) return `Option ${i + 1} is longer than ${L.poll_option_chars} characters.`;
    if (seen.has(o.toLowerCase())) return `Option ${i + 1} is the same as another option.`;
    seen.add(o.toLowerCase());
  }
  return null;
}

/** Whole-number percentage of a total (0 when there are no votes yet). */
export function percentOf(count: number, total: number): number {
  return total <= 0 ? 0 : Math.round((count / total) * 100);
}
