# DueDay R1 loading safeguards

## Places that can request DueDay data
- Signed-in shell: summary for the supplier, figures and approval count; shares the Today/Dashboards summary cache.
- Today: summary; manual run-now button sends once, with no timed refresh.
- Approvals: approvals list.
- Draft review: exact draft read; explicit approve/reject; one non-retrying draft check after an uncertain decision.
- Invoices: invoices list.
- Needs attention: invoices, then exceptions after invoice success.
- Dashboards: summary for Cash position; summary then approvals for Collections pipeline; buyers only for Buyers; exceptions only for Exceptions.
- Buyers list: buyers; Buyer profile: exact buyer.
- Audit: activity.
- Figures bar Refresh: only the current screen's views, sequentially; twenty-second cooldown.
- Empty/error screen Try again: only that screen's query.
- Connection check: explicitly selected read view, through the same queue and read retry policy.
- Successful decisions: invalidate summary and approvals without refetch; invalidate/refetch only the visible draft. Other screens update when next opened.

All calls pass through `requestDueday`'s concurrency-one queue. Identical pending requests share their promise. Reads alone can retry twice, after eight and twenty seconds plus up to two seconds jitter. Decide and run-now never automatically retry. The reconciliation draft read also never retries.

## Removed automatic triggers
No interval, polling, focus, reconnect or prefetch refresh remains. Today has no delayed summary refetch. Auth-state invalidation marks queries stale without triggering background reads. Timers remaining in the loading flow only control messages, backoff, cooldown, uncertain-decision checks and network timeout.

## Evidence
- 83 tests passed across five suites, including queue concurrency/deduplication, retry timing/count, non-retry statuses, no write retries, current-screen targets, twenty-second cooldown, five-second reconciliation wait, sixty-second unconfirmed lock, and the sixty-second upstream timeout.
- Signed-in temporary owner: live Today returned ₹11,67,042; patient loading message appeared after three seconds; no runtime errors.
- Intercepted browser replies: Today → Approvals → Invoices → Dashboards → Today used three calls total and at most one in flight; focus/reconnect caused zero calls; Refresh showed a disabled cooldown label.
- Intercepted double-click: one decide call, both buttons disabled, navigation blocked, one draft status check, waiting-state amber message, controls unlocked.
- Mobile 360×800: no horizontal overflow.
- Latest build signal clean. Live drafts, emails, and run workflow were not changed during testing.

## Not performed
Part 2 is assigned by the uploaded document to the n8n owner. Google node retry settings and the nine-tab batchGet replacement were not changed. The referenced replacement JavaScript file was not attached. Part 3 contains demo-day operating instructions rather than app changes.