import { useIsFetching, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useSyncExternalStore } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { duedayQuery } from '@/lib/use-dueday';
import { useCurrentReadTargets } from '@/lib/dueday-current-views';
import { shellQuery } from "@/lib/shell-data";
import type { ApiMeta } from '@/lib/dueday-contract';
import { refreshNote } from "@/lib/use-dueday";
import { getDuedaySnapshot, getDuedayServerSnapshot, subscribeDueday } from '@/lib/dueday-api';
import { REFRESH_COOLDOWN_MS } from '@/lib/dueday-queue';

/** Thin bar shown on every screen that shows money. */
export function FiguresBar() {
  const { data, isError, dataUpdatedAt } = useQuery({ ...shellQuery, enabled: false });
  const client = useQueryClient();
  const { progress } = useSyncExternalStore(subscribeDueday, getDuedaySnapshot, getDuedayServerSnapshot);
  const deciding = progress?.key.startsWith('["decide",') === true;
  const targets = useCurrentReadTargets();
  const keys = targets.map(target => duedayQuery(target.view, target.id).queryKey);
  const loading = useIsFetching({ predicate: query => keys.some(key => JSON.stringify(key) === JSON.stringify(query.queryKey)) }) > 0;
  const [refreshing, setRefreshing] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  useEffect(() => { if (!cooldown) return; const timer = setTimeout(() => setCooldown(false), REFRESH_COOLDOWN_MS); return () => clearTimeout(timer); }, [cooldown]);
  const currentData = keys.map(key => client.getQueryData<{ meta?: ApiMeta }>(key)).find(reply => reply?.meta?.as_of_text);
  const meta = currentData?.meta ?? data?.meta;
  async function refresh() {
    if (loading || refreshing || cooldown || deciding) return;
    setRefreshing(true);
    try {
      for (const target of targets) {
        await client.invalidateQueries({ queryKey: duedayQuery(target.view, target.id).queryKey, exact: true, refetchType: 'none' });
        try { await client.fetchQuery(duedayQuery(target.view, target.id)); } catch { break; }
      }
    } finally { setRefreshing(false); setCooldown(true); }
  }
  return (
    <div className="border-b border-border bg-card px-4 py-1.5 text-xs text-muted-foreground md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{meta?.as_of_text ? `Figures as of ${meta.as_of_text}` : ''}{meta?.last_run_text ? ` · last run ${meta.last_run_text}` : ""}</span>
        {targets.length > 0 && <Button variant="ghost" size="sm" onClick={() => void refresh()} disabled={loading || refreshing || cooldown || deciding}><RefreshCw className={loading || refreshing ? 'motion-safe:animate-spin' : ''} />{cooldown ? 'Refreshed just now' : 'Refresh'}</Button>}
      </div>
      {isError && <div role="status" className="mt-1 text-amber-foreground">{refreshNote(dataUpdatedAt)}</div>}
    </div>
  );
}
