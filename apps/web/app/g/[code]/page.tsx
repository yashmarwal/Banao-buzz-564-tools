import { GameRoomPage } from '@/components/cloud/games/GameRoomPage';

export const metadata = { title: 'Game — Banao Buzz', robots: { index: false, follow: false } };

export default function GameRoute() {
  return <GameRoomPage />;
}
