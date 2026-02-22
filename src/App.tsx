import { HistoricalDatesBlock } from './components/HistoricalDatesBlock';
import { periodsData } from './components/periodsData';

export function App() {
  return (
    <main className="page">
      <HistoricalDatesBlock
        title="Исторические даты"
        periods={periodsData}
        initialPeriodId={6}
      />
    </main>
  );
}
