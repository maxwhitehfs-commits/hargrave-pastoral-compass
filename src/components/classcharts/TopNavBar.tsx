import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, HelpCircle, Settings, ShieldCheck, Trash2, Plus } from "lucide-react";
import { ClassChartsWordmark } from "./ClassChartsLogo";
import { useClassCharts } from "@/context/ClassChartsContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { BehaviourPolarity } from "@/types/classcharts";

export function TopNavBar() {
  const {
    schoolName,
    staffName,
    staffRole,
    alerts,
    unreadAlertCount,
    markAllAlertsRead,
    behaviourTypes,
    addBehaviourType,
    deleteBehaviourType,
    updateSchoolSettings,
  } = useClassCharts();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [schoolInput, setSchoolInput] = useState(schoolName);
  const [staffInput, setStaffInput] = useState(staffName);
  const [newBehLabel, setNewBehLabel] = useState("");
  const [newBehPolarity, setNewBehPolarity] = useState<BehaviourPolarity>("positive");
  const [newBehPoints, setNewBehPoints] = useState("1");

  // Hide standard topbar inside full-screen seating plan (which has its own ClassCharts class header)
  if (pathname.startsWith("/classes/") && pathname !== "/classes/") {
    return null;
  }

  const navItems = [
    { label: "Classes", to: "/classes" as const, match: (p: string) => p === "/" || p.startsWith("/classes") },
    { label: "Activity", to: "/activity" as const, match: (p: string) => p.startsWith("/activity") },
    { label: "Pupils", to: "/pupils" as const, match: (p: string) => p.startsWith("/pupils") },
    { label: "Analytics", to: "/analytics" as const, match: (p: string) => p.startsWith("/analytics") },
  ];

  const handleOpenSettings = () => {
    setSchoolInput(schoolName);
    setStaffInput(staffName);
    setSettingsOpen(true);
  };

  const handleAddBehaviour = () => {
    const clean = newBehLabel.trim();
    const pts = Math.max(1, Math.min(20, Number.parseInt(newBehPoints, 10) || 1));
    if (!clean) return;
    addBehaviourType({
      label: clean,
      polarity: newBehPolarity,
      points: newBehPolarity === "positive" ? pts : -pts,
      icon: newBehPolarity === "positive" ? "star" : "general",
    });
    setNewBehLabel("");
    setNewBehPoints("1");
  };

  return (
    <>
      <header className="cc-topbar sticky top-0 z-30 w-full">
        <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 sm:px-4 py-1.5 sm:py-0">
          <div className="flex items-center gap-4 sm:gap-6 min-w-0">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <ClassChartsWordmark />
              <span className="hidden md:inline-block border-l border-border pl-2.5 text-xs text-muted-foreground truncate max-w-44">
                {schoolName}
              </span>
            </Link>

            <nav className="hidden sm:flex items-center gap-1.5" aria-label="Main navigation">
              {navItems.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-2.5 py-1.5 text-sm rounded transition-colors ${
                      active
                        ? "font-semibold text-cc-blue bg-cc-blue-soft"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-cc-blue-soft px-2.5 py-1 text-xs font-medium text-cc-blue">
              <ShieldCheck className="h-3.5 w-3.5" />
              {staffName} · {staffRole}
            </span>

            <Popover onOpenChange={(open) => open && unreadAlertCount > 0 && markAllAlertsRead()}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="relative rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Intelligence alerts"
                >
                  <Bell className="h-5 w-5" />
                  {unreadAlertCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-cc-green px-1 text-[10px] font-bold text-primary-foreground">
                      {unreadAlertCount}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between border-b border-border px-3 py-2">
                  <span className="text-xs font-semibold text-foreground">Pastoral Intelligence Alerts</span>
                  <span className="text-[11px] text-muted-foreground">{alerts.length} total</span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-border">
                  {alerts.length === 0 ? (
                    <p className="p-4 text-xs text-muted-foreground text-center">No intelligence alerts yet.</p>
                  ) : (
                    alerts.slice(0, 12).map((alert) => (
                      <Link
                        key={alert.id}
                        to="/pupils/$pupilId"
                        params={{ pupilId: alert.pupilId }}
                        className="block px-3 py-2.5 hover:bg-muted/50"
                      >
                        <p className="text-xs font-semibold text-cc-red">{alert.ruleName}</p>
                        <p className="mt-0.5 text-xs text-foreground">{alert.summary}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground">Notified: {alert.informedStaff}</p>
                      </Link>
                    ))
                  )}
                </div>
              </PopoverContent>
            </Popover>

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Pastoral guide"
            >
              <HelpCircle className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleOpenSettings}
              className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="School settings"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>
        {/* Mobile navigation row */}
        <nav className="flex sm:hidden items-center justify-around border-t border-border bg-cc-surface px-2 py-1" aria-label="Mobile navigation">
          {navItems.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-2.5 py-1 text-xs rounded transition-colors ${
                  active
                    ? "font-semibold text-cc-blue bg-cc-blue-soft"
                    : "text-muted-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="cc-heading text-2xl">School &amp; Behaviour Settings</DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="school">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="school">School &amp; Pastoral Staff</TabsTrigger>
              <TabsTrigger value="policy">Behaviour Policy Types</TabsTrigger>
            </TabsList>
            <TabsContent value="school" className="space-y-4 pt-3">
              <div className="space-y-1.5">
                <Label htmlFor="cc-school-name">School Name</Label>
                <Input id="cc-school-name" value={schoolInput} onChange={(e) => setSchoolInput(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cc-staff-name">Your Pastoral Staff Name</Label>
                <Input id="cc-staff-name" value={staffInput} onChange={(e) => setStaffInput(e.target.value)} />
              </div>
              <div className="flex justify-end">
                <Button
                  className="cc-btn-green"
                  onClick={() => {
                    updateSchoolSettings(schoolInput, staffInput);
                    setSettingsOpen(false);
                  }}
                >
                  Save changes
                </Button>
              </div>
            </TabsContent>
            <TabsContent value="policy" className="space-y-3 pt-3">
              <div className="flex flex-wrap gap-2">
                <Input
                  placeholder="Behaviour label (e.g. Uniform Breach)"
                  value={newBehLabel}
                  onChange={(e) => setNewBehLabel(e.target.value)}
                  className="flex-1 min-w-44"
                />
                <select
                  aria-label="Polarity"
                  value={newBehPolarity}
                  onChange={(e) => setNewBehPolarity(e.target.value as BehaviourPolarity)}
                  className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                >
                  <option value="positive">Positive (+)</option>
                  <option value="negative">Negative (-)</option>
                </select>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={newBehPoints}
                  onChange={(e) => setNewBehPoints(e.target.value)}
                  className="w-16"
                  aria-label="Points"
                />
                <Button onClick={handleAddBehaviour} className="cc-btn-green gap-1">
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-border rounded border border-border">
                {behaviourTypes.map((b) => (
                  <div key={b.id} className="flex items-center justify-between px-3 py-1.5 text-sm">
                    <span className="flex items-center gap-2">
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-full ${
                          b.polarity === "positive" ? "bg-cc-green" : "bg-cc-red"
                        }`}
                      />
                      <span>{b.label}</span>
                      <span className="text-xs text-muted-foreground">
                        ({b.points > 0 ? `+${b.points}` : b.points})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteBehaviourType(b.id)}
                      className="text-muted-foreground hover:text-cc-red p-1"
                      aria-label={`Remove ${b.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="cc-heading text-2xl">Pastoral Role Guide</DialogTitle>
          </DialogHeader>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><strong className="text-foreground">Classes &amp; Forms:</strong> Open any of the 40 forms (7A–11H) or 80 random subject classes to drag seats, toggle SEN/FSM/EAL/Gifted badges, run AI Influences, or award behaviour.</li>
            <li><strong className="text-foreground">Activity Feed:</strong> Monitor school-wide positive points, negative incidents, and pink-highlighted detentions in real time.</li>
            <li><strong className="text-foreground">Pupils:</strong> Search all 1,200 students and view individual Pupil Reports, Parent Views, Reward Store, and Pastoral Notes.</li>
            <li><strong className="text-foreground">Analytics:</strong> Track deteriorating &amp; improving behaviour, generate custom breakdowns with CSV export, and manage automated Intelligence Events.</li>
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}