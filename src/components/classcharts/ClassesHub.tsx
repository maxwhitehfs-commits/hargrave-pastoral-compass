import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  BarChart3,
  LayoutGrid,
  Search,
  ShieldCheck,
  Users,
  Activity,
  ChevronLeft,
  ChevronRight,
  Eye,
  PlusCircle,
  Copy,
  Check,
} from "lucide-react";
import { useClassCharts } from "@/context/ClassChartsContext";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { YearGroup, SchoolClass } from "@/types/classcharts";

// Authentic ClassCharts Subject Badges from Teacher Guide
function SubjectBadge({ subject, isForm }: { subject: string; isForm: boolean }) {
  const s = subject.toLowerCase();

  if (isForm) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-cc-blue bg-cc-blue-soft/30 text-cc-blue shadow-xs">
        <span className="text-xl font-black tracking-wider">FORM</span>
      </div>
    );
  }

  if (s.includes("math")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-pink-500 bg-pink-50 text-pink-600 shadow-xs">
        <span className="text-2xl font-black tracking-tight">1+2</span>
      </div>
    );
  }

  if (s.includes("eng")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-sky-500 bg-sky-50 text-sky-600 shadow-xs">
        <span className="text-2xl font-black italic tracking-tighter">AA</span>
      </div>
    );
  }

  if (s.includes("sci") || s.includes("bio") || s.includes("chem") || s.includes("phys")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-amber-500 bg-amber-50 text-amber-600 shadow-xs">
        <span className="text-xl font-bold">⚗️ Sci</span>
      </div>
    );
  }

  if (s.includes("art")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-purple-500 bg-purple-50 text-purple-600 shadow-xs">
        <span className="text-xl font-bold">🎨 Art</span>
      </div>
    );
  }

  if (s.includes("pe") || s.includes("sport") || s.includes("gym")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-emerald-500 bg-emerald-50 text-emerald-600 shadow-xs">
        <span className="text-xl font-black">PE</span>
      </div>
    );
  }

  if (s.includes("geo") || s.includes("hist") || s.includes("re")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-indigo-500 bg-indigo-50 text-indigo-600 shadow-xs">
        <span className="text-xl font-bold">🌍 Hum</span>
      </div>
    );
  }

  return (
    <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-slate-400 bg-slate-50 text-slate-700 shadow-xs">
      <span className="text-lg font-bold">{subject.slice(0, 4)}</span>
    </div>
  );
}

export function ClassesHub() {
  const {
    schoolName,
    staffName,
    staffRole,
    pupils,
    classes,
    events,
    alerts,
    myClassIds,
    can,
    dataLoading,
  } = useClassCharts();

  const [scope, setScope] = useState<"my" | "all">("my");
  const [tab, setTab] = useState<"all" | "forms" | "subjects">("all");
  const canViewAll = can("view_all_classes");
  const [yearFilter, setYearFilter] = useState<YearGroup | "all">("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  // Edit / Clone Class Dialog State
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [editedRoom, setEditedRoom] = useState("");
  const [clonedSuccess, setClonedSuccess] = useState(false);

  // Activity Feed Preview Modal State (matches image.png)
  const [showActivityPreview, setShowActivityPreview] = useState(false);
  const [activityPreviewAudience, setActivityPreviewAudience] = useState<"Parent" | "Pupil">("Parent");

  const subjects = useMemo(() => {
    const set = new Set(classes.filter((c) => !c.isForm).map((c) => c.subject));
    return Array.from(set).sort();
  }, [classes]);

  const stats = useMemo(() => {
    let pos = 0;
    let neg = 0;
    for (const p of pupils) {
      pos += p.positivePoints;
      neg += p.negativePoints;
    }
    const ratio = pos + neg > 0 ? Math.round((pos / (pos + neg)) * 100) : 100;
    const detentions = events.filter((e) => e.isDetention).length;
    const deteriorating = pupils.filter((p) => p.longTermPct - p.shortTermPct >= 20).length;
    return { ratio, detentions, deteriorating };
  }, [events, pupils]);

  const visibleClasses = useMemo(() => {
    if (scope === "all" && canViewAll) return classes;
    const assigned = new Set(myClassIds);
    return classes.filter((schoolClass) => assigned.has(schoolClass.id));
  }, [canViewAll, classes, myClassIds, scope]);

  const filteredClasses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleClasses.filter((c) => {
      if (tab === "forms" && !c.isForm) return false;
      if (tab === "subjects" && c.isForm) return false;
      if (yearFilter !== "all" && c.year !== yearFilter) return false;
      if (subjectFilter !== "all" && c.subject !== subjectFilter) return false;
      if (
        q &&
        !c.code.toLowerCase().includes(q) &&
        !c.subject.toLowerCase().includes(q) &&
        !c.teacher.toLowerCase().includes(q) &&
        !c.room.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [visibleClasses, search, subjectFilter, tab, yearFilter]);

  const featuredClass = visibleClasses.find((c) => c.code === "9Y3/Re") ?? visibleClasses[0];

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      {/* School Header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-border pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded bg-cc-blue-soft px-2.5 py-0.5 text-xs font-semibold text-cc-blue">
            <ShieldCheck className="h-3.5 w-3.5" />
            {staffRole} · {canViewAll ? "Whole-School Access" : "Assigned Classes"} ({staffName})
          </div>
          <h1 className="cc-heading mt-1.5 text-3xl sm:text-4xl">{schoolName}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {pupils.length.toLocaleString()} pupils across 40 form groups (7A–11H) and{" "}
            {classes.filter((c) => !c.isForm).length} subject classes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {featuredClass && (
            <Link
              to="/classes/$classId"
              params={{ classId: featuredClass.id }}
              className="cc-btn-green inline-flex items-center gap-2 rounded px-4 py-2 text-sm shadow-xs font-medium"
            >
              <LayoutGrid className="h-4 w-4" />
              Open {featuredClass.code} Seating Plan
            </Link>
          )}

          <button
            type="button"
            onClick={() => setShowActivityPreview(true)}
            className="inline-flex items-center gap-2 rounded border border-border bg-card px-3.5 py-2 text-sm font-medium text-foreground hover:bg-muted/60 transition-colors shadow-2xs"
          >
            <Eye className="h-4 w-4 text-cc-blue" />
            Activity feed preview
          </button>

          <Link
            to="/activity"
            className="inline-flex items-center gap-2 rounded border border-border bg-card px-3.5 py-2 text-sm font-medium text-foreground hover:bg-muted/60 transition-colors shadow-2xs"
          >
            <Activity className="h-4 w-4 text-cc-green-deep" />
            Live Activity
          </Link>

          {can("view_analytics") && (
            <Link
              to="/analytics"
              className="inline-flex items-center gap-2 rounded border border-border bg-card px-3.5 py-2 text-sm font-medium text-foreground hover:bg-muted/60 transition-colors shadow-2xs"
            >
              <BarChart3 className="h-4 w-4 text-cc-blue" />
              Pastoral Analytics
            </Link>
          )}
        </div>
      </section>

      {/* Pastoral Quick KPIs */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Link
          to="/pupils"
          className="rounded-md border border-border bg-card p-3.5 hover:border-cc-blue transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Whole-School Roll</span>
            <Users className="h-4 w-4 text-cc-blue" />
          </div>
          <p className="mt-1 text-2xl font-semibold text-foreground tabular-nums">
            {pupils.length.toLocaleString()}
          </p>
          <p className="text-[11px] text-muted-foreground">40 forms · Years 7–11</p>
        </Link>

        <Link
          to="/analytics"
          className="rounded-md border border-border bg-card p-3.5 hover:border-cc-green transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Positive Behaviour Ratio</span>
            <span className="h-2.5 w-2.5 rounded-full bg-cc-green" />
          </div>
          <p className="mt-1 text-2xl font-semibold text-cc-green-deep tabular-nums">{stats.ratio}%</p>
          <p className="text-[11px] text-muted-foreground">Whole-school weighted</p>
        </Link>

        <Link
          to="/activity"
          className="rounded-md border border-border bg-card p-3.5 hover:border-cc-red transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Logged Detentions</span>
            <AlertTriangle className="h-4 w-4 text-cc-red" />
          </div>
          <p className="mt-1 text-2xl font-semibold text-cc-red tabular-nums">{stats.detentions}</p>
          <p className="text-[11px] text-muted-foreground">{alerts.length} intelligence alerts</p>
        </Link>

        <Link
          to="/analytics"
          className="rounded-md border border-border bg-card p-3.5 hover:border-cc-orange transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Deteriorating Behaviour</span>
            <BarChart3 className="h-4 w-4 text-cc-orange" />
          </div>
          <p className="mt-1 text-2xl font-semibold text-cc-orange tabular-nums">
            {stats.deteriorating}
          </p>
          <p className="text-[11px] text-muted-foreground">Pupils needing pastoral check-in</p>
        </Link>
      </section>

      {/* Class Scope & Filters */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-md border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setScope("my")}
              className={`rounded px-4 py-2 text-sm font-medium transition-colors ${
                scope === "my" ? "bg-cc-blue text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              My classes ({classes.filter((schoolClass) => myClassIds.includes(schoolClass.id)).length})
            </button>
            {canViewAll && (
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`rounded px-4 py-2 text-sm font-medium transition-colors ${
                  scope === "all" ? "bg-cc-blue text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All classes ({classes.length})
              </button>
            )}
          </div>
          {dataLoading && <span className="text-xs text-muted-foreground">Refreshing shared school data…</span>}
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="inline-flex flex-wrap rounded border border-border bg-cc-surface p-0.5 self-start max-w-full">
            {(
              [
                { id: "all", label: `All (${visibleClasses.length})` },
                { id: "forms", label: `Form Groups (${visibleClasses.filter((c) => c.isForm).length})` },
                { id: "subjects", label: `Subject Classes (${visibleClasses.filter((c) => !c.isForm).length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === t.id ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search class, form, room, staff..."
                className="pl-8 h-9 text-sm"
              />
            </div>

            <select
              aria-label="Filter by year group"
              value={yearFilter}
              onChange={(e) =>
                setYearFilter(e.target.value === "all" ? "all" : (Number(e.target.value) as YearGroup))
              }
              className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
            >
              <option value="all">All Years (7–11)</option>
              <option value="7">Year 7</option>
              <option value="8">Year 8</option>
              <option value="9">Year 9</option>
              <option value="10">Year 10</option>
              <option value="11">Year 11</option>
            </select>

            {tab !== "forms" && (
              <select
                aria-label="Filter by subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
              >
                <option value="all">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Authentic ClassCharts Card Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Card 1: Authentic "All pupils" Card from Screenshot image-2.png */}
          <div className="flex flex-col justify-between rounded-sm border border-slate-200 bg-white p-4 text-center shadow-xs">
            <div>
              <h3 className="italic text-slate-600 font-medium text-base mb-3">All pupils</h3>
              <div className="flex justify-center my-3">
                <Users className="h-16 w-16 text-slate-400 stroke-[1.25]" />
              </div>
              <p className="text-4xl font-bold tracking-tight text-slate-900 my-2">
                {pupils.length.toLocaleString()}
              </p>
            </div>

            <div className="mt-4 pt-3 flex gap-2 justify-center">
              <Link
                to="/pupils"
                className="flex-1 rounded bg-emerald-600 hover:bg-emerald-700 py-1.5 px-3 text-xs font-semibold text-white transition-colors"
              >
                Display
              </Link>
              <Link
                to="/analytics"
                className="flex-1 rounded bg-sky-500 hover:bg-sky-600 py-1.5 px-3 text-xs font-semibold text-white transition-colors"
              >
                Reports
              </Link>
            </div>
          </div>

          {/* Cards 2+: Authentic Subject & Form Cards */}
          {filteredClasses.map((cls) => (
            <div
              key={cls.id}
              className="flex flex-col justify-between rounded-sm border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
            >
              <div>
                <h3 className="text-center font-bold text-slate-800 text-lg">{cls.code}</h3>
                <div className="mt-1 text-center text-xs text-slate-500 space-y-0.5">
                  <p>Pupils: {cls.pupilIds.length}/{cls.pupilIds.length}</p>
                  <p>Room: {cls.room}</p>
                </div>

                <div className="flex justify-center my-4">
                  <SubjectBadge subject={cls.subject} isForm={cls.isForm} />
                </div>
              </div>

              <div>
                <div className="flex gap-2 justify-center">
                  <Link
                    to="/classes/$classId"
                    params={{ classId: cls.id }}
                    className="flex-1 rounded bg-emerald-600 hover:bg-emerald-700 py-1.5 px-3 text-center text-xs font-semibold text-white transition-colors"
                  >
                    Start
                  </Link>
                  <Link
                    to="/analytics"
                    className="flex-1 rounded bg-sky-500 hover:bg-sky-600 py-1.5 px-3 text-center text-xs font-semibold text-white transition-colors"
                  >
                    Reports
                  </Link>
                </div>

                <div className="mt-2.5 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingClass(cls);
                      setEditedRoom(cls.room);
                      setClonedSuccess(false);
                    }}
                    className="text-xs font-medium text-orange-600 hover:text-orange-700 underline transition-colors cursor-pointer"
                  >
                    Edit class
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredClasses.length === 0 && (
          <div className="rounded border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            {visibleClasses.length === 0
              ? "No classes have been assigned to you yet. A staff manager can assign them in Settings → Staff."
              : "No classes or forms match your current filters."}
          </div>
        )}
      </section>

      {/* Authentic "Edit Class" Dialog (Teacher Guide p. 18-19, 24) */}
      <Dialog open={!!editingClass} onOpenChange={(open) => !open && setEditingClass(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Manage Class: {editingClass?.code}</DialogTitle>
          </DialogHeader>

          {editingClass && (
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Class Subject / Name</label>
                <Input value={editingClass.subject} readOnly className="bg-slate-50 text-sm" />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Assigned Room</label>
                <Input
                  value={editedRoom}
                  onChange={(e) => setEditedRoom(e.target.value)}
                  placeholder="e.g. Art Room 1, Lab 3"
                  className="text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Class Logo / Badge</label>
                <div className="flex items-center justify-center gap-4 rounded-md border border-slate-200 bg-slate-50 p-4">
                  <button
                    type="button"
                    className="rounded p-1 text-slate-500 hover:bg-slate-200"
                    title="Previous icon"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <SubjectBadge subject={editingClass.subject} isForm={editingClass.isForm} />
                  <button
                    type="button"
                    className="rounded p-1 text-slate-500 hover:bg-slate-200"
                    title="Next icon"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 text-center">
                  Cycle through subject icons using arrows (Teacher Guide p. 18)
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setClonedSuccess(true)}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {clonedSuccess ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {clonedSuccess ? "Class Layout Cloned!" : "Clone Class"}
                </button>

                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Save Changes
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Activity Feed Preview Modal (Matches image.png) */}
      <Dialog open={showActivityPreview} onOpenChange={setShowActivityPreview}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-normal text-slate-800">
              Activity feed preview
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            {/* Parent / Pupil Radio Buttons */}
            <div className="flex gap-6 text-sm text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="audience"
                  checked={activityPreviewAudience === "Parent"}
                  onChange={() => setActivityPreviewAudience("Parent")}
                  className="text-slate-800 focus:ring-slate-800"
                />
                Parent
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="audience"
                  checked={activityPreviewAudience === "Pupil"}
                  onChange={() => setActivityPreviewAudience("Pupil")}
                  className="text-slate-800 focus:ring-slate-800"
                />
                Pupil
              </label>
            </div>

            {/* Date Header */}
            <div className="text-center font-medium text-sky-500 text-sm py-1">
              Thursday 22 March
            </div>

            {/* Timeline Feed items from image.png */}
            <div className="divide-y divide-slate-100 rounded border border-slate-200 bg-white">
              {/* Item 1: Positive */}
              <div className="flex items-start justify-between p-3.5">
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-white">
                    +1
                  </span>
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm">John Doe</h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Good progress awarded by Mr A Blacker.
                    </p>
                    <p className="text-xs text-slate-400 mt-1 italic">This is a preview note</p>
                  </div>
                </div>
                <span className="text-xs text-slate-400">10:00</span>
              </div>

              {/* Item 2: Negative */}
              <div className="flex items-start justify-between p-3.5">
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-500 text-xs font-bold text-white">
                    -1
                  </span>
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm">John Doe</h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Arguing awarded by Mr A Blacker.
                    </p>
                    <p className="text-xs text-slate-400 mt-1 italic">This is a preview note</p>
                  </div>
                </div>
                <span className="text-xs text-slate-400">10:00</span>
              </div>

              {/* Item 3: Detention (Pink highlight with thick red left border) */}
              <div className="flex items-start justify-between bg-rose-50/70 p-3.5 border-l-4 border-rose-500">
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-500 text-xs font-bold text-white">
                    -1
                  </span>
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm">John Doe</h4>
                    <p className="text-xs text-slate-700 mt-0.5">
                      Detention issued for <strong className="font-semibold text-slate-900">Arguing</strong> by Mr A Blacker.
                    </p>
                    <p className="text-xs text-slate-600 mt-1.5 font-medium">
                      Type: 1st warning &nbsp;&nbsp; Date: 22/3/2018 &nbsp;&nbsp; Time: 14:30
                    </p>
                  </div>
                </div>
                <span className="text-xs text-slate-400">10:00</span>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
