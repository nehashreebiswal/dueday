# DueDay L4–L12 verification

## Implemented
Today, the individual approval queue and draft comparison, invoices and detail sheets, Needs attention, weekly summary, Buyers and profiles, audit timeline, and owner-only invitation and role management.

## Evidence
- Live signed-in owner Today returned outstanding **₹11,67,042**, **57 open invoices**, and **2 reminders · ₹52,163**.
- Owner connection check returned successful live summary and approvals replies. Other reads intermittently returned invalid envelopes and were rejected safely.
- Four automated suites passed: **57 tests**, including accounts-without-approval denial, actor impersonation denial, 5-character rejection minimum, cache retention, view allowlisting and self-role protections.
- Populated screens verified at 360×800 and 1280×1800 using isolated test replies; no horizontal overflow or runtime errors. Individual approve and reject outcomes appeared under Decided in these isolated checks, without changing n8n or sending email.
- Preview iframe has `sandbox=""`; a script inserted into the isolated email preview did not execute in the parent page.
- Live owner user list renders, and self-role controls are disabled. The server separately rejects self-role changes before privileged work.
- Basic backend scan returned no findings; both public tables have RLS enabled.
- No component sums balances, subtracts payments, calculates days overdue or derives ageing. Invoice filter labels count items only. Chart sizing uses returned numeric amounts/counts, without creating new business values. The only new arithmetic is email preview sizing; local time formatting is for approval confirmation, not invoice dates.

## Not signed off
- Live draft/invoice/exception/buyer/activity read acceptance needs consistent n8n replies.
- Live sending, rejection and inbox delivery were not exercised; the original two drafts were preserved.
- Run-now was not triggered, and invitation delivery was not tested with an actual recipient.
- A final deep scan must assess the saved completed implementation; the basic scan is not comprehensive security sign-off.