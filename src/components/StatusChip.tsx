import { cn } from "@/lib/utils";

type Tone = "info" | "peach" | "amber" | "sky" | "grey" | "danger" | "success";

const STATUS: Record<string, { label: string; tone: Tone }> = {
  // Invoice groups
  drafted: { label: "Reminder drafted", tone: "info" },
  your_call: { label: "Needs your call", tone: "peach" },
  on_hold: { label: "On hold", tone: "amber" },
  watching: { label: "Waiting on a promise", tone: "sky" },
  no_action: { label: "No action today", tone: "grey" },
  bad_data: { label: "Bad data", tone: "danger" },
  paid: { label: "Paid", tone: "success" },
  // Queue statuses
  waiting: { label: "Waiting for approval", tone: "peach" },
  approved: { label: "Approved, sending", tone: "info" },
  sent: { label: "Sent to test inbox", tone: "success" },
  rejected: { label: "Rejected", tone: "grey" },
  blocked: { label: "Blocked by checks", tone: "danger" },
  failed: { label: "Send failed", tone: "danger" },
};

const TONE: Record<Tone, string> = {
  info: "bg-info text-info-foreground",
  peach: "bg-peach text-peach-foreground",
  amber: "bg-amber text-amber-foreground",
  sky: "bg-sky text-sky-foreground",
  grey: "bg-muted text-muted-foreground",
  danger: "bg-danger-soft text-danger-soft-foreground",
  success: "bg-success text-success-foreground",
};

/** Maps a group or queue status value to its plain label. Unknown values show a neutral "Status unknown". */
export function StatusChip({ status, label, className }: { status: string; label?: string; className?: string }) {
  const s = STATUS[status?.toLowerCase()] ?? { label: "Status unknown", tone: "grey" as Tone };
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        TONE[s.tone],
        className,
      )}
    >
      {label || s.label}
    </span>
  );
}
