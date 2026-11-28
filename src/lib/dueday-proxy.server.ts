import { BUSY_MESSAGE, CONNECTION_MESSAGE, DUEDAY_VIEWS, KEY_MESSAGE, WORKFLOW_MESSAGE, failure, type ApiReply, type DuedayResult } from "./dueday-contract";

export type Caller = { name: string | null; role: string | null; canApprove: boolean };
type Dependencies = {
  authenticate: () => Promise<Caller | null>;
  getSecrets: () => { baseUrl: string | undefined; apiKey: string | undefined };
  fetch: typeof fetch;
};

/** Demo sign-in: only these exact names are accepted; they are also n8n's authorised approvers. */
const DEMO_PERSONAS: Record<string, Caller> = {
  "Ramesh Kulkarni": { name: "Ramesh Kulkarni", role: "owner", canApprove: true },
  Priya: { name: "Priya", role: "accounts", canApprove: true },
};
export function personaCaller(persona: unknown): Caller | null {
  return typeof persona === "string" && Object.prototype.hasOwnProperty.call(DEMO_PERSONAS, persona) ? DEMO_PERSONAS[persona] ?? null : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** All validation happens before upstream access. Never log bodies or provider details. */
export async function executeDuedayRequest(input: unknown, deps: Dependencies): Promise<DuedayResult> {
  const started = performance.now();
  const result = (reply: ApiReply, httpStatus: number): DuedayResult => ({ reply, httpStatus, responseTimeMs: Math.round(performance.now() - started) });
  const fail = (message: string, status: number) => result(failure(message,
    status === 429 ? 'busy' : status >= 500 ? 'unavailable' : 'error', status === 429 || status >= 500), status);
  let caller: Caller | null;
  try {
    caller = await deps.authenticate();
  } catch {
    return fail("We couldn't check your access just now. Please try again.", 503);
  }
  if (!caller) return fail("Choose who is presenting first.", 401);
  if (!caller.name || (caller.role !== "owner" && caller.role !== "accounts")) {
    return fail("Your access is not set up yet. Ask Ramesh.", 403);
  }
  if (!isRecord(input)) return fail("DueDay couldn't read that request. Please try again.", 400);
  if (input['debug'] === true && caller.role !== "owner") return fail("Only the owner can check the connection.", 403);

  let path: string;
  let init: RequestInit;
  if (input['op'] === "read") {
    const view = input['view'];
    if (typeof view !== "string" || !DUEDAY_VIEWS.some((valid) => valid === view)) {
      return fail("That DueDay view is not available.", 400);
    }
    const id = input['id'];
    if (id !== undefined && (typeof id !== "string" || !id.trim())) return fail("Please choose a valid invoice or buyer.", 400);
    if ((view === "draft" || view === "buyer") && !id) return fail("Please choose an invoice or buyer first.", 400);
    path = `/dueday/read?view=${view}${typeof id === "string" ? `&id=${encodeURIComponent(id)}` : ""}`;
    init = { method: "GET" };
  } else if (input['op'] === "decide") {
    if (caller.role !== "owner" && !caller.canApprove) return fail("Only approvers can send reminders to buyers.", 403);
    const actionKey = input['action_key'];
    const decision = input['decision'];
    const note = input['note'];
    if (typeof actionKey !== "string" || !actionKey.trim()) return fail("Please choose a reminder first.", 400);
    if (decision !== "APPROVE" && decision !== "REJECT") return fail("Please approve or reject this reminder.", 400);
    if (note !== undefined && typeof note !== "string") return fail("Please enter a valid reason.", 400);
    if (decision === "REJECT" && (typeof note !== "string" || note.trim().length < 5)) return fail("Please give a reason of at least 5 characters.", 400);
    path = "/dueday/decision";
    init = { method: "POST", body: JSON.stringify({ action_key: actionKey, decision, actor_name: caller.name, ...(typeof note === "string" ? { note } : {}) }) };
  } else if (input['op'] === "run_now") {
    path = "/dueday/run";
    // The run endpoint explicitly requires an empty JSON body; actor_name is for decisions.
    init = { method: "POST", body: "{}" };
  } else {
    return fail("That DueDay request is not available.", 403);
  }

  const { baseUrl, apiKey } = deps.getSecrets();
  if (!baseUrl || !apiKey) return fail("DueDay's connection is not set up yet. Tell the team.", 503);
  const base = baseUrl.replace(/\/+$/, "");
  try {
    const parsed = new URL(base);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash) return fail("DueDay's connection needs checking. Tell the team.", 503);
  } catch {
    return fail("DueDay's connection needs checking. Tell the team.", 503);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  try {
    const response = await deps.fetch(`${base}${path}`, {
      ...init,
      headers: { "X-DueDay-Key": apiKey, "ngrok-skip-browser-warning": "true", "Content-Type": "application/json", Accept: "application/json" },
      signal: controller.signal,
      // Never forward a credential to a redirected tunnel/host.
      redirect: "manual",
    });
    if (response.status === 429) return fail(BUSY_MESSAGE, 429);
    if (response.status >= 500) return fail(CONNECTION_MESSAGE, response.status);
    if (response.status === 401) return fail('Please sign in to use DueDay.', 401);
    if (response.status === 403) return fail(KEY_MESSAGE, 403);
    if (response.status === 404) return fail(WORKFLOW_MESSAGE, 404);
    if (response.status === 530 || response.status === 502 || (response.status >= 300 && response.status < 400)) return fail(CONNECTION_MESSAGE, response.status);
    const text = await response.text();
    if (/^\s*</.test(text)) return fail(CONNECTION_MESSAGE, response.ok ? 502 : response.status);
    let reply: unknown;
    try { reply = JSON.parse(text); } catch { return fail(CONNECTION_MESSAGE, response.ok ? 502 : response.status); }
    // An upstream error must never reflect the connection secrets into the app, even on /debug.
    const decodedText = JSON.stringify(reply);
    if (decodedText.includes(apiKey) || decodedText.includes(base) || decodedText.includes(new URL(base).host)) return fail(CONNECTION_MESSAGE, 502);
    if (!isRecord(reply) || typeof reply['ok'] !== "boolean") return fail("DueDay sent an unexpected reply. Tell the team.", 502);
    if (reply['ok'] === false && typeof reply['message'] !== "string") return fail("DueDay couldn't finish that request. Please try again.", response.ok ? 502 : response.status);
    if (!response.ok && reply['ok'] === true) return fail("DueDay couldn't finish that request. Please try again.", response.status);
    // Clean JSON is relayed verbatim: no totals, labels, formatting, or meta are invented.
    return result(reply['ok'] === false ? { ...reply, code: 'error', retryable: false } as ApiReply : reply as ApiReply, response.status);
  } catch {
    return fail(CONNECTION_MESSAGE, controller.signal.aborted ? 504 : 502);
  } finally {
    clearTimeout(timeout);
  }
}