import { createFileRoute } from "@tanstack/react-router";
import { ApprovalsContent } from "@/components/ApprovalsContent";

export const Route = createFileRoute("/_authenticated/approvals")({
  head: () => ({
    meta: [
      { title: "Approvals — DueDay" },
      { name: "description", content: "Reminder drafts waiting for a named approver." },
      { property: "og:title", content: "Approvals — DueDay" },
      { property: "og:description", content: "Reminder drafts waiting for a named approver." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ApprovalsContent,
});
