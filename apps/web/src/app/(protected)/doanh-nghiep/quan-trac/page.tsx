import type { Metadata } from 'next';

import { MonitoringResults } from '@/features/monitoring-results';

export const metadata: Metadata = { title: 'Kết quả quan trắc' };

export default function BusinessMonitoringResultsPage() {
  return <MonitoringResults />;
}
