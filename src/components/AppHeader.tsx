import type { ReactNode } from "react";
import { DueDayLogo, SupplierMark, Wordmark } from "./Brand";
import { useDemoMode } from '@/lib/use-demo-mode';

export function AppHeader({ supplier, right }: { supplier?: string | undefined; right?: ReactNode }) {
  const name = supplier || "Shree Packaging Works";
  const demo = useDemoMode();
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border bg-card">
      <div className="flex h-full items-center justify-between gap-3 px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <DueDayLogo size={32} className="shrink-0" />
          <div className="min-w-0 leading-tight">
            <Wordmark className="text-lg" />
            <p className="truncate text-[11px] text-muted-foreground sm:hidden">for {name}</p>
          </div>
          <span className="hidden h-7 w-px bg-border sm:block" />
          <div className="hidden min-w-0 items-center gap-2 sm:flex">
            <SupplierMark size={28} className="shrink-0" />
            <span className="truncate text-sm font-medium text-foreground">{name}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-full bg-demo px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-demo-foreground"><span className="sm:hidden">{demo ? 'Demo' : 'Live'}</span><span className="hidden sm:inline">{demo ? 'Demo · sample data' : 'Live · demo data'}</span></span>
          <span className="hidden rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground lg:inline">{demo ? 'No emails sent' : 'Test inbox only'}</span>
          {right}
        </div>
      </div>
    </header>
  );
}
