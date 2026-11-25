import { CLOUD_LIMITS as L, wordCount } from './limits';

export type QuestionKind = 'short' | 'long';
export interface FormQuestion { q: string; kind: QuestionKind }

/**
 * The same checks the database makes, so a person is told what to fix before sending. The database still decides:
 * scripts/test-phase23-cloud-app.mjs runs both on the same inputs and fails if they ever disagree.
 * Returns a sentence, or null when everything is fine.
 */
export function checkFormDraft(title: string, questions: FormQuestion[]): string | null {
  const t = title.trim();
  if (t.length < 1 || t.length > L.form_title_chars) return `Give the form a title of up to ${L.form_title_chars} characters.`;
  if (questions.length < 1 || questions.length > L.form_questions) return `A form needs 1 to ${L.form_questions} questions.`;
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i].q.trim();
    if (q === '') return `Question ${i + 1} is empty.`;
    if (q.length > L.form_question_chars) return `Question ${i + 1} is longer than ${L.form_question_chars} characters.`;
  }
  return null;
}

export function checkAnswers(questions: FormQuestion[], answers: string[]): string | null {
  if (answers.length !== questions.length) return 'Please answer every question.';
  for (let i = 0; i < questions.length; i++) {
    const a = answers[i].trim();
    if (a === '') return `Please answer question ${i + 1}.`;
    if (questions[i].kind === 'short' && a.length > L.form_short_chars) return `Answer ${i + 1} is longer than ${L.form_short_chars} characters.`;
    if (questions[i].kind === 'long' && (a.length > L.form_long_chars || wordCount(a) > L.form_long_words)) {
      return `Answer ${i + 1} is longer than ${L.form_long_words} words.`;
    }
  }
  return null;
}
