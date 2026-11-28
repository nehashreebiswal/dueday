import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, LayoutDashboard, CheckSquare, FileText, Home, LogOut, ScrollText, Store, Plug } from "lucide-react";
import type { ComponentType } from "react";
import { clearPersona, getPersona } from "@/lib/demo-persona";
import { AppHeader } from "@/components/AppHeader";
import { ApiError } from "@/components/ApiError";
import { accessQuery, shellQuery, type Access } from "@/lib/shell-data";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ search }) => {
    const persona = getPersona();
    if (!persona) throw redirect({ to: "/auth", search: search.live === 1 ? { live: 1 } : {} });
    return { user: { id: persona.name } };
  },
  component: Shell,
});

type Tab = { to: "/today" | "/approvals" | "/invoices" | "/needs-attention" | "/dashboards"; label: string; short: string; icon: ComponentType<{ className?: string }>; badge?: boolean };
const TABS: Tab[] = [
  { to: "/today", label: "Today", short: "Today", icon: Home },
  { to: "/approvals", label: "Approvals", short: "Approvals", icon: CheckSquare, badge: true },
  { to: "/invoices", label: "Invoices", short: "Invoices", icon: FileText },
  { to: "/needs-attention", label: "Needs attention", short: "Attention", icon: AlertTriangle },
  { to: "/dashboards", label: "Dashboards", short: "Boards", icon: LayoutDashboard },
];

const ROLE_LABEL = { owner: "Owner", accounts: "Accounts" } as const;

function RoleChip({ role }: { role: "owner" | "accounts" }) {
  return (
    <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
      {ROLE_LABEL[role]}
    </span>
  );
}

function CountBadge({ n }: { n: number | undefined }) {
  if (!n) return null;
  return (
    <span className="tabular-nums min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] font-semibold leading-5 text-primary-foreground">
      {n}
    </span>
  );
}

function Shell() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const access = useQuery(accessQuery(user.id));
  const shell = useQuery({ ...shellQuery, enabled: !!access.data });

  const reply = shell.data;
  const supplier = reply?.meta?.supplier_name;
  const waiting = reply?.ok ? reply.waiting_count : undefined;

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    clearPersona();
    navigate({ to: "/auth", replace: true });
  }

  if (access.isLoading) {
    return <div className="min-h-screen bg-background" />;
  }
  if (access.error || !access.data) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader right={<button onClick={signOut} className="text-sm text-muted-foreground hover:text-foreground">Switch person</button>} />
        <main className="mx-auto max-w-md px-4 py-10">
          {access.error ? (
            <ApiError message="We couldn't check your access just now. Please try again." />
          ) : (
            <div className="rounded-2xl bg-card p-6 text-foreground shadow-card">Your access is not set up yet. Ask Ramesh.</div>
          )}
        </main>
      </div>
    );
  }

  const me = access.data;

  return (
    <div className="min-h-screen bg-background">
      <AppHeader supplier={supplier} right={<UserMenu me={me} onSignOut={signOut} />} />
      <div className="flex">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 border-r border-border bg-card p-3 md:block">
          <nav className="space-y-1">
            {TABS.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                activeProps={{ className: "bg-accent text-accent-foreground hover:bg-accent hover:text-accent-foreground" }}
              >
                <t.icon className="size-4" />
                <span className="flex-1">{t.label}</span>
                {t.badge && <CountBadge n={waiting} />}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 pb-20 md:pb-8">
          {reply && !reply.ok && (
            <div className="px-4 pt-4 md:px-8">
              <ApiError message={reply.message} />
            </div>
          )}
          {shell.error && (
            <div className="px-4 pt-4 md:px-8">
              <ApiError message={shell.error.message} />
            </div>
          )}
          <Outlet />
        </main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        {TABS.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            className="relative flex flex-col items-center gap-0.5 px-1 py-2 text-[11px] font-medium text-muted-foreground"
            activeProps={{ className: "text-primary" }}
          >
            <span className="relative">
              <t.icon className="size-5" />
              {t.badge && !!waiting && (
                <span className="absolute -right-2.5 -top-1.5">
                  <CountBadge n={waiting} />
                </span>
              )}
            </span>
            {t.short}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function UserMenu({ me, onSignOut }: { me: NonNullable<Access>; onSignOut: () => void }) {
  const initials = me.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-full py-1 pl-1 pr-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:pr-2">
        <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{initials}</span>
        <span className="hidden max-w-40 truncate font-medium text-foreground sm:inline">{me.name}</span>
        <RoleChip role={me.role} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="font-medium text-foreground">{me.name}</div>
          <div className="text-xs text-muted-foreground">{ROLE_LABEL[me.role]}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/buyers"><Store className="size-4" />Buyers</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/audit"><ScrollText className="size-4" />Audit trail</Link></DropdownMenuItem>
        {me.role === "owner" && (
          <DropdownMenuItem asChild><Link to="/debug"><Plug className="size-4" />Connection check</Link></DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onSignOut}><LogOut className="size-4" />Switch person</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
