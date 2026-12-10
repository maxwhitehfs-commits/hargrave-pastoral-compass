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
} from "lucide-react";
import { useClassCharts } from "@/context/ClassChartsContext";
import { Input } from "@/components/ui/input";
import type { YearGroup } from "@/types/classcharts";

export function ClassesHub() {
  const { schoolName, staffName, staffRole, pupils, classes, events, alerts, myClassIds, can, dataLoading } = useClassCharts();
  const [scope, setScope] = useState<"my" | "all">("my");
  const [tab, setTab] = useState<"all" | "forms" | "subjects">("all");
  const canViewAll = can("view_all_classes");
  const [yearFilter, setYearFilter] = useState<YearGroup | "all">("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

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
      {/* Pastoral Lead School Header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-border pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded bg-cc-blue-soft px-2.5 py-0.5 text-xs font-semibold text-cc-blue">
            <ShieldCheck className="h-3.5 w-3.5" />
            {staffRole} · {canViewAll ? "Whole-School Access" : "Assigned Classes"} ({staffName})
          </div>
          <h1 className="cc-heading mt-1.5 text-3xl sm:text-4xl">{schoolName}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {pupils.length.toLocaleString()} pupils across 40 form groups (7A–11H) and{" "}
            {classes.filter((c) => !c.isForm).length} random subject classes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {featuredClass && (
            <Link
              to="/classes/$classId"
              params={{ classId: featuredClass.id }}
              className="cc-btn-green inline-flex items-center gap-2 rounded px-4 py-2 text-sm shadow-xs"
            >
              <LayoutGrid className="h-4 w-4" />
              Open {featuredClass.code} Seating Plan
            </Link>
          )}
          <Link
            to="/activity"
            className="inline-flex items-center gap-2 rounded border border-border bg-card px-3.5 py-2 text-sm font-medium text-foreground hover:bg-muted/60"
          >
            <Activity className="h-4 w-4 text-cc-green-deep" />
            Live Activity
          </Link>
          {can("view_analytics") && (
            <Link
              to="/analytics"
              className="inline-flex items-center gap-2 rounded border border-border bg-card px-3.5 py-2 text-sm font-medium text-foreground hover:bg-muted/60"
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

      {/* My classes / All classes and filters */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-md border border-border bg-card p-1">
            <button type="button" onClick={() => setScope("my")} className={`rounded px-4 py-2 text-sm font-medium ${scope === "my" ? "bg-cc-blue text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>My classes ({classes.filter((schoolClass) => myClassIds.includes(schoolClass.id)).length})</button>
            {canViewAll && <button type="button" onClick={() => setScope("all")} className={`rounded px-4 py-2 text-sm font-medium ${scope === "all" ? "bg-cc-blue text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>All classes ({classes.length})</button>}
          </div>
          {dataLoading && <span className="text-xs text-muted-foreground">Refreshing shared school data…</span>}
        </div>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="inline-flex flex-wrap rounded border border-border bg-cc-surface p-0.5 self-start max-w-full">
            {(
              [
                { id: "all", label: `All (${visibleClasses.length})` },
                { id: "forms", label: `Form Groups (${visibleClasses.filter((schoolClass) => schoolClass.isForm).length})` },
                { id: "subjects", label: `Subject Classes (${visibleClasses.filter((schoolClass) => !schoolClass.isForm).length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === t.id
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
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

        {/* Class / Form Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {filteredClasses.map((cls) => (
            <Link
              key={cls.id}
              to="/classes/$classId"
              params={{ classId: cls.id }}
              className="cc-desk-card group flex flex-col justify-between p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="cc-heading text-xl group-hover:text-cc-blue transition-colors">
                    {cls.code}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      cls.isForm
                        ? "bg-cc-blue-soft text-cc-blue"
                        : "bg-cc-green-soft/60 text-cc-green-deep"
                    }`}
                  >
                    {cls.isForm ? `${cls.house} Form` : cls.subject}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {cls.teacher} · Room {cls.room}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-xs">
                <span className="font-medium text-foreground">{cls.pupilIds.length} pupils</span>
                <span className="font-semibold text-cc-green-deep group-hover:underline">
                  Start class →
                </span>
              </div>
            </Link>
          ))}
        </div>

        {filteredClasses.length === 0 && (
          <div className="rounded border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            {visibleClasses.length === 0 ? "No classes have been assigned to you yet. A staff manager can add them in Settings → Staff." : "No classes or forms match your current filters."}
          </div>
        )}
      </section>
    </main>
  );
}
