import { createFileRoute } from "@tanstack/react-router";
import { BuyersContent } from "@/components/BuyersContent";

export const Route = createFileRoute("/_authenticated/buyers")({
  head: () => ({
    meta: [
      { title: "Buyers — DueDay" },
      { name: "description", content: "Buyers and their payment history." },
      { property: "og:title", content: "Buyers — DueDay" },
      { property: "og:description", content: "Buyers and their payment history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BuyersContent,
});
