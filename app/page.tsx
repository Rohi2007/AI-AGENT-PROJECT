import RudraStudioApp from '@/components/RudraStudioApp';
import { listStudioLedger } from '@/lib/studio-store';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const ledger = listStudioLedger();
  return <RudraStudioApp initialDeals={ledger.deals} initialCalendar={ledger.calendar} />;
}
