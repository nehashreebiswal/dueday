import { beforeEach, describe, expect, it, vi } from 'vitest';
import { duedayApi } from '@/lib/dueday.functions';
import sample from '@/lib/dueday-demo-snapshot.json';

vi.mock('@/lib/dueday.functions', () => ({ duedayApi: vi.fn() }));
vi.mock('@/lib/demo-persona', () => ({ getPersona: () => ({ name: 'Priya', role: 'accounts' }) }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.resetModules();
});

describe('Offline transport boundary', () => {
  it('serves every sample screen without invoking the live server function', async () => {
    const { callDuedayApi } = await import('@/lib/dueday-api');
    for (const view of ['summary', 'approvals', 'invoices', 'exceptions', 'buyers', 'activity']) {
      expect((await callDuedayApi('read', { view, live: 1 })).ok).toBe(true);
    }
    for (const draft of sample.approvals.waiting) {
      expect((await callDuedayApi('read', { view: 'draft', id: draft.action_key })).ok).toBe(true);
    }
    for (const buyer of sample.buyers.items) {
      expect((await callDuedayApi('read', { view: 'buyer', id: buyer.buyer_id })).ok).toBe(true);
    }
    expect(duedayApi).not.toHaveBeenCalled();
  });
  it('bundles the actual figures, all 57 invoices and both pending drafts', () => {
    expect(sample.summary.snapshot.total_outstanding_text).toBe('₹11,67,042');
    expect(sample.summary.invoices_read).toBe(57);
    expect(sample.invoices.items).toHaveLength(57);
    expect(sample.summary.waiting_count).toBe(2);
    expect(sample.summary.waiting_amount_text).toBe('₹52,163');
    expect(sample.approvals.waiting.map(item => [item.invoice_id, item.amount_text])).toEqual([
      ['APC-2026-101', '₹39,600'], ['BPIS-2026-112', '₹12,563'],
    ]);
    expect(sample.exceptions.items).toHaveLength(3);
    expect(sample['draft:APC-2026-101|DUE_DAY'].preview_html.length).toBeGreaterThan(0);
    expect(sample['draft:BPIS-2026-112|DUE_DAY'].preview_html.length).toBeGreaterThan(0);
  });
  it('keeps approve, reject and run-now entirely local', async () => {
    const { callDuedayApi } = await import('@/lib/dueday-api');
    expect((await callDuedayApi('decide', { action_key: 'APC-2026-101|DUE_DAY', decision: 'APPROVE' })).ok).toBe(true);
    expect((await callDuedayApi('decide', { action_key: 'BPIS-2026-112|DUE_DAY', decision: 'REJECT', note: 'Buyer will pay Friday' })).ok).toBe(true);
    expect((await callDuedayApi('run_now')).ok).toBe(true);
    expect(await callDuedayApi('read', { view: 'summary' })).toMatchObject({ waiting_count: 0, waiting_amount_text: '₹0' });
    expect(duedayApi).not.toHaveBeenCalled();
  });
  it('retains the existing live transport only after an explicit live opt-in', async () => {
    const { setLiveMode } = await import('@/lib/dueday-mode');
    const { callDuedayApi } = await import('@/lib/dueday-api');
    setLiveMode(true);
    vi.mocked(duedayApi).mockResolvedValue({ replyJson: JSON.stringify({ ok: true, meta: {} }), httpStatus: 200, responseTimeMs: 1 });
    expect((await callDuedayApi('read', { view: 'summary' })).ok).toBe(true);
    expect(duedayApi).toHaveBeenCalledExactlyOnceWith({ data: { view: 'summary', live: 1, op: 'read', persona: 'Priya' } });
    setLiveMode(false);
    await callDuedayApi('read', { view: 'summary' });
    expect(duedayApi).toHaveBeenCalledTimes(1);
  });
});