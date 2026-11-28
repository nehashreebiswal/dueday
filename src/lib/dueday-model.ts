export const GROUP_ORDER = ['drafted', 'your_call', 'on_hold', 'watching', 'no_action', 'bad_data'] as const;
export type Invoice = {
  invoice_id: string; buyer_id: string; buyer_name: string; group: string;
  outstanding_text: string; overdue_text: string; reason_text: string;
  invoice_amount_text: string; paid_to_date_text: string; due_date_text: string;
  aging_label: string; exception_ids?: string[]; action_key?: string;
};
export type QueueItem = { action_key: string; buyer_name: string; amount_text: string; invoice_id: string; overdue_text: string; style_label: string; segment_label: string; status: string; status_label: string; approver: string; approved_at_text: string; decision_note?: string; sent_at_text?: string; subject?: string; body?: string; preview_html?: string };
export type ExceptionItem = { exception_id?: string; type_label: string; invoice_id: string; buyer_name: string; amount_held_text: string; owner: string; opened_text: string; note: string; status?: string; status_label?: string };
export type SummaryData = {
  invoices_read: number; waiting_count: number; waiting_amount_text: string;
  snapshot: { total_outstanding_text: string; total_outstanding_short?: string; total_overdue_text: string; overdue_share_text: string; reconciles: boolean; run_text: string; aging: { label: string; amount: number; amount_text: string; overdue: boolean }[]; top_exposures: string[] };
  pipeline: { stage: number; label: string; value: string | number }[];
  groups: Record<string, { label: string; count: number; amount_text: string }>;
};
export type DraftData = { draft: QueueItem & { contact_name: string; moment_label: string; rationale: string; subject: string; can_decide: boolean; draft_errors?: string[] | string; preview_html?: string; before_text?: string; sends_to?: string }; facts: { invoice_id: string; amount_text: string; due_date_text: string; overdue_text: string }; preview_html?: string; before_text?: string; sends_to?: string };
export function draftErrors(value: string[] | string | undefined) { return Array.isArray(value) ? value : value ? [value] : []; }
export type Buyer = { buyer_id: string; buyer_name: string; segment_label: string; open_invoices: number; exposure?: number; exposure_text: string; contact_name?: string; contact_email?: string; tenure?: string; payment_terms_text?: string; avg_delay_text?: string; promises_text?: string; disputes?: string | number; importance_label?: string };
export function canDecide(role: string, canApprove: boolean, draftCanDecide: boolean) { return draftCanDecide && (role === 'owner' || (role === 'accounts' && canApprove)); }
export function validRejection(note: string) { return note.trim().length >= 5; }
export function filterInvoices(items: Invoice[], group: string, search: string) {
  const term = search.toLowerCase().trim();
  return items.filter(item => (!group || item.group === group) && (!term || `${item.buyer_name} ${item.invoice_id}`.toLowerCase().includes(term)));
}