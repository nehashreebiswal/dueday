export const DUEDAY_VIEWS = ["summary", "approvals", "draft", "invoices", "exceptions", "buyers", "buyer", "activity"] as const;
export type DuedayView = (typeof DUEDAY_VIEWS)[number];

export type ApiMeta = {
  supplier_name?: string;
  as_of_text?: string;
  last_run_text?: string;
  [key: string]: unknown;
};

export type ApiReply<T = Record<string, unknown>> =
  | ({ ok: true; meta: ApiMeta } & T)
  | { ok: false; meta?: ApiMeta; message: string; code?: string; retryable?: boolean };

export type DuedayResult = {
  reply: ApiReply;
  httpStatus: number;
  responseTimeMs: number;
  attempts?: number;
};

export const CONNECTION_MESSAGE = "DueDay didn't answer. If this keeps happening, the n8n address may have changed. Tell the team.";
export const BUSY_MESSAGE = "Google Sheets is busy right now. Wait a minute and press Refresh.";
export const KEY_MESSAGE = "The app's key for DueDay is wrong. Tell the team.";
export const WORKFLOW_MESSAGE = "DueDay's workflow is switched off, or the n8n address has changed. Tell the team.";

export function failure(message: string, code = 'error', retryable = false): ApiReply {
  return { ok: false, meta: {}, message, code, retryable };
}