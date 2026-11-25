import { PollVote } from '@/components/cloud/polls/PollVote';

export const metadata = { title: 'Poll — Banao Buzz', robots: { index: false, follow: false } };

export default function VotePage() {
  return <PollVote />;
}
