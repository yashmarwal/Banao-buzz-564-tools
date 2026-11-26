import { ShareHub } from '@/components/cloud/ShareHub';

export const metadata = {
  title: 'Share & Play — Banao Buzz',
  description: 'Forms, polls, a one-page website, trip plans and games to play with friends. Free, and deleted automatically.',
  // A sign-in screen for tools that work on private things, not a page to find in search.
  robots: { index: false, follow: true }
};

export default function SharePage() {
  return <ShareHub />;
}
