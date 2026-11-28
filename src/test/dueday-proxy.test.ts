import { afterEach, describe, expect, it, vi } from "vitest";
import { personaCaller, executeDuedayRequest, type Caller } from "@/lib/dueday-proxy.server";
import { CONNECTION_MESSAGE, DUEDAY_VIEWS, KEY_MESSAGE, WORKFLOW_MESSAGE } from "@/lib/dueday-contract";

const owner: Caller = { name: "Named test approver", role: "owner", canApprove: false };
const goodReply = { ok: true, meta: { as_of_text: "26 Oct 2026" }, snapshot: { total_outstanding_text: "₹11,67,042" }, waiting_count: 2 };
function setup(caller: Caller | null = owner, response = new Response(JSON.stringify(goodReply))) {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
  const getSecrets = vi.fn(() => ({ baseUrl: "https://workflow.example.test/webhook/", apiKey: "test-only-placeholder" }));
  const deps = { authenticate: vi.fn().mockResolvedValue(caller), getSecrets, fetch };
  return { deps, fetch, getSecrets };
}

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe("DueDay authentication and permissions", () => {
  it("returns 401 without a validated JWT and never calls n8n", async () => {
    const { deps, fetch } = setup(null);
    expect((await executeDuedayRequest({ op: "read", view: "summary" }, deps)).httpStatus).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("accepts only the exact demo presenter names", () => {
    expect(personaCaller("Ramesh Kulkarni")).toEqual({ name: "Ramesh Kulkarni", role: "owner", canApprove: true });
    expect(personaCaller("Priya")).toEqual({ name: "Priya", role: "accounts", canApprove: true });
    for (const bad of ["priya", "Ramesh", "Neelam Mehra", "toString", undefined, null]) expect(personaCaller(bad)).toBeNull();
  });
  it.each([{ ...owner, name: null }, { ...owner, role: null }, { ...owner, role: "admin" }])("returns 403 for a missing profile or unsupported role", async (caller) => {
    const { deps, fetch } = setup(caller);
    expect((await executeDuedayRequest({ op: "read", view: "summary" }, deps)).httpStatus).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("denies accounts without can_approve even if the browser claims owner", async () => {
    const { deps, fetch } = setup({ ...owner, role: "accounts", canApprove: false });
    const result = await executeDuedayRequest({ op: "decide", action_key: "BPIS-2026-112|DUE_DAY", decision: "APPROVE", role: "owner", can_approve: true }, deps);
    expect(result.httpStatus).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each([owner, { ...owner, role: "accounts", canApprove: true }])("allows owners and authorised accounts to decide", async (caller) => {
    const { deps, fetch } = setup(caller);
    expect((await executeDuedayRequest({ op: "decide", action_key: "BPIS-2026-112|DUE_DAY", decision: "APPROVE" }, deps)).httpStatus).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("enforces owner-only connection checks on the server", async () => {
    const { deps, fetch } = setup({ ...owner, role: "accounts", canApprove: true });
    expect((await executeDuedayRequest({ op: "read", view: "summary", debug: true }, deps)).httpStatus).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("DueDay request contract", () => {
  it.each(DUEDAY_VIEWS)("allows read view %s for accounts", async (view) => {
    const { deps, fetch } = setup({ ...owner, role: "accounts", canApprove: false });
    await executeDuedayRequest({ op: "read", view, id: "BPIS-2026-112|DUE_DAY" }, deps);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining(`/dueday/read?view=${view}`), expect.objectContaining({ method: "GET" }));
  });
  it.each([{ op: "read", view: "users" }, { op: "read", view: "draft" }, { op: "read", view: "buyer" }])("rejects an invalid view or missing detail ID before n8n", async (input) => {
    const { deps, fetch } = setup();
    expect((await executeDuedayRequest(input, deps)).httpStatus).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("returns 403 for an operation outside the allowlist", async () => {
    const { deps, fetch } = setup();
    expect((await executeDuedayRequest({ op: "delete" }, deps)).httpStatus).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("URL-encodes the complete action key", async () => {
    const { deps, fetch } = setup();
    await executeDuedayRequest({ op: "read", view: "draft", id: "BPIS-2026-112|DUE_DAY" }, deps);
    expect(fetch.mock.calls[0]?.[0]).toBe("https://workflow.example.test/webhook/dueday/read?view=draft&id=BPIS-2026-112%7CDUE_DAY");
  });
  it("uses the profile name and ignores a browser-supplied actor", async () => {
    const { deps, fetch } = setup();
    await executeDuedayRequest({ op: "decide", action_key: "BPIS-2026-112|DUE_DAY", decision: "APPROVE", actor_name: "Impersonated person", extra: "ignore me" }, deps);
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({ action_key: "BPIS-2026-112|DUE_DAY", decision: "APPROVE", actor_name: "Named test approver" });
  });
  it.each([undefined, "abcd", "    a    "])("rejects a rejection reason shorter than 5 meaningful characters", async (note) => {
    const { deps, fetch } = setup();
    const input = { op: "decide", action_key: "APC-2026-101|DUE_DAY", decision: "REJECT", ...(note === undefined ? {} : { note }) };
    expect((await executeDuedayRequest(input, deps)).httpStatus).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("accepts a 5-character rejection reason", async () => {
    const { deps, fetch } = setup();
    expect((await executeDuedayRequest({ op: "decide", action_key: "APC-2026-101|DUE_DAY", decision: "REJECT", note: "Later" }, deps)).httpStatus).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it.each(["owner", "accounts"])("sends an empty run body for %s", async (role) => {
    const { deps, fetch } = setup({ ...owner, role });
    await executeDuedayRequest({ op: "run_now", actor_name: "Ignored" }, deps);
    expect(fetch.mock.calls[0]?.[0]).toBe("https://workflow.example.test/webhook/dueday/run");
    expect(fetch.mock.calls[0]?.[1]?.body).toBe("{}");
  });
  it("reads the connection secret each request and strips trailing slashes", async () => {
    const { deps, fetch, getSecrets } = setup();
    fetch.mockImplementation(async () => new Response(JSON.stringify(goodReply)));
    await executeDuedayRequest({ op: "read", view: "summary" }, deps);
    getSecrets.mockReturnValue({ baseUrl: "https://changed.example.test/webhook///", apiKey: "test-only-placeholder" });
    await executeDuedayRequest({ op: "read", view: "summary" }, deps);
    expect(getSecrets).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1]?.[0]).toBe("https://changed.example.test/webhook/dueday/read?view=summary");
  });
  it("keeps pre-formatted money and the JSON reply unchanged", async () => {
    const { deps } = setup();
    expect((await executeDuedayRequest({ op: "read", view: "summary" }, deps)).reply).toEqual(goodReply);
  });
  it("attaches the shared key server-side and forbids following redirects", async () => {
    const { deps, fetch } = setup();
    await executeDuedayRequest({ op: "read", view: "summary" }, deps);
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({ redirect: "manual", headers: { "X-DueDay-Key": "test-only-placeholder" } });
  });
});

describe("DueDay upstream failures", () => {
  it('maps HTTP 429 to a retryable busy failure', async () => {
    const { deps } = setup(owner, new Response('raw quota details', { status: 429 }));
    expect((await executeDuedayRequest({ op: 'read', view: 'summary' }, deps)).reply).toMatchObject({ ok: false, code: 'busy', retryable: true, message: 'Google Sheets is busy right now. Wait a minute and press Refresh.' });
  });
  it.each([500, 502, 503, 504, 530])('maps HTTP %s to retryable unavailable', async status => {
    const { deps } = setup(owner, new Response('raw provider details', { status }));
    expect((await executeDuedayRequest({ op: 'read', view: 'summary' }, deps)).reply).toMatchObject({ ok: false, code: 'unavailable', retryable: true });
  });
  it.each([[403, KEY_MESSAGE], [404, WORKFLOW_MESSAGE], [502, CONNECTION_MESSAGE], [530, CONNECTION_MESSAGE]] as const)("maps upstream %s safely", async (status, message) => {
    const { deps } = setup(owner, new Response("provider details", { status }));
    const result = await executeDuedayRequest({ op: "read", view: "summary" }, deps);
    expect(result.httpStatus).toBe(status);
    expect(result.reply).toMatchObject({ ok: false, message });
  });
  it("treats a Cloudflare HTML page as a connection error", async () => {
    const { deps } = setup(owner, new Response("<!DOCTYPE html><h1>Cloudflare</h1>"));
    expect((await executeDuedayRequest({ op: "read", view: "summary" }, deps)).reply).toMatchObject({ ok: false, message: CONNECTION_MESSAGE });
  });
  it("bounds the upstream wait to 60 seconds", async () => {
    vi.useFakeTimers();
    const { deps, fetch } = setup();
    fetch.mockImplementation((_input, init) => new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("Aborted")))));
    const pending = executeDuedayRequest({ op: "read", view: "summary" }, deps);
    await vi.advanceTimersByTimeAsync(59_999);
    expect(fetch.mock.calls[0]?.[1]?.signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect((await pending).httpStatus).toBe(504);
  });
  it.each(["test-only-placeholder", "https://workflow.example.test/webhook", "workflow.example.test"])("never reflects connection configuration in a reply", async (reflected) => {
    const { deps } = setup(owner, new Response(JSON.stringify({ ok: false, message: reflected })));
    const result = await executeDuedayRequest({ op: "read", view: "summary", debug: true }, deps);
    expect(result.reply).toMatchObject({ ok: false, message: CONNECTION_MESSAGE });
    expect(JSON.stringify(result.reply)).not.toContain(reflected);
  });
  it("does not call n8n when a required secret is missing", async () => {
    const { deps, fetch } = setup();
    const result = await executeDuedayRequest({ op: "read", view: "summary" }, { ...deps, getSecrets: () => ({ baseUrl: undefined, apiKey: undefined }) });
    expect(result.httpStatus).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });
});