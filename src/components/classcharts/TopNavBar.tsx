import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, HelpCircle, LogOut, Settings, ShieldCheck, Printer, Eye } from "lucide-react";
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

  const navItems = [
    { label: "CLASSES", to: "/classes" as const, match: (path: string) => path.startsWith("/classes") },
    { label: "ACTIVITY", to: "/activity" as const, match: (path: string) => path.startsWith("/activity") },
    { label: "PUPILS", to: "/pupils" as const, match: (path: string) => path.startsWith("/pupils") },
    { label: "DETENTIONS", to: "/detentions" as const, match: (path: string) => path.startsWith("/detentions") },
    { label: "INCIDENTS", to: "/incident-reports" as const, match: (path: string) => path.startsWith("/incident-reports") },
    ...(can("view_analytics") ? [{ label: "ANALYTICS", to: "/analytics" as const, match: (path: string) => path.startsWith("/analytics") }] : []),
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
      <header className="sticky top-0 z-40 w-full bg-[#1e88e5] text-white shadow-md border-b border-[#1976d2]">
        <div className="mx-auto flex min-h-12 max-w-7xl items-center justify-between px-3 py-1 sm:px-4 sm:py-0">
          <div className="flex items-center gap-4 sm:gap-6">
            <Link to="/classes" className="flex shrink-0 items-center gap-2 py-1.5">
              <ClassChartsWordmark />
              <span className="hidden max-w-44 truncate border-l border-white/30 pl-2 text-xs text-white/80 font-medium md:inline-block">
                {schoolName}
              </span>
            </Link>

            <nav className="hidden items-center gap-1 sm:flex" aria-label="Main navigation">
              {navItems.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`rounded px-3 py-1.5 text-xs font-bold tracking-wider transition-colors ${
                      active
                        ? "bg-[#1565c0] text-white"
                        : "text-white/90 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="hidden items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-white lg:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-white" /> {staffName} · {staffRole}
            </span>

            <Popover onOpenChange={(open) => open && unreadAlertCount > 0 && markAllAlertsRead()}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="relative rounded p-1.5 text-white/90 hover:bg-white/10 hover:text-white"
                  aria-label="Intelligence alerts"
                >
                  <Bell className="h-4 w-4" />
                  {unreadAlertCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f44336] px-1 text-[10px] font-bold text-white">
                      {unreadAlertCount}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0 text-gray-900 bg-white shadow-xl border border-gray-200">
                <div className="flex items-center justify-between border-b border-gray-200 px-3 py-2 bg-gray-50">
                  <span className="text-xs font-bold text-gray-900">Pastoral Intelligence Alerts</span>
                  <span className="text-[11px] text-gray-500">{alerts.length} total</span>
                </div>
                <div className="max-h-72 divide-y divide-gray-100 overflow-y-auto">
                  {alerts.length === 0 ? (
                    <p className="p-4 text-center text-xs text-gray-500">No intelligence alerts yet.</p>
                  ) : (
                    alerts.slice(0, 12).map((alert) => (
                      <Link
                        key={alert.id}
                        to="/pupils/$pupilId"
                        params={{ pupilId: alert.pupilId }}
                        className="block px-3 py-2.5 hover:bg-gray-50"
                      >
                        <p className="text-xs font-bold text-red-600">{alert.ruleName}</p>
                        <p className="mt-0.5 text-xs text-gray-800">{alert.summary}</p>
                        <p className="mt-1 text-[11px] text-gray-500">Notified: {alert.informedStaff}</p>
                      </Link>
                    ))
                  )}
                </div>
              </PopoverContent>
            </Popover>

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="rounded p-1.5 text-white/90 hover:bg-white/10 hover:text-white"
              aria-label="Staff guide"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            {canOpenSettings && (
              <Link
                to="/settings"
                className={`rounded p-1.5 hover:bg-white/10 hover:text-white ${
                  pathname === "/settings" ? "bg-white/20 text-white" : "text-white/90"
                }`}
                aria-label="School settings"
              >
                <Settings className="h-4 w-4" />
              </Link>
            )}

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-white/90 hover:bg-white/10 hover:text-white"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Sign out</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <nav className="flex items-center justify-around border-t border-white/20 bg-[#1976d2] px-2 py-1 sm:hidden">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`rounded px-2.5 py-1 text-xs font-bold transition-colors ${
                item.match(pathname) ? "bg-[#0d47a1] text-white" : "text-white/80"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-w-md bg-white text-gray-900 border border-gray-200">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Hargrave Staff Guide</DialogTitle>
          </DialogHeader>
          <ul className="space-y-2 text-sm text-gray-600">
            <li><strong className="text-gray-900">My classes:</strong> Open your assigned forms and subject classes.</li>
            <li><strong className="text-gray-900">Awards:</strong> Click a pupil to award positive or negative behaviour, or use Award Multiple.</li>
            <li><strong className="text-gray-900">Seating plans:</strong> Use Rearrange or drag desks to position pupils in your room.</li>
            <li><strong className="text-gray-900">Incidents:</strong> Fill in a student or staff incident report on screen, or print a blank sheet.</li>
            <li><strong className="text-gray-900">End Class:</strong> Review positive/negative distribution and trends before saving.</li>
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
