import { callCloud } from './rpc';

export { checkPollDraft, percentOf } from './poll-rules';

export interface PollResults { counts: number[]; total: number }
export interface PollView {
  id: string; question: string; options: string[]; status: 'open' | 'closed'; is_owner: boolean; expires_at: string;
  my_vote: number | null; results: PollResults | null;
}
export interface MyPoll {
  id: string; question: string; status: 'open' | 'closed'; created_at: string; expires_at: string; option_count: number; total_votes: number;
}

export const polls = {
  create: (question: string, options: string[]) => callCloud<{ id: string }>('create_poll', { p_question: question, p_options: options }),
  get: (id: string) => callCloud<PollView>('get_poll', { p_id: id }),
  vote: (id: string, option: number) => callCloud<PollView>('vote', { p_id: id, p_option: option }),
  setClosed: (id: string, closed: boolean) => callCloud<{ ok: true }>('close_poll', { p_id: id, p_closed: closed }),
  remove: (id: string) => callCloud<{ ok: true }>('delete_poll', { p_id: id }),
  mine: () => callCloud<MyPoll[]>('my_polls')
};
