import { useState, type ComponentType, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from "recharts";
import { Wallet, AlertCircle, Percent, CheckSquare, ArrowRight } from "lucide-react";
import { useDueday } from "@/lib/use-dueday";
import { GROUP_ORDER, type SummaryData, type QueueItem, type Buyer, type ExceptionItem } from "@/lib/dueday-model";
import { PageScaffold } from "./PageScaffold";
import { DuedayReadState, EmptyState } from "./DuedayReadState";
import { StatusChip } from "./StatusChip";
import { Switch } from "./ui/switch";
import { useDemoMode } from "@/lib/use-demo-mode";

export const BOARDS = [
  { id: "cash", label: "Cash position" },
  { id: "pipeline", label: "Collections pipeline" },
  { id: "buyers", label: "Buyers" },
  { id: "exceptions", label: "Exceptions" },
] as const;
export type BoardId = (typeof BOARDS)[number]["id"];

const GROUP_FILL: Record<string, string> = {
  drafted: "var(--brand)", your_call: "var(--overdue-ink)", on_hold: "var(--warn)",
  watching: "var(--sky-foreground)", no_action: "var(--muted-foreground)", bad_data: "var(--destructive)",
};
const SEGMENT_FILL: Record<string, string> = {
  "Usually pays on time": "var(--ok)", "Mixed record": "var(--brand)", "Often pays late": "var(--accent-peach)", "New buyer": "var(--muted-foreground)",
};
const tooltipStyle = { background: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)", borderRadius: 12 };

function Card({ title, caption, children }: { title: string; caption?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-card p-5 shadow-card">
      <h2 className="text-base font-semibold">{title}</h2>
      {caption && <p className="mt-1 text-xs text-muted-foreground">{caption}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Kpi({ icon: Icon, label, value, sub, tone = "card", extra }: { icon: ComponentType<{ className?: string }>; label: string; value: ReactNode; sub?: ReactNode; tone?: "card" | "peach" | "blue"; extra?: ReactNode }) {
  const cls = tone === "peach" ? "bg-peach text-peach-foreground" : tone === "blue" ? "bg-info text-info-foreground" : "bg-card shadow-card";
  return (
    <div className={`flex min-w-0 items-start gap-3 rounded-2xl p-4 ${cls}`}>
      <Icon className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs opacity-80">{label}</p>
        <p className="num mt-1 break-words text-xl font-semibold">{value ?? "—"}</p>
        {sub && <p className="num mt-1 text-xs opacity-80">{sub}</p>}
      </div>
      {extra}
    </div>
  );
}

/** Ring fill comes from the API's share text; no arithmetic on money. */
function Ring({ shareText }: { shareText?: string }) {
  const pct = Math.max(0, Math.min(100, parseFloat(shareText ?? "") || 0));
  return (
    <svg viewBox="0 0 36 36" className="size-10 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--border)" strokeWidth="3" />
      <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--overdue-ink)" strokeWidth="3" strokeDasharray={`${pct} 100`} strokeLinecap="round" />
    </svg>
  );
}

export function DashboardsContent({ board, onBoard }: { board: BoardId; onBoard: (b: BoardId) => void }) {
  const summary = useDueday<SummaryData>("summary", undefined, board === "cash" || board === "pipeline");
  const data = summary.data?.ok ? summary.data : null;
  const snapshot = data?.snapshot;
  const demo = useDemoMode();
  return (
    <PageScaffold title="Dashboards" money>
      {snapshot && (
        <span className={`inline-block rounded-full px-3 py-1 text-xs ${snapshot.reconciles ? "bg-success text-success-foreground" : "bg-amber text-amber-foreground"}`}>
          {snapshot.reconciles ? (demo ? "Sample figures ✓" : "Reconciles with n8n ✓") : "Does not reconcile. Tell the team."}
        </span>
      )}
      <div role="tablist" aria-label="Boards" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {BOARDS.map((b) => (
          <button key={b.id} role="tab" aria-selected={board === b.id} onClick={() => onBoard(b.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${board === b.id ? "bg-primary bg-brand-grad text-primary-foreground" : "bg-card text-muted-foreground shadow-card hover:text-foreground"}`}>
            {b.label}
          </button>
        ))}
      </div>
      {(board === "cash" || board === "pipeline") && (
        <DuedayReadState pending={summary.isPending} error={summary.error} hasData={!!data} note={summary.refreshNote} retry={summary.refetch}>
          {data && (board === "cash" ? <CashBoard data={data} /> : <PipelineBoard data={data} />)}
        </DuedayReadState>
      )}
      {board === "buyers" && <BuyersBoard />}
      {board === "exceptions" && <ExceptionsBoard />}
    </PageScaffold>
  );
}

function CashBoard({ data }: { data: SummaryData }) {
  const [showEmpty, setShowEmpty] = useState(false);
  const s = data.snapshot;
  const aging = (s.aging ?? []).filter((b) => showEmpty || b.amount !== 0);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={Wallet} label="Outstanding" value={s.total_outstanding_text} sub={s.total_outstanding_short} />
        <Kpi icon={AlertCircle} label="Overdue" value={s.total_overdue_text} tone="peach" />
        <Kpi icon={Percent} label="Overdue share" value={s.overdue_share_text} extra={<Ring shareText={s.overdue_share_text} />} />
        <Link to="/approvals" className="block rounded-2xl transition-transform hover:-translate-y-px">
          <Kpi icon={CheckSquare} label="Waiting for approval" tone="blue" value={`${data.waiting_count} reminders`} sub={data.waiting_amount_text} />
        </Link>
      </div>
      <Card title="Ageing" caption="How long the money has been owed. Overdue buckets are shown in peach.">
        <label className="mb-3 flex items-center gap-2 text-xs text-muted-foreground"><Switch checked={showEmpty} onCheckedChange={setShowEmpty} />Show empty buckets</label>
        <div className="h-[220px] w-full md:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={aging} layout="vertical" margin={{ left: 4, right: 8 }}>
              <XAxis type="number" hide />
              <YAxis dataKey="label" type="category" width={100} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(_v, _n, item) => item.payload.amount_text} contentStyle={tooltipStyle} />
              <Bar dataKey="amount" isAnimationActive={false} radius={6}>
                {aging.map((b) => { const pos = (s.aging ?? []).findIndex((x) => x.label === b.label); return <Cell key={b.label} fill={b.overdue ? (pos >= (s.aging ?? []).length - 2 ? "var(--destructive)" : "var(--overdue-ink)") : "var(--muted-foreground)"} />; })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">{aging.map((b) => <p key={b.label} className="num">{b.label}: {b.amount_text}</p>)}</div>
      </Card>
      <Card title="Top exposures" caption="The buyers who owe the most, as n8n ranks them.">
        <ol className="space-y-3">
          {s.top_exposures?.map((item, i) => (
            <li key={item} className="flex items-start gap-3 text-sm">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">{i + 1}</span>
              <span className="num">{item}</span>
            </li>
          ))}
        </ol>
        {!s.top_exposures?.length && <EmptyState>No exposures listed.</EmptyState>}
      </Card>
    </div>
  );
}

function PipelineBoard({ data }: { data: SummaryData }) {
  const navigate = useNavigate();
  const demo = useDemoMode();
  const approvals = useDueday<{ waiting: QueueItem[]; decided: QueueItem[] }>("approvals");
  const a = approvals.data?.ok ? approvals.data : null;
  const slices = GROUP_ORDER.map((g) => ({ group: g, ...(data.groups?.[g] ?? { label: "", count: 0, amount_text: "" }) })).filter((x) => x.count > 0);
  const decided = a?.decided ?? [];
  return (
    <div className="space-y-4">
      <Card title="The 7-stage flow" caption={demo ? "Sample workflow snapshot." : "This is the n8n workflow, live."}>
        <ol className="grid gap-2 lg:grid-cols-7">
          {data.pipeline?.map((step) => {
            const glow = step.stage === 5 && data.waiting_count > 0;
            return (
              <li key={step.stage} className={`flex items-center gap-3 rounded-xl border p-3 lg:block ${glow ? "border-peach-foreground bg-peach shadow-[0_0_0_4px_var(--overdue-bg)]" : "border-border"}`}>
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary bg-brand-grad text-xs font-semibold text-primary-foreground">{step.stage}</span>
                <div className="min-w-0 lg:mt-2">
                  <p className="text-xs font-medium">{step.label}</p>
                  <p className="num mt-0.5 text-sm font-semibold">{step.value}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-xs text-muted-foreground">Test inbox only</p>
      </Card>
      <Card title="What DueDay decided today" caption="Each slice is a group of invoices. Tap one to see those invoices.">
        <div className="grid items-center gap-4 md:grid-cols-2">
          <div className="relative h-[220px] w-full md:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={slices} dataKey="count" nameKey="label" innerRadius="60%" outerRadius="90%" paddingAngle={2} isAnimationActive={false}
                  onClick={(d: { payload?: { group?: string } }) => { const g = d?.payload?.group; if (g) navigate({ to: "/invoices", search: { group: g } }); }}>
                  {slices.map((s) => <Cell key={s.group} fill={GROUP_FILL[s.group]} className="cursor-pointer" />)}
                </Pie>
                <Tooltip formatter={(_v, _n, item) => `${item.payload.count} · ${item.payload.amount_text}`} contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="num text-2xl font-semibold">{data.invoices_read}</span>
              <span className="text-xs text-muted-foreground">invoices</span>
            </div>
          </div>
          <ul className="divide-y divide-border">
            {slices.map((s) => (
              <li key={s.group}>
                <Link to="/invoices" search={{ group: s.group }} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                  <span className="size-2.5 rounded-full" style={{ background: GROUP_FILL[s.group] }} />
                  <span className="font-medium">{s.label}</span>
                  <span className="text-muted-foreground">· {s.count}</span>
                  <span className="num ml-auto">{s.amount_text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Card>
      <Card title="Reminder decisions" caption="Counted from the approval queue.">
        <DuedayReadState pending={approvals.isPending} error={approvals.error} hasData={!!a} note={approvals.refreshNote} retry={approvals.refetch}>
          <div className="grid grid-cols-3 gap-2">
            {[["Waiting", a?.waiting?.length ?? 0], ["Sent", decided.filter((d) => d.status?.toLowerCase() === "sent").length], ["Rejected", decided.filter((d) => d.status?.toLowerCase() === "rejected").length]].map(([l, n]) => (
              <div key={l} className="rounded-xl bg-muted p-3 text-center"><p className="num text-2xl font-semibold">{n}</p><p className="text-xs text-muted-foreground">{l}</p></div>
            ))}
          </div>
          <ul className="mt-4 divide-y divide-border">
            {decided.slice(0, 5).map((d, i) => (
              <li key={d.action_key ?? i} className="flex flex-wrap items-center gap-2 py-3 text-sm">
                <span className="font-medium">{d.buyer_name}</span>
                <StatusChip status={d.status} label={d.status_label} />
                <span className="num w-full text-xs text-muted-foreground">{d.approver} · {d.approved_at_text}</span>
              </li>
            ))}
          </ul>
          {!decided.length && <EmptyState>No decisions yet.</EmptyState>}
          <p className="text-xs text-muted-foreground">Test inbox only</p>
        </DuedayReadState>
      </Card>
    </div>
  );
}

function BuyersBoard() {
  const navigate = useNavigate();
  const q = useDueday<{ items: Buyer[] }>("buyers");
  const items = q.data?.ok ? q.data.items ?? [] : [];
  const top = items.slice(0, 8);
  const segments = [...new Set(top.map((b) => b.segment_label))];
  return (
    <DuedayReadState pending={q.isPending} error={q.error} hasData={!!q.data} note={q.refreshNote} retry={q.refetch}>
      <div className="space-y-4">
        <Card title="Who owes the most" caption="The first eight buyers in n8n's Buyers list, coloured by payment record.">
          <div className="h-[260px] w-full md:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top} layout="vertical" margin={{ left: 4, right: 8 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="buyer_name" type="category" width={120} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(_v, _n, item) => item.payload.exposure_text} contentStyle={tooltipStyle} />
                <Bar dataKey="exposure" isAnimationActive={false} radius={6}>
                  {top.map((b) => <Cell key={b.buyer_id} fill={SEGMENT_FILL[b.segment_label] ?? "var(--muted-foreground)"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
            {segments.map((s) => <span key={s} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: SEGMENT_FILL[s] ?? "var(--muted-foreground)" }} />{s}</span>)}
          </div>
        </Card>
        <Card title="All buyers">
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs text-muted-foreground"><tr className="border-b border-border">{["Buyer", "Record", "Open", "Owed", "Promises", "Average delay"].map((h) => <th key={h} className="px-5 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {items.map((b) => (
                  <tr key={b.buyer_id} tabIndex={0} onClick={() => navigate({ to: "/buyers/$id", params: { id: b.buyer_id } })} onKeyDown={(e) => { if (e.key === "Enter") navigate({ to: "/buyers/$id", params: { id: b.buyer_id } }); }} className="cursor-pointer border-b border-border last:border-0 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none">
                    <td className="px-5 py-3 font-medium">{b.buyer_name}</td>
                    <td className="px-5 py-3"><span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{b.segment_label}</span></td>
                    <td className="num px-5 py-3">{b.open_invoices}</td>
                    <td className="num px-5 py-3 font-semibold">{b.exposure_text}</td>
                    <td className="px-5 py-3 text-muted-foreground">{b.promises_text ?? "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{b.avg_delay_text ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!items.length && <EmptyState>No buyers to show.</EmptyState>}
          <p className="mt-3 text-xs text-muted-foreground">Buyer history is illustrative (synthetic).</p>
        </Card>
      </div>
    </DuedayReadState>
  );
}

function countBy<T>(items: T[], key: (i: T) => string | undefined) {
  const m = new Map<string, number>();
  for (const i of items) { const k = key(i); if (k) m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m.entries()];
}

function ExceptionsBoard() {
  const q = useDueday<{ items: ExceptionItem[] }>("exceptions");
  const items = q.data?.ok ? q.data.items ?? [] : [];
  const open = items.filter((i) => !i.status_label || i.status_label.toLowerCase() === "open");
  return (
    <DuedayReadState pending={q.isPending} error={q.error} hasData={!!q.data} note={q.refreshNote} retry={q.refetch}>
      <div className="space-y-4">
        <Card title="By type" caption="How many exceptions of each kind.">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {countBy(items, (i) => i.type_label).map(([l, n]) => <div key={l} className="rounded-xl bg-amber p-3 text-amber-foreground"><p className="num text-2xl font-semibold">{n}</p><p className="text-xs">{l}</p></div>)}
          </div>
          {!items.length && <EmptyState>No exceptions.</EmptyState>}
        </Card>
        {items.some((i) => i.status_label) && (
          <Card title="Open and resolved">
            <div className="grid grid-cols-2 gap-2">
              {countBy(items, (i) => i.status_label).map(([l, n]) => <div key={l} className="rounded-xl bg-muted p-3"><p className="num text-2xl font-semibold">{n}</p><p className="text-xs text-muted-foreground">{l}</p></div>)}
            </div>
          </Card>
        )}
        <Card title="Open exceptions" caption="Reminders are paused on these until they are resolved.">
          <div className="divide-y divide-border">
            {open.map((item, i) => (
              <article key={item.exception_id ?? i} className="space-y-1.5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-amber px-2 py-0.5 text-xs text-amber-foreground">{item.type_label}</span><span className="num font-semibold">{item.amount_held_text}</span></div>
                <h3 className="font-medium">{item.buyer_name}</h3>
                <p className="num text-xs text-muted-foreground">{item.invoice_id} · {item.owner} · {item.opened_text}</p>
                <p className="text-sm text-muted-foreground">{item.note}</p>
              </article>
            ))}
          </div>
          {!open.length && <EmptyState>No open exceptions.</EmptyState>}
          <Link to="/needs-attention" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Needs attention<ArrowRight className="size-4" /></Link>
        </Card>
      </div>
    </DuedayReadState>
  );
}
