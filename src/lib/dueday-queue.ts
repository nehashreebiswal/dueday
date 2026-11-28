import type { DuedayResult } from './dueday-contract';

export type RequestProgress = { key: string; attempt: number; startedAt: number };
export type CallRecord = { view: string; httpStatus: number; code: string; attempts: number; responseTimeMs: number };
export const REFRESH_COOLDOWN_MS = 20_000;
export const UNCONFIRMED_DECISION_LOCK_MS = 60_000;
export const READ_DEFAULTS = {
  refetchOnWindowFocus: false, refetchOnReconnect: false, refetchInterval: false as const,
  refetchIntervalInBackground: false, staleTime: 300_000, gcTime: 1_800_000,
  refetchOnMount: true as const, retry: false as const,
};
export const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** The chain holds its slot during backoff too; writes are never replayed. */
export function createDuedayQueue(
  send: (op: string, payload: Record<string, unknown>) => Promise<DuedayResult>,
  pause = wait,
  random = Math.random,
  onProgress: (progress: RequestProgress | null) => void = () => {},
  onComplete: (record: CallRecord) => void = () => {},
) {
  let tail: Promise<unknown> = Promise.resolve();
  const requests = new Map<string, Promise<DuedayResult>>();
  return (op: string, payload: Record<string, unknown> = {}, options: { retryRead?: boolean } = {}) => {
    const key = JSON.stringify([op, payload['view'] ?? null, payload['id'] ?? null,
      payload['action_key'] ?? null, payload['decision'] ?? null, payload['debug'] === true, options.retryRead !== false, payload['live'] === 1]);
    const existing = requests.get(key);
    if (existing) return existing;
    const job = tail.then(async () => {
      const started = performance.now();
      const startedAt = Date.now();
      let attempts = 0;
      let result: DuedayResult;
      do {
        attempts += 1;
        onProgress({ key, attempt: attempts, startedAt });
        result = await send(op, payload);
        if (op !== 'read' || options.retryRead === false || result.reply.ok || !result.reply.retryable ||
          [401, 403, 404].includes(result.httpStatus) || attempts >= 3) break;
        onProgress({ key, attempt: attempts + 1, startedAt });
        await pause((attempts === 1 ? 8_000 : 20_000) + Math.floor(random() * 2_001));
      } while (true);
      const final = { ...result, attempts, responseTimeMs: Math.round(performance.now() - started) };
      onComplete({ view: String(payload['view'] ?? op), httpStatus: final.httpStatus,
        code: final.reply.ok ? 'ok' : final.reply.code ?? 'error', attempts, responseTimeMs: final.responseTimeMs });
      return final;
    });
    const settled = job.finally(() => { requests.delete(key); onProgress(null); });
    requests.set(key, settled);
    tail = settled.catch(() => {});
    return settled;
  };
}