import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/home")({
  head: () => ({
    meta: [
      { title: "Home — DueDay" },
      { name: "description", content: "Your DueDay workspace for owner-approved reminders." },
      { property: "og:title", content: "Home — DueDay" },
      { property: "og:description", content: "Your DueDay workspace for owner-approved reminders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/today" });
  },
});
