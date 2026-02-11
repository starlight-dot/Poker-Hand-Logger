import { Header } from '@/components/layout/header';
import { TournamentList } from '@/components/tournament/tournament-list';

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col bg-slate-50">
      <Header title="포커 핸드 로거" />
      <TournamentList />
    </main>
  );
}
