import { createFileRoute, redirect } from "@tanstack/react-router";

// Demo sign-in hides user management; the profiles and roles tables are kept.
export const Route = createFileRoute("/_authenticated/users")({
  beforeLoad: () => { throw redirect({ to: "/today" }); },
});
