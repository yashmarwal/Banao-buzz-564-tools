import { callCloud } from './rpc';
import type { FormQuestion } from './form-rules';

export { checkFormDraft, checkAnswers } from './form-rules';
export type { FormQuestion, QuestionKind } from './form-rules';

export interface MyForm {
  id: string; title: string; status: 'open' | 'closed'; created_at: string; expires_at: string;
  question_count: number; answer_count: number;
}
export interface FormView {
  id: string; title: string; questions: FormQuestion[]; status: 'open' | 'closed'; is_owner: boolean;
  expires_at: string; answered: boolean; answer_count?: number;
}
export interface FormAnswers {
  id: string; title: string; questions: FormQuestion[]; status: 'open' | 'closed'; expires_at: string;
  answers: { n: number; at: string; a: string[] }[];
}

export const forms = {
  create: (title: string, questions: FormQuestion[]) => callCloud<{ id: string }>('create_form', { p_title: title, p_questions: questions }),
  get: (id: string) => callCloud<FormView>('get_form', { p_id: id }),
  submit: (id: string, answers: string[]) => callCloud<{ ok: true }>('submit_form_answers', { p_id: id, p_answers: answers }),
  answers: (id: string) => callCloud<FormAnswers>('get_form_answers', { p_id: id }),
  setClosed: (id: string, closed: boolean) => callCloud<{ ok: true }>('close_form', { p_id: id, p_closed: closed }),
  remove: (id: string) => callCloud<{ ok: true }>('delete_form', { p_id: id }),
  mine: () => callCloud<MyForm[]>('my_forms')
};
