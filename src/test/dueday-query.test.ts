import { QueryClient, keepPreviousData } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { callDuedayApi } from "@/lib/dueday-api";
import { duedayQuery } from "@/lib/use-dueday";

vi.mock("@/lib/dueday-api", () => ({ callDuedayApi: vi.fn() }));

describe("DueDay read cache", () => {
  it("uses a five-minute stale time and retains previous data across view changes", () => {
    const options = duedayQuery("summary");
    expect(options.staleTime).toBe(300_000);
    expect(options.placeholderData).toBe(keepPreviousData);
    expect(options.retry).toBe(false);
    expect(options.gcTime).toBe(1_800_000);
    expect(options.refetchOnWindowFocus).toBe(false);
    expect(options.refetchOnReconnect).toBe(false);
    expect(options.refetchInterval).toBe(false);
    expect(options.refetchIntervalInBackground).toBe(false);
    expect(options.refetchOnMount).toBe(true);
  });
  it("keeps the last successful API data if refresh fails", async () => {
    const client = new QueryClient();
    const options = duedayQuery("summary");
    const reply = { ok: true as const, meta: { as_of_text: "26 Oct 2026" }, snapshot: { total_outstanding_text: "₹11,67,042" } };
    vi.mocked(callDuedayApi).mockResolvedValueOnce(reply).mockResolvedValueOnce({ ok: false, message: "Connection unavailable", meta: {} });
    await client.fetchQuery(options);
    await client.invalidateQueries({ queryKey: options.queryKey, refetchType: "none" });
    await expect(client.fetchQuery(options)).rejects.toThrow("Connection unavailable");
    expect(client.getQueryData(options.queryKey)).toEqual(reply);
    expect(client.getQueryState(options.queryKey)?.status).toBe("error");
    client.clear();
  });
  it("sends op read and the exact encoded-ID source, without calculating fields", async () => {
    const client = new QueryClient();
    vi.mocked(callDuedayApi).mockResolvedValueOnce({ ok: true, meta: {} });
    await client.fetchQuery(duedayQuery("draft", "BPIS-2026-112|DUE_DAY"));
    expect(callDuedayApi).toHaveBeenLastCalledWith("read", { view: "draft", id: "BPIS-2026-112|DUE_DAY" });
    client.clear();
  });
});