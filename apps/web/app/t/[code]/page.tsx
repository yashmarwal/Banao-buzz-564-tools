import { TripRoom } from '@/components/cloud/trips/TripRoom';

export const metadata = { title: 'Trip — Banao Buzz', robots: { index: false, follow: false } };

export default function TripRoute() {
  return <TripRoom />;
}
