import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { DueDayLogo, SupplierMark, Wordmark } from "@/components/Brand";
import { ArrowRight, CalendarCheck, MessageSquareHeart, ShieldCheck } from "lucide-react";
import { PERSONAS, getPersona, setPersona, type Persona } from "@/lib/demo-persona";
import { useDemoMode } from '@/lib/use-demo-mode';

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Who's presenting? — DueDay" },
      { name: "description", content: "Choose who is presenting the DueDay demo." },
      { property: "og:title", content: "Who's presenting? — DueDay" },
      { property: "og:description", content: "Choose who is presenting the DueDay demo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const demo = useDemoMode();

  useEffect(() => {
    if (getPersona()) navigate({ to: "/today", replace: true });
  }, [navigate]);

  function choose(persona: Persona) {
    queryClient.clear();
    setPersona(persona);
    navigate({ to: "/today", replace: true });
  }

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[55fr_45fr]">
      <aside className="brand-pattern relative px-6 pb-14 pt-8 text-primary-foreground lg:flex lg:min-h-screen lg:flex-col lg:p-14">
        <div className="flex items-center gap-3">
          <DueDayLogo size={40} />
          <div>
            <Wordmark inverted className="text-2xl" />
            <p className="mt-0.5 flex items-center gap-1.5 text-sm opacity-80"><SupplierMark size={20} />for Shree Packaging Works</p>
          </div>
        </div>
        <h1 className="mt-8 max-w-xl text-[28px] font-extrabold leading-[1.1] tracking-tight lg:mt-14 lg:text-[40px]">Get paid on time. Keep every buyer.</h1>
        <p className="mt-5 hidden max-w-xl text-lg text-primary-foreground/85 lg:block">DueDay reads your invoices every morning, decides who needs a reminder, and drafts it in the right tone. Nothing goes out until you approve it.</p>
        <ul className="mt-8 hidden space-y-4 lg:block">
          {[[CalendarCheck, "Every invoice checked every morning"], [ShieldCheck, "Nothing is sent without your approval"], [MessageSquareHeart, "Warmer words for good buyers, firmer for late ones"]].map(([Icon, text]) => {
            const I = Icon as typeof CalendarCheck;
            return <li key={text as string} className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-primary-foreground/10"><I className="size-5" /></span>{text as string}</li>;
          })}
        </ul>
        <div className="mt-auto hidden pt-12 lg:block">
          <div className="rise-in w-80 -rotate-3 rounded-2xl bg-card p-5 text-foreground shadow-2xl">
            <div className="flex items-center gap-2"><SupplierMark size={28} /><span className="font-semibold">Payment reminder</span><span className="ml-auto rounded-full bg-peach px-2 py-0.5 text-xs font-medium text-peach-foreground">Overdue</span></div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {["INVOICE NO", "AMOUNT", "DUE DATE", "STATUS"].map((l) => <div key={l} className="rounded-lg bg-muted p-2.5"><p className="text-[10px] font-semibold tracking-wide text-muted-foreground">{l}</p><div className="mt-2 h-2.5 w-16 rounded bg-border" /></div>)}
            </div>
            <div className="mt-4 rounded-lg bg-primary bg-brand-grad py-2.5 text-center text-sm font-semibold text-primary-foreground">Pay now</div>
          </div>
          <p className="mt-4 text-xs text-primary-foreground/80">Illustration. Your real reminders appear once you choose a presenter.</p>
          <p className="mt-8 text-xs text-primary-foreground/70">{demo ? 'Demo · sample data · no emails sent' : 'Prototype · synthetic demo data · emails go to a test inbox only'}</p>
        </div>
      </aside>

      <main className="relative -mt-8 flex flex-col items-center px-4 pb-10 lg:mt-0 lg:justify-center lg:px-8">
        <div className="rise-in w-full max-w-[420px] rounded-[20px] bg-card p-6 shadow-card sm:p-10">
          <div className="mb-5 flex justify-center lg:hidden"><DueDayLogo size={48} /></div>
          <h2 className="text-[28px] font-bold leading-tight text-foreground">Who's presenting?</h2>
          <p className="mt-1 text-sm text-muted-foreground">Shree Packaging Works</p>
          <div className="mt-8 space-y-3">
            {PERSONAS.map((persona) => (
              <button
                key={persona.name}
                type="button"
                onClick={() => choose(persona)}
                className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{persona.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-foreground">Continue as {persona.name}</span>
                  <span className="block text-sm text-muted-foreground">{persona.role === "owner" ? "Owner" : "Accounts"} · can approve</span>
                </span>
                <ArrowRight className="size-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">{demo ? 'Demo mode · sample data · no emails sent' : 'Live connection · synthetic data · test inbox only'}</p>
        <span className="mt-3 rounded-full bg-demo px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-demo-foreground">Demo data</span>
      </main>
    </div>
  );
}
