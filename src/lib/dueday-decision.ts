import type { ApiReply } from './dueday-contract';
import { wait } from './dueday-queue';

export function uncertainDecision(reply: ApiReply) {
  return !reply.ok && (reply.retryable === true || reply.code === 'busy' || reply.code === 'unavailable');
}
export async function reconcileDecision(
  readOnce: () => Promise<ApiReply<{ draft?: { status?: string } }>>,
  pause = wait,
): Promise<'APPROVE' | 'REJECT' | 'waiting' | 'unknown'> {
  await pause(5_000);
  const reply = await readOnce();
  if (!reply.ok) return 'unknown';
  const status = reply.draft?.status?.toLowerCase();
  if (status === 'sent' || status === 'approved') return 'APPROVE';
  if (status === 'rejected') return 'REJECT';
  return status === 'waiting' ? 'waiting' : 'unknown';
}