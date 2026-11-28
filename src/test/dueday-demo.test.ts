import { describe, expect, it } from 'vitest';
import { createDemoResponder } from '@/lib/dueday-demo';
import type { ApiReply } from '@/lib/dueday-contract';

const snapshot: Record<string, ApiReply> = {
  summary: { ok: true, meta: {}, invoices_read: 57, waiting_count: 2, waiting_amount_text: '₹52,163', snapshot: { total_outstanding_text: '₹11,67,042' }, pipeline: [{ stage: 5, value: 2 }] },
  approvals: { ok: true, meta: {}, waiting: [
    { action_key: 'A', invoice_id: 'BPIS-2026-112', status: 'waiting', amount_text: '₹30,000' },
    { action_key: 'B', invoice_id: 'APC-2026-101', status: 'waiting', amount_text: '₹22,163' },
  ], decided: [] },
  'draft:A': { ok: true, meta: {}, draft: { action_key: 'A', status: 'waiting', can_decide: true }, facts: {} },
  'draft:B': { ok: true, meta: {}, draft: { action_key: 'B', status: 'waiting', can_decide: true }, facts: {} },
  activity: { ok: true, meta: {}, decisions: [], items: [] },
};

describe('Offline sample decisions', () => {
  it('preserves the requested opening figures verbatim', () => {
    const reply = createDemoResponder(snapshot)('read', { view: 'summary' }, 'Priya');
    expect(reply).toMatchObject({ ok: true, invoices_read: 57, waiting_count: 2, waiting_amount_text: '₹52,163', snapshot: { total_outstanding_text: '₹11,67,042' } });
  });
  it('approves locally without marking an email sent', () => {
    const demo = createDemoResponder(snapshot);
    expect(demo('decide', { action_key: 'A', decision: 'APPROVE' }, 'Priya').ok).toBe(true);
    expect(demo('read', { view: 'draft', id: 'A' }, 'Priya')).toMatchObject({ draft: { status: 'approved', can_decide: false, approver: 'Priya' } });
    expect(demo('read', { view: 'approvals' }, 'Priya')).toMatchObject({ waiting: [{ action_key: 'B' }], decided: [{ action_key: 'A', status: 'approved' }] });
    expect(demo('read', { view: 'summary' }, 'Priya')).toMatchObject({ waiting_count: 1, waiting_amount_text: '₹22,163', snapshot: { total_outstanding_text: '₹11,67,042' } });
    expect(demo('read', { view: 'activity' }, 'Priya')).toMatchObject({ decisions: [{ action_key: 'A', status: 'approved' }] });
  });
  it('rejects locally and leaves no pending drafts after both decisions', () => {
    const demo = createDemoResponder(snapshot);
    demo('decide', { action_key: 'A', decision: 'APPROVE' }, 'Ramesh Kulkarni');
    expect(demo('decide', { action_key: 'B', decision: 'REJECT', note: 'Buyer will pay Friday' }, 'Ramesh Kulkarni').ok).toBe(true);
    expect(demo('read', { view: 'draft', id: 'B' }, 'Ramesh Kulkarni')).toMatchObject({ draft: { status: 'rejected', can_decide: false } });
    expect(demo('read', { view: 'summary' }, 'Ramesh Kulkarni')).toMatchObject({ waiting_count: 0, waiting_amount_text: '₹0' });
  });
  it('cannot decide twice or accept a short rejection reason', () => {
    const demo = createDemoResponder(snapshot);
    expect(demo('decide', { action_key: 'A', decision: 'REJECT', note: 'no' }, 'Priya').ok).toBe(false);
    demo('decide', { action_key: 'A', decision: 'APPROVE' }, 'Priya');
    expect(demo('decide', { action_key: 'A', decision: 'APPROVE' }, 'Priya').ok).toBe(false);
  });
  it('isolates visitors and never mutates the bundled snapshot', () => {
    const first = createDemoResponder(snapshot);
    first('decide', { action_key: 'A', decision: 'APPROVE' }, 'Priya');
    const second = createDemoResponder(snapshot);
    expect(second('read', { view: 'summary' }, 'Priya')).toMatchObject({ waiting_count: 2 });
    const reply = first('read', { view: 'summary' }, 'Priya');
    if (reply.ok) reply['invoices_read'] = 0;
    expect(first('read', { view: 'summary' }, 'Priya')).toMatchObject({ invoices_read: 57 });
  });
  it('run-now is a local success without changing any sample figures', () => {
    const demo = createDemoResponder(snapshot);
    expect(demo('run_now', {}, 'Priya').ok).toBe(true);
    expect(demo('read', { view: 'summary' }, 'Priya')).toMatchObject({ invoices_read: 57, waiting_count: 2 });
  });
});