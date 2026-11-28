import { createFileRoute } from "@tanstack/react-router";
import { InvoicesContent } from "@/components/InvoicesContent";

export const Route = createFileRoute("/_authenticated/invoices")({
  validateSearch: (search: Record<string, unknown>) => ({ group: typeof search["group"] === "string" ? search["group"] : "" }),
  head: () => ({
    meta: [
      { title: "Invoices — DueDay" },
      { name: "description", content: "All open invoices and their status." },
      { property: "og:title", content: "Invoices — DueDay" },
      { property: "og:description", content: "All open invoices and their status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InvoicesPage,
});

function InvoicesPage() { const { group } = Route.useSearch(); const navigate = Route.useNavigate(); return <InvoicesContent group={group} onGroup={value => navigate({ search: { group: value } })} />; }
