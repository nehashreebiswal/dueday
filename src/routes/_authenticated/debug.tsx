import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useSyncExternalStore } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { PageScaffold } from "@/components/PageScaffold";
import { ApiError } from "@/components/ApiError";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { accessQuery } from "@/lib/shell-data";
import { requestDueday, subscribeDueday, getDuedaySnapshot, getDuedayServerSnapshot } from "@/lib/dueday-api";
import { DUEDAY_VIEWS, type DuedayResult, type DuedayView } from "@/lib/dueday-contract";

export const Route = createFileRoute("/_authenticated/debug")({
  head: () => ({
    meta: [
      { title: "Connection check — DueDay" },
      { name: "description", content: "Owner-only checks of DueDay's latest workflow replies." },
      { property: "og:title", content: "Connection check — DueDay" },
      { property: "og:description", content: "Owner-only checks of DueDay's latest workflow replies." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DebugPage,
});

function DebugPage() {
  const { user } = Route.useRouteContext();
  const access = useQuery(accessQuery(user.id));
  const { calls } = useSyncExternalStore(subscribeDueday, getDuedaySnapshot, getDuedayServerSnapshot);
  const [id, setId] = useState("");
  const [busy, setBusy] = useState<DuedayView | null>(null);
  const [selected, setSelected] = useState<DuedayView | null>(null);
  const [result, setResult] = useState<DuedayResult | null>(null);

  async function check(view: DuedayView) {
    setBusy(view);
    setSelected(view);
    const params = { view, debug: true, ...((view === "draft" || view === "buyer") && id.trim() ? { id: id.trim() } : {}) };
    try { setResult(await requestDueday("read", params)); } finally { setBusy(null); }
  }

  if (access.isPending) return <PageScaffold title="Connection check"><p className="text-sm text-muted-foreground">Checking access…</p></PageScaffold>;
  if (access.error) return <PageScaffold title="Connection check"><ApiError message="We couldn't check your access just now. Please try again." /></PageScaffold>;
  if (access.data?.role !== "owner") return <PageScaffold title="Connection check"><p className="text-sm text-muted-foreground">Only the owner can check the connection.</p></PageScaffold>;

  return (
    <PageScaffold title="Connection check" money>
      <div className="max-w-lg space-y-2">
        <Label htmlFor="debug-id">Draft or buyer ID</Label>
        <Input id="debug-id" value={id} onChange={(event) => setId(event.target.value)} placeholder="BPIS-2026-112|DUE_DAY" className="tabular-nums" />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {DUEDAY_VIEWS.map((view) => (
          <Button key={view} variant={selected === view ? "default" : "outline"} disabled={busy !== null} onClick={() => void check(view)}>
            {busy === view ? <Loader2 className="motion-safe:animate-spin" /> : <RefreshCw />}{view}
          </Button>
        ))}
      </div>
      {calls.length > 0 && <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr>{['View', 'HTTP status', 'Code', 'Attempts', 'Seconds'].map(label => <th key={label} className="p-2">{label}</th>)}</tr></thead><tbody>{calls.map((call, index) => <tr key={index} className="border-t border-border"><td className="p-2">{call.view}</td><td className="p-2">{call.httpStatus || 'unavailable'}</td><td className="p-2">{call.code}</td><td className="p-2">{call.attempts}</td><td className="p-2">{(call.responseTimeMs / 1000).toFixed(1)}</td></tr>)}</tbody></table></div>}
      {result && (
        <section aria-live="polite" className="space-y-3 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <h2 className="font-semibold text-foreground">{selected}</h2>
            <span className="tabular-nums text-muted-foreground">HTTP {result.httpStatus || "unavailable"} · {!result.reply.ok ? result.reply.code ?? 'error' : 'ok'} · {result.attempts ?? 1} attempts · {(result.responseTimeMs / 1000).toFixed(1)} seconds</span>
          </div>
          {!result.reply.ok && <ApiError message={result.reply.message} />}
          {result.reply.ok && <pre aria-label="JSON reply" className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-all rounded-2xl border border-border bg-card p-4 font-mono text-xs leading-5 text-foreground shadow-card">{JSON.stringify(result.reply, null, 2)}</pre>}
        </section>
      )}
    </PageScaffold>
  );
}