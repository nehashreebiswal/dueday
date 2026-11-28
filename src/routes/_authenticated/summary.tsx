import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/summary")({
  beforeLoad: () => { throw redirect({ to: "/dashboards", search: { board: "cash" }, replace: true }); },
});
