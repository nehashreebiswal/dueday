import { createFileRoute } from "@tanstack/react-router";
import { TodayContent } from "@/components/TodayContent";

export const Route = createFileRoute("/_authenticated/today")({
  head: () => ({
    meta: [
      { title: "Today — DueDay" },
      { name: "description", content: "What needs doing today on overdue invoices." },
      { property: "og:title", content: "Today — DueDay" },
      { property: "og:description", content: "What needs doing today on overdue invoices." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TodayPage,
});

function TodayPage() { const { user } = Route.useRouteContext(); return <TodayContent userId={user.id} />; }
