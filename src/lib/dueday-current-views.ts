import { useLocation } from '@tanstack/react-router';
import type { DuedayView } from './dueday-contract';

export type ReadTarget = { view: DuedayView; id?: string };
export function currentReadTargets(path: string, board?: string): ReadTarget[] {
  if (path.startsWith('/approvals/')) return [{ view: 'draft', id: decodeURIComponent(path.slice('/approvals/'.length)) }];
  if (path.startsWith('/buyers/')) return [{ view: 'buyer', id: decodeURIComponent(path.slice('/buyers/'.length)) }];
  if (path === '/needs-attention') return [{ view: 'invoices' }, { view: 'exceptions' }];
  if (path === '/dashboards') {
    if (board === 'pipeline') return [{ view: 'summary' }, { view: 'approvals' }];
    if (board === 'buyers') return [{ view: 'buyers' }];
    if (board === 'exceptions') return [{ view: 'exceptions' }];
    return [{ view: 'summary' }];
  }
  const views: Record<string, DuedayView> = { '/today': 'summary', '/approvals': 'approvals', '/invoices': 'invoices', '/buyers': 'buyers', '/audit': 'activity' };
  const view = views[path];
  return view ? [{ view }] : [];
}
export function useCurrentReadTargets() {
  const location = useLocation();
  const search = location.search as Record<string, unknown>;
  return currentReadTargets(location.pathname, typeof search['board'] === 'string' ? search['board'] : undefined);
}