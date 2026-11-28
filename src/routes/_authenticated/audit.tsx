import { createFileRoute } from "@tanstack/react-router";
import { AuditContent } from "@/components/AuditContent";

export const Route = createFileRoute("/_authenticated/audit")({
  head: () => ({
    meta: [
      { title: "Audit trail — DueDay" },
      { name: "description", content: "Who decided what, and when." },
      { property: "og:title", content: "Audit trail — DueDay" },
      { property: "og:description", content: "Who decided what, and when." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuditContent,
});
