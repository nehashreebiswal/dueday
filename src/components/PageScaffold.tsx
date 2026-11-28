import type { ReactNode } from "react";
import { FiguresBar } from "./FiguresBar";

export function PageScaffold({ title, money, children }: { title: string; money?: boolean; children?: ReactNode }) {
  return (
    <>
      {money && <FiguresBar />}
      <div className="mx-auto w-full max-w-4xl px-4 py-6 md:px-8">
        <h1 className="break-words text-2xl font-semibold text-foreground">{title}</h1>
        <div className="mt-5 space-y-4">
          {children ?? (
            <div className="rounded-2xl bg-card p-6 text-sm text-muted-foreground shadow-card">
              This screen arrives in a later step.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
