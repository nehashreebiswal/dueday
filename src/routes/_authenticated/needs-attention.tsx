import { createFileRoute } from "@tanstack/react-router";
import { AttentionContent } from "@/components/AttentionContent";

export const Route = createFileRoute("/_authenticated/needs-attention")({
  head: () => ({
    meta: [
      { title: "Needs attention — DueDay" },
      { name: "description", content: "Invoices that need a decision or have bad data." },
      { property: "og:title", content: "Needs attention — DueDay" },
      { property: "og:description", content: "Invoices that need a decision or have bad data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AttentionContent,
});
