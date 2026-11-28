import { duedayApi } from "./dueday.functions";
import { getPersona } from "./demo-persona";
import { CONNECTION_MESSAGE, failure, type ApiReply, type DuedayResult } from "./dueday-contract";
import { createDuedayQueue, type RequestProgress, type CallRecord } from './dueday-queue';
import { isDemoMode } from './dueday-mode';
import { createDemoResponder } from './dueday-demo';
import demoSnapshot from './dueday-demo-snapshot.json';
export type { ApiMeta, ApiReply } from "./dueday-contract";

const demoReply = createDemoResponder(demoSnapshot as Record<string, ApiReply>);

async function sendDueday(op: string, payload: Record<string, unknown>): Promise<DuedayResult> {
  const started = performance.now();
  if (payload['live'] !== 1) {
    return { reply: demoReply(op, payload, getPersona()?.name ?? 'Demo visitor'), httpStatus: 200, responseTimeMs: Math.round(performance.now() - started) };
  }
  if (isDemoMode()) return { reply: failure('Live request cancelled. You are viewing the demo.'), httpStatus: 409, responseTimeMs: 0 };
  try {
    const result = await duedayApi({ data: { ...payload, op, persona: getPersona()?.name ?? null } });
    return { reply: JSON.parse(result.replyJson) as ApiReply, httpStatus: result.httpStatus, responseTimeMs: result.responseTimeMs };
  } catch {
    return { reply: failure(CONNECTION_MESSAGE, 'unavailable', true), httpStatus: 0, responseTimeMs: Math.round(performance.now() - started) };
  }
}

const listeners = new Set<() => void>();
let snapshot: { progress: RequestProgress | null; calls: CallRecord[] } = { progress: null, calls: [] };
function emit() { listeners.forEach(listener => listener()); }
export const subscribeDueday = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const getDuedaySnapshot = () => snapshot;
const emptySnapshot: typeof snapshot = { progress: null, calls: [] };
export const getDuedayServerSnapshot = () => emptySnapshot;
const queuedDueday = createDuedayQueue(sendDueday, undefined, undefined,
  progress => { snapshot = { ...snapshot, progress }; emit(); },
  record => { snapshot = { ...snapshot, calls: [...snapshot.calls.slice(-29), record] }; emit(); });

export function requestDueday(op: string, payload: Record<string, unknown> = {}, options: { retryRead?: boolean } = {}) {
  return queuedDueday(op, { ...payload, live: isDemoMode() ? 0 : 1 }, options);
}

/** The browser talks only to DueDay's server entry point, never directly to n8n. */
export async function callDuedayApi<T = Record<string, unknown>>(
  op: string,
  payload: Record<string, unknown> = {},
): Promise<ApiReply<T>> {
  return (await requestDueday(op, payload)).reply as ApiReply<T>;
}
