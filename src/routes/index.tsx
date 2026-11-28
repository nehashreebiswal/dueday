import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/today", search: search.live === 1 ? { live: 1 } : {} });
  },
  head: () => ({
    meta: [
      { title: "DueDay — Shree Packaging Works" },
      { name: "description", content: "Gentle, owner-approved reminders for overdue invoices." },
      { property: "og:title", content: "DueDay — Shree Packaging Works" },
      { property: "og:description", content: "Gentle, owner-approved reminders for overdue invoices." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
