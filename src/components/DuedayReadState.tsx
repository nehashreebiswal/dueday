import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { getDuedaySnapshot, getDuedayServerSnapshot, subscribeDueday } from '@/lib/dueday-api';
import { ApiError } from './ApiError';
import { Button } from './ui/button';
import { RefreshCw } from 'lucide-react';
import { DueDayLogo } from './Brand';
import { Skeleton } from './ui/skeleton';
export function DuedayReadState({ pending, error, hasData, note, retry, children }: { pending: boolean; error: Error | null; hasData: boolean; note?: string | null; retry: () => unknown; children: ReactNode }) {
  const { progress: request } = useSyncExternalStore(subscribeDueday, getDuedaySnapshot, getDuedayServerSnapshot);
  const progress = request?.key.startsWith('["read",') ? request : null;
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    setElapsed(0);
    if (!progress) return;
    const age = Date.now() - progress.startedAt;
    setElapsed(age);
    const early = setTimeout(() => setElapsed(3_000), Math.max(0, 3_000 - age));
    const late = setTimeout(() => setElapsed(25_000), Math.max(0, 25_000 - age));
    return () => { clearTimeout(early); clearTimeout(late); };
  }, [progress?.startedAt]);
  const message = progress && progress.attempt > 1 ? `Google Sheets is busy. Trying again (${progress.attempt} of 3)…` : elapsed >= 25_000 ? 'Still working. Google can be slow; please wait.' : elapsed >= 3_000 ? 'Reading the latest figures from Google Sheets… this can take up to 20 seconds.' : 'Checking DueDay…';
  return <>{pending && !hasData && <div role="status" className="space-y-3"><p className="text-sm text-muted-foreground">{message}</p><div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-24 rounded-2xl" /></div><Skeleton className="h-40 rounded-2xl" /></div>}{hasData && progress && <div role="status" className="space-y-2"><div className="h-0.5 overflow-hidden bg-muted"><div className="h-full w-full bg-primary motion-safe:animate-pulse" /></div><p className="text-xs text-muted-foreground">Updating…{progress.attempt > 1 ? ` ${message}` : ''}</p></div>}{error && <div className="space-y-3"><ApiError message={error.message} />{note && <p className="text-xs text-amber-foreground">{note}</p>}{!hasData && <Button variant="outline" disabled={!!progress} onClick={() => retry()}><RefreshCw />Try again</Button>}</div>}{hasData && children}</>;
}
export function EmptyState({ children }: { children: ReactNode }) { return <div className="flex items-center gap-3 py-8 text-sm text-muted-foreground"><DueDayLogo size={24} muted className="shrink-0" /><p>{children}</p></div>; }
export function Fact({ label, value, peach = false }: { label: string; value: ReactNode; peach?: boolean }) { return <div className={`min-w-0 rounded-lg p-4 ${peach ? 'bg-peach text-peach-foreground' : 'bg-card shadow-card'}`}><p className="text-xs text-muted-foreground">{label}</p><div className="num mt-2 break-words font-semibold">{value ?? '—'}</div></div>; }
