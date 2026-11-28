import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader, setResponseStatus } from "@tanstack/react-start/server";

/** DueDay's sole demo-persona app-internal server entry point. */
export const duedayApi = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input)
  .handler(async ({ data }) => {
    // Offline requests never reach this endpoint; also fail closed for direct calls.
    if (typeof data !== 'object' || data === null || (data as Record<string, unknown>)['live'] !== 1) {
      setResponseHeader('Cache-Control', 'no-store');
      setResponseStatus(400);
      return { replyJson: JSON.stringify({ ok: false, meta: {}, message: 'The live connection requires ?live=1.' }), httpStatus: 400, responseTimeMs: 0 };
    }
    const { personaCaller, executeDuedayRequest } = await import("./dueday-proxy.server");
    const persona = typeof data === "object" && data !== null ? (data as Record<string, unknown>)["persona"] : undefined;
    const result = await executeDuedayRequest(data, {
      authenticate: async () => personaCaller(persona),
      getSecrets: () => ({ baseUrl: process.env['N8N_BASE_URL'], apiKey: process.env['N8N_API_KEY'] }),
      fetch,
    });
    setResponseHeader("Cache-Control", "no-store");
    setResponseStatus(result.httpStatus);
    // Transport the arbitrary n8n JSON as a string across the typed RPC boundary.
    return { replyJson: JSON.stringify(result.reply), httpStatus: result.httpStatus, responseTimeMs: result.responseTimeMs };
  });