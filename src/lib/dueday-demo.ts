import { DUEDAY_VIEWS, failure, type ApiReply } from './dueday-contract';
import { validRejection, type DraftData, type QueueItem, type SummaryData } from './dueday-model';

/** Each browser gets its own transient decisions; the original snapshot never changes. */
export function createDemoResponder(snapshot: Record<string, ApiReply>) {
  const decisions = new Map<string, QueueItem>();
  const approvals = snapshot['approvals'] as ApiReply<{ waiting: QueueItem[]; decided: QueueItem[] }>;
  const originalWaiting = approvals?.ok ? approvals.waiting : [];
  const waiting = () => originalWaiting.filter(item => !decisions.has(item.action_key));
  const meta = snapshot['summary']?.meta ?? {};

  return (op: string, payload: Record<string, unknown>, actor: string): ApiReply => {
    if (op === 'run_now') {
      return { ok: true, meta, message: 'This is a demo. No check was run and no emails were sent.' };
    }
    if (op === 'decide') {
      const key = payload['action_key'];
      const decision = payload['decision'];
      const note = payload['note'];
      const item = originalWaiting.find(item => item.action_key === key);
      if (!item || decisions.has(item.action_key)) return failure('This demo reminder has already been decided or is unavailable.');
      if (decision !== 'APPROVE' && decision !== 'REJECT') return failure('Please approve or reject this reminder.');
      if (decision === 'REJECT' && (typeof note !== 'string' || !validRejection(note))) return failure('Please give a reason of at least 5 characters.');
      decisions.set(item.action_key, {
        ...item,
        status: decision === 'APPROVE' ? 'approved' : 'rejected',
        status_label: decision === 'APPROVE' ? 'Approved in demo — not sent' : 'Rejected in demo',
        approver: actor,
        approved_at_text: 'Demo session',
        ...(typeof note === 'string' ? { decision_note: note } : {}),
      });
      return { ok: true, meta, message: 'Demo updated. Nothing was sent.' };
    }
    if (op !== 'read') return failure('That DueDay request is not available.');
    const view = payload['view'];
    if (typeof view !== 'string' || !DUEDAY_VIEWS.some(value => value === view)) return failure('That DueDay view is not available.');
    const id = payload['id'];
    const source = snapshot[typeof id === 'string' ? `${view}:${id}` : view];
    if (!source) return failure('This item is not available in the demo.');
    const reply = structuredClone(source);
    if (!reply.ok) return reply;
    if (view === 'summary') {
      const summary = reply as ApiReply<SummaryData>;
      if (summary.ok) {
        const remaining = waiting();
        summary.waiting_count = remaining.length;
        // Use the literal snapshot amounts, never calculate money in the browser.
        summary.waiting_amount_text = remaining.length === originalWaiting.length
          ? summary.waiting_amount_text : remaining[0]?.amount_text ?? '₹0';
        if (decisions.size > 0) summary.pipeline = summary.pipeline.map(step => step.stage === 5 ? { ...step, value: `${remaining.length} waiting` } : step);
      }
    } else if (view === 'approvals') {
      reply['waiting'] = waiting().map(item => structuredClone(item));
      reply['decided'] = [...decisions.values(), ...(approvals?.ok ? approvals.decided : [])].map(item => structuredClone(item));
    } else if (view === 'draft' && typeof id === 'string') {
      const decided = decisions.get(id);
      const detail = reply as ApiReply<DraftData>;
      if (decided && detail.ok) detail.draft = { ...detail.draft, ...decided, can_decide: false };
    } else if (view === 'activity') {
      const originalDecisions = Array.isArray(reply['decisions']) ? reply['decisions'] : [];
      reply['decisions'] = [...decisions.values(), ...originalDecisions].map(item => structuredClone(item));
    }
    return reply;
  };
}