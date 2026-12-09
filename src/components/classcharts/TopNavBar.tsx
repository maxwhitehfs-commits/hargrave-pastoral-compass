import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, HelpCircle, LogOut, Settings, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { ClassChartsWordmark } from "./ClassChartsLogo";
import { useClassCharts } from "@/context/ClassChartsContext";
import { useAuth } from "@/context/AuthContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function TopNavBar() {
  const { schoolName, staffName, staffRole, alerts, unreadAlertCount, markAllAlertsRead, can } = useClassCharts();
  const { signOut } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [helpOpen, setHelpOpen] = useState(false);

  if (pathname.startsWith("/classes/") && pathname !== "/classes/") return null;

  const navItems = [
    { label: "Classes", to: "/classes" as const, match: (path: string) => path.startsWith("/classes") },
    { label: "Activity", to: "/activity" as const, match: (path: string) => path.startsWith("/activity") },
    { label: "Pupils", to: "/pupils" as const, match: (path: string) => path.startsWith("/pupils") },
    { label: "Detentions", to: "/detentions" as const, match: (path: string) => path.startsWith("/detentions") },
    ...(can("view_analytics") ? [{ label: "Analytics", to: "/analytics" as const, match: (path: string) => path.startsWith("/analytics") }] : []),
  ];
  const canOpenSettings = can("manage_staff") || can("manage_rules") || can("manage_policy");

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    toast.success("Signed out");
    await navigate({ to: "/auth", replace: true });
  };

  return (
    <>
      <header className="cc-topbar sticky top-0 z-30 w-full">
        <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-1.5 sm:px-4 sm:py-0">
          <div className="flex min-w-0 items-center gap-4 sm:gap-6">
            <Link to="/classes" className="flex shrink-0 items-center gap-2">
              <ClassChartsWordmark />
              <span className="hidden max-w-44 truncate border-l border-border pl-2.5 text-xs text-muted-foreground md:inline-block">{schoolName}</span>
            </Link>
            <nav className="hidden items-center gap-1.5 sm:flex" aria-label="Main navigation">
              {navItems.map((item) => {
                const active = item.match(pathname);
                return <Link key={item.to} to={item.to} className={`rounded px-2.5 py-1.5 text-sm transition-colors ${active ? "bg-cc-blue-soft font-semibold text-cc-blue" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"}`}>{item.label}</Link>;
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-cc-blue-soft px-2.5 py-1 text-xs font-medium text-cc-blue lg:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" /> {staffName} · {staffRole}
            </span>
            <Popover onOpenChange={(open) => open && unreadAlertCount > 0 && markAllAlertsRead()}>
              <PopoverTrigger asChild>
                <button type="button" className="relative rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Intelligence alerts">
                  <Bell className="h-5 w-5" />
                  {unreadAlertCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-cc-green px-1 text-[10px] font-bold text-primary-foreground">{unreadAlertCount}</span>}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between border-b border-border px-3 py-2"><span className="text-xs font-semibold text-foreground">Pastoral Intelligence Alerts</span><span className="text-[11px] text-muted-foreground">{alerts.length} total</span></div>
                <div className="max-h-72 divide-y divide-border overflow-y-auto">
                  {alerts.length === 0 ? <p className="p-4 text-center text-xs text-muted-foreground">No intelligence alerts yet.</p> : alerts.slice(0, 12).map((alert) => (
                    <Link key={alert.id} to="/pupils/$pupilId" params={{ pupilId: alert.pupilId }} className="block px-3 py-2.5 hover:bg-muted/50">
                      <p className="text-xs font-semibold text-cc-red">{alert.ruleName}</p><p className="mt-0.5 text-xs text-foreground">{alert.summary}</p><p className="mt-1 text-[11px] text-muted-foreground">Notified: {alert.informedStaff}</p>
                    </Link>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
            <button type="button" onClick={() => setHelpOpen(true)} className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Staff guide"><HelpCircle className="h-5 w-5" /></button>
            {canOpenSettings && <Link to="/settings" className={`rounded p-1.5 hover:bg-muted hover:text-foreground ${pathname === "/settings" ? "text-cc-blue" : "text-muted-foreground"}`} aria-label="School settings"><Settings className="h-5 w-5" /></Link>}
            <button type="button" onClick={() => void handleSignOut()} className="inline-flex items-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Sign out"><LogOut className="h-4 w-4" /><span className="hidden xl:inline">Sign out</span></button>
          </div>
        </div>
        <nav className="flex items-center justify-around border-t border-border bg-cc-surface px-2 py-1 sm:hidden" aria-label="Mobile navigation">
          {navItems.map((item) => <Link key={item.to} to={item.to} className={`rounded px-2.5 py-1 text-xs transition-colors ${item.match(pathname) ? "bg-cc-blue-soft font-semibold text-cc-blue" : "text-muted-foreground"}`}>{item.label}</Link>)}
        </nav>
      </header>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="cc-heading text-2xl">Hargrave Staff Guide</DialogTitle></DialogHeader>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><strong className="text-foreground">My classes:</strong> Open your assigned forms and subject classes. Staff with whole-school access can also use All classes.</li>
            <li><strong className="text-foreground">Awards:</strong> Choose a positive or negative behaviour, then add a note or skip it before saving.</li>
            <li><strong className="text-foreground">Settings:</strong> Permitted staff can manage roles, teachers, class assignments, behaviour policy and follow-up rules.</li>
            <li><strong className="text-foreground">Shared records:</strong> Awards and notes are visible to other staff and appear in Activity and Pupil Reports.</li>
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
