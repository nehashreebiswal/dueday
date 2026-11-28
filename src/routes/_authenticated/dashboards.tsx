import { createFileRoute } from "@tanstack/react-router";
import { DashboardsContent, BOARDS, type BoardId } from "@/components/DashboardsContent";

export const Route = createFileRoute("/_authenticated/dashboards")({
  validateSearch: (search: Record<string, unknown>): { board?: BoardId } => {
    const b = search["board"];
    return BOARDS.some((x) => x.id === b) ? { board: b as BoardId } : {};
  },
  head: () => ({
    meta: [
      { title: "Dashboards — DueDay" },
      { name: "description", content: "Cash position, collections pipeline, buyers and exceptions, straight from n8n." },
      { property: "og:title", content: "Dashboards — DueDay" },
      { property: "og:description", content: "Cash position, collections pipeline, buyers and exceptions, straight from n8n." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardsPage,
});

function DashboardsPage() {
  const { board } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <DashboardsContent board={board ?? "cash"} onBoard={(b) => navigate({ search: { board: b }, replace: true })} />;
}
