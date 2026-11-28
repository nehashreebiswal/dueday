import { describe, expect, it, vi } from 'vitest';
import { createDuedayQueue, REFRESH_COOLDOWN_MS, UNCONFIRMED_DECISION_LOCK_MS } from '@/lib/dueday-queue';
import { currentReadTargets } from '@/lib/dueday-current-views';
import { reconcileDecision, uncertainDecision } from '@/lib/dueday-decision';
import type { DuedayResult } from '@/lib/dueday-contract';

const good: DuedayResult = { reply: { ok: true, meta: {} }, httpStatus: 200, responseTimeMs: 1 };
const busy: DuedayResult = { reply: { ok: false, meta: {}, message: 'Busy', code: 'busy', retryable: true }, httpStatus: 429, responseTimeMs: 1 };

describe('DueDay single-request queue', () => {
  it('serializes writes behind reads and shares running and queued duplicate promises', async () => {
    let release: ((reply: DuedayResult) => void) | undefined;
    const send = vi.fn().mockImplementationOnce(() => new Promise<DuedayResult>(resolve => { release = resolve; })).mockResolvedValue(good);
    const queue = createDuedayQueue(send);
    const first = queue('read', { view: 'summary' });
    expect(queue('read', { view: 'summary' })).toBe(first);
    const second = queue('decide', { action_key: 'A', decision: 'APPROVE' });
    expect(queue('decide', { action_key: 'A', decision: 'APPROVE' })).toBe(second);
    await Promise.resolve();
    expect(send).toHaveBeenCalledTimes(1);
    expect(release).toBeTypeOf('function');
    release?.(good);
    await Promise.all([first, second]);
    expect(send.mock.calls.map(call => call[0])).toEqual(['read', 'decide']);
  });
  it('retries reads at most three times with 8 then 20 seconds plus up to 2 seconds jitter', async () => {
    const send = vi.fn().mockResolvedValue(busy);
    const pause = vi.fn().mockResolvedValue(undefined);
    const queue = createDuedayQueue(send, pause, () => 0.5);
    const result = await queue('read', { view: 'summary' });
    expect(send).toHaveBeenCalledTimes(3);
    expect(pause.mock.calls).toEqual([[9_000], [21_000]]);
    expect(result.attempts).toBe(3);
  });
  it.each(['decide', 'run_now'])('never retries %s even on a busy response', async op => {
    const send = vi.fn().mockResolvedValue(busy);
    const pause = vi.fn();
    await createDuedayQueue(send, pause)(op);
    expect(send).toHaveBeenCalledTimes(1);
    expect(pause).not.toHaveBeenCalled();
  });
  it.each([401, 403, 404])('never retries HTTP %s', async httpStatus => {
    const send = vi.fn().mockResolvedValue({ ...busy, httpStatus });
    await createDuedayQueue(send)('read', { view: 'summary' });
    expect(send).toHaveBeenCalledTimes(1);
  });
  it('does not retry the uncertain-decision status check', async () => {
    const send = vi.fn().mockResolvedValue(busy);
    await createDuedayQueue(send)('read', { view: 'draft', id: 'A' }, { retryRead: false });
    expect(send).toHaveBeenCalledTimes(1);
  });
});

describe('Current screen refresh', () => {
  it('enforces the requested twenty-second refresh cooldown', () => {
    expect(REFRESH_COOLDOWN_MS).toBe(20_000);
  });
  it('refreshes only invoices then exceptions on Needs attention', () => {
    expect(currentReadTargets('/needs-attention')).toEqual([{ view: 'invoices' }, { view: 'exceptions' }]);
  });
  it('refreshes summary then approvals only on the pipeline board', () => {
    expect(currentReadTargets('/dashboards', 'pipeline')).toEqual([{ view: 'summary' }, { view: 'approvals' }]);
    expect(currentReadTargets('/dashboards', 'buyers')).toEqual([{ view: 'buyers' }]);
  });
  it('refreshes only the exact visible draft', () => {
    expect(currentReadTargets('/approvals/BPIS-2026-112%7CDUE_DAY')).toEqual([{ view: 'draft', id: 'BPIS-2026-112|DUE_DAY' }]);
  });
});

describe('Uncertain decision reconciliation', () => {
  it('locks unconfirmed decisions for sixty seconds', () => {
    expect(UNCONFIRMED_DECISION_LOCK_MS).toBe(60_000);
  });
  it.each([['sent', 'APPROVE'], ['approved', 'APPROVE'], ['rejected', 'REJECT'], ['waiting', 'waiting'], ['blocked', 'unknown']] as const)('reads once after five seconds and maps %s', async (status, outcome) => {
    const read = vi.fn().mockResolvedValue({ ok: true, meta: {}, draft: { status } });
    const pause = vi.fn().mockResolvedValue(undefined);
    expect(await reconcileDecision(read, pause)).toBe(outcome);
    expect(pause).toHaveBeenCalledExactlyOnceWith(5_000);
    expect(read).toHaveBeenCalledTimes(1);
  });
  it('does not treat a clear refusal as an uncertain send', () => {
    expect(uncertainDecision({ ok: false, message: 'Not on approver list', retryable: false })).toBe(false);
    expect(uncertainDecision(busy.reply)).toBe(true);
  });
  it('returns unknown when the single status check fails', async () => {
    expect(await reconcileDecision(async () => busy.reply, async () => {})).toBe('unknown');
  });
});