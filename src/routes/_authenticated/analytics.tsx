import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, Search } from "lucide-react";
import { useClassCharts } from "@/context/ClassChartsContext";
import {
  BehaviourBreakdownDonut,
  DateRangeSidebar,
  filterEventsByRange,
  WeeklyBehaviourChart,
} from "@/components/classcharts/BehaviourCharts";
import { SparklineChart } from "@/components/classcharts/SparklineChart";
import {
  BehaviourBreakdownBuilder,
  IntelligenceEventsBuilder,
} from "@/components/classcharts/AnalyticsSubViews";
import { getPairInfluence } from "@/data/schoolGenerator";
import { downloadCsv } from "@/lib/seatingAlgorithms";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { DateRangePreset } from "@/types/classcharts";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({
    meta: [
      { title: "Class Charts Analytics · Hargrave Secondary School" },
      {
        name: "description",
        content: "Pastoral and SLT behaviour analytics engine: deteriorating trends, pupil interactions, custom breakdowns, and intelligence events.",
      },
      { property: "og:title", content: "Class Charts Analytics · Hargrave Secondary School" },
      {
        property: "og:description",
        content: "Pastoral and SLT behaviour analytics engine: deteriorating trends, pupil interactions, custom breakdowns, and intelligence events.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AnalyticsPage,
});

type AnalyticsTab =
  | "home"
  | "deteriorating"
  | "improving"
  | "investigate"
  | "interactions"
  | "breakdown"
  | "intelligence"
  | "notes"
  | "export";

function AnalyticsPage() {
  const { pupils, classes, events, notes, pupilById, can } = useClassCharts();
  const [tab, setTab] = useState<AnalyticsTab>("home");
  const [dateRange, setDateRange] = useState<DateRangePreset>("last_30");
  const [investigateQuery, setInvestigateQuery] = useState("");
  const [noteQuery, setNoteQuery] = useState("");

  const rangedEvents = useMemo(
    () => filterEventsByRange(events, dateRange),
    [dateRange, events]
  );

  const deterioratingPupils = useMemo(
    () =>
      [...pupils]
        .filter((p) => p.longTermPct - p.shortTermPct >= 15)
        .sort((a, b) => (b.longTermPct - b.shortTermPct) - (a.longTermPct - a.shortTermPct))
        .slice(0, 25),
    [pupils]
  );

  const improvingPupils = useMemo(
    () =>
      [...pupils]
        .filter((p) => p.shortTermPct - p.longTermPct >= 15)
        .sort((a, b) => (b.shortTermPct - b.longTermPct) - (a.shortTermPct - a.longTermPct))
        .slice(0, 25),
    [pupils]
  );

  const investigateMatches = useMemo(() => {
    const q = investigateQuery.trim().toLowerCase();
    if (!q) return pupils.slice(0, 15);
    return pupils
      .filter((p) => `${p.firstName} ${p.lastName} ${p.form}`.toLowerCase().includes(q))
      .slice(0, 25);
  }, [investigateQuery, pupils]);

  // Compute top negative & positive AI pupil interactions across classes for pastoral timetabling
  const interactionPairs = useMemo(() => {
    const negativePairs: Array<{ aId: string; bId: string; classCode: string; classId: string }> = [];
    const positivePairs: Array<{ aId: string; bId: string; classCode: string; classId: string }> = [];
    for (const cls of classes.filter((c) => !c.isForm).slice(0, 12)) {
      for (let i = 0; i < Math.min(cls.pupilIds.length, 10); i++) {
        for (let j = i + 1; j < Math.min(cls.pupilIds.length, 10); j++) {
          const aId = cls.pupilIds[i]!;
          const bId = cls.pupilIds[j]!;
          const inf = getPairInfluence(aId, bId);
          if (inf === "negative" && negativePairs.length < 12) {
            negativePairs.push({ aId, bId, classCode: cls.code, classId: cls.id });
          } else if (inf === "positive" && positivePairs.length < 12) {
            positivePairs.push({ aId, bId, classCode: cls.code, classId: cls.id });
          }
        }
      }
    }
    return { negativePairs, positivePairs };
  }, [classes]);

  const filteredNotes = useMemo(() => {
    const q = noteQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter((n) => {
      const p = pupilById.get(n.pupilId);
      const hay = `${p?.firstName ?? ""} ${p?.lastName ?? ""} ${p?.form ?? ""} ${n.category} ${n.text} ${n.author}`.toLowerCase();
      return hay.includes(q);
    });
  }, [noteQuery, notes, pupilById]);

  const sideLinkClass = (active: boolean) =>
    `block w-full text-left px-3 py-2 text-xs transition-colors ${
      active ? "font-semibold text-cc-blue bg-cc-blue-soft/60" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
    }`;

  if (!can("view_analytics")) {
    return <main className="mx-auto max-w-2xl px-4 py-16 text-center"><h1 className="cc-heading text-3xl">Analytics unavailable</h1><p className="mt-2 text-sm text-muted-foreground">Your role does not include permission to view whole-school analytics.</p></main>;
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 space-y-5">
      <h1 className="cc-heading text-3xl border-b border-border pb-3">Class Charts Analytics</h1>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Exact Frames 25, 26, 27 Left Analytics Sidebar */}
        <aside className="w-full lg:w-52 shrink-0">
          <nav className="rounded border border-border bg-card divide-y divide-border overflow-hidden" aria-label="Analytics sections">
            <button type="button" onClick={() => setTab("home")} className={sideLinkClass(tab === "home")}>
              Home
            </button>

            <div className="py-1.5">
              <p className="px-3 py-1 text-xs font-semibold text-foreground">Changes in behaviour</p>
              <button
                type="button"
                onClick={() => setTab("deteriorating")}
                className={`block w-full text-left pl-6 pr-3 py-1.5 text-[11px] ${
                  tab === "deteriorating" ? "font-semibold text-cc-red" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Deteriorating behaviour ({deterioratingPupils.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("improving")}
                className={`block w-full text-left pl-6 pr-3 py-1.5 text-[11px] ${
                  tab === "improving" ? "font-semibold text-cc-green-deep" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Improving behaviour ({improvingPupils.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("investigate")}
                className={`block w-full text-left pl-6 pr-3 py-1.5 text-[11px] ${
                  tab === "investigate" ? "font-semibold text-cc-blue" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Investigate pupil
              </button>
            </div>

            <button type="button" onClick={() => setTab("interactions")} className={sideLinkClass(tab === "interactions")}>
              Pupil interactions
            </button>
            <button type="button" onClick={() => setTab("breakdown")} className={sideLinkClass(tab === "breakdown")}>
              Behaviour breakdown
            </button>
            {can("manage_rules") && (
              <button type="button" onClick={() => setTab("intelligence")} className={sideLinkClass(tab === "intelligence")}>
                Intelligence events
              </button>
            )}
            <button type="button" onClick={() => setTab("notes")} className={sideLinkClass(tab === "notes")}>
              Pupil notes ({notes.length})
            </button>
            <button type="button" onClick={() => setTab("export")} className={sideLinkClass(tab === "export")}>
              Export data
            </button>
          </nav>
        </aside>

        {/* Main Analytics Content */}
        <div className="flex-1 min-w-0">
          {tab === "home" && (
            <div className="flex flex-col xl:flex-row gap-6">
              <div className="flex-1 min-w-0 rounded border border-border bg-card p-5 space-y-6">
                <BehaviourBreakdownDonut events={rangedEvents} />
                <div className="border-t border-border pt-5">
                  <WeeklyBehaviourChart events={rangedEvents} />
                </div>
              </div>
              <DateRangeSidebar value={dateRange} onChange={setDateRange} />
            </div>
          )}

          {(tab === "deteriorating" || tab === "improving") && (
            <div className="space-y-3">
              <h2 className="text-xl font-normal text-foreground">
                {tab === "deteriorating" ? "Deteriorating behaviour" : "Improving behaviour"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {tab === "deteriorating"
                  ? "Pupils whose short-term weighted behaviour ratio has dropped significantly below their long-term baseline — prioritised for Pastoral intervention."
                  : "Pupils showing the strongest upward behaviour turnaround across Hargrave Secondary School."}
              </p>

              {/* Exact Frame 26 Table */}
              <div className="overflow-x-auto rounded border border-border bg-card">
                <table className="w-full text-sm">
                  <thead className="bg-cc-surface border-b border-border text-xs text-foreground">
                    <tr>
                      <th className="py-2.5 px-4 text-left font-semibold">Pupil name</th>
                      <th className="py-2.5 px-4 text-left font-semibold">Short term behaviour (weighted)</th>
                      <th className="py-2.5 px-4 text-left font-semibold">Long term behaviour (weighted)</th>
                      <th className="py-2.5 px-4 text-left font-semibold">Progress</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(tab === "deteriorating" ? deterioratingPupils : improvingPupils).map((p) => (
                      <tr key={p.id} className="hover:bg-muted/40">
                        <td className="py-2.5 px-4">
                          <Link
                            to="/pupils/$pupilId"
                            params={{ pupilId: p.id }}
                            className="underline text-cc-ink hover:text-cc-blue"
                          >
                            {p.firstName} {p.lastName} <em className="text-muted-foreground">({p.form})</em>
                          </Link>
                        </td>
                        <td className={`py-2.5 px-4 tabular-nums font-medium ${tab === "deteriorating" ? "text-cc-red" : "text-cc-green-deep"}`}>
                          {p.shortTermPct}%
                        </td>
                        <td className="py-2.5 px-4 tabular-nums text-muted-foreground">{p.longTermPct}%</td>
                        <td className="py-2.5 px-4">
                          <SparklineChart values={p.trendHistory} width={104} height={24} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "investigate" && (
            <div className="space-y-4">
              <h2 className="text-xl font-normal text-foreground">Investigate pupil</h2>
              <div className="relative max-w-md">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={investigateQuery}
                  onChange={(e) => setInvestigateQuery(e.target.value)}
                  placeholder="Search any of the 1,200 pupils by name or form..."
                  className="pl-8"
                />
              </div>
              <div className="rounded border border-border bg-card divide-y divide-border">
                {investigateMatches.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <div>
                      <Link to="/pupils/$pupilId" params={{ pupilId: p.id }} className="font-medium underline hover:text-cc-blue">
                        {p.firstName} {p.lastName}
                      </Link>
                      <span className="ml-2 text-xs text-muted-foreground">Form {p.form} · {p.house} House</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <span>Short: <strong>{p.shortTermPct}%</strong></span>
                      <span>Long: <strong>{p.longTermPct}%</strong></span>
                      <SparklineChart values={p.trendHistory} width={80} height={20} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "interactions" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded border border-border bg-card p-4 space-y-3">
                <h2 className="text-sm font-semibold text-cc-red">Negative Influence Pairs (Separate in Seating / Timetables)</h2>
                <div className="divide-y divide-border text-xs">
                  {interactionPairs.negativePairs.map((pair, i) => {
                    const a = pupilById.get(pair.aId);
                    const b = pupilById.get(pair.bId);
                    if (!a || !b) return null;
                    return (
                      <div key={i} className="py-2 flex items-center justify-between gap-2">
                        <span>
                          <Link to="/pupils/$pupilId" params={{ pupilId: a.id }} className="underline">{a.firstName} {a.lastName}</Link>
                          {" ↔ "}
                          <Link to="/pupils/$pupilId" params={{ pupilId: b.id }} className="underline">{b.firstName} {b.lastName}</Link>
                        </span>
                        <Link to="/classes/$classId" params={{ classId: pair.classId }} className="rounded bg-cc-red-soft/60 px-2 py-0.5 font-semibold text-foreground">
                          {pair.classCode}
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded border border-border bg-card p-4 space-y-3">
                <h2 className="text-sm font-semibold text-cc-green-deep">Positive Influence Pairs (Ideal Study Partners)</h2>
                <div className="divide-y divide-border text-xs">
                  {interactionPairs.positivePairs.map((pair, i) => {
                    const a = pupilById.get(pair.aId);
                    const b = pupilById.get(pair.bId);
                    if (!a || !b) return null;
                    return (
                      <div key={i} className="py-2 flex items-center justify-between gap-2">
                        <span>
                          <Link to="/pupils/$pupilId" params={{ pupilId: a.id }} className="underline">{a.firstName} {a.lastName}</Link>
                          {" ↔ "}
                          <Link to="/pupils/$pupilId" params={{ pupilId: b.id }} className="underline">{b.firstName} {b.lastName}</Link>
                        </span>
                        <Link to="/classes/$classId" params={{ classId: pair.classId }} className="rounded bg-cc-green-soft/70 px-2 py-0.5 font-semibold text-foreground">
                          {pair.classCode}
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === "breakdown" && <BehaviourBreakdownBuilder />}
          {tab === "intelligence" && <IntelligenceEventsBuilder />}

          {tab === "notes" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-normal text-foreground">Whole-School Pastoral Notes</h2>
                <Input
                  value={noteQuery}
                  onChange={(e) => setNoteQuery(e.target.value)}
                  placeholder="Filter notes by pupil, form, category..."
                  className="h-8 w-64 text-xs"
                />
              </div>
              <div className="rounded border border-border bg-card divide-y divide-border">
                {filteredNotes.slice(0, 40).map((n) => {
                  const p = pupilById.get(n.pupilId);
                  return (
                    <div key={n.id} className="p-3.5 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground">
                          {p ? (
                            <Link to="/pupils/$pupilId" params={{ pupilId: p.id }} className="underline text-cc-blue">
                              {p.firstName} {p.lastName} ({p.form})
                            </Link>
                          ) : (
                            n.pupilId
                          )}
                          <span className="ml-2 rounded bg-cc-surface px-1.5 py-0.5 text-[10px] text-muted-foreground border border-border">
                            {n.category}
                          </span>
                        </span>
                        <span className="text-muted-foreground">
                          {n.author} · {new Date(n.timestamp).toLocaleDateString("en-GB")}
                        </span>
                      </div>
                      <p className="text-foreground">{n.text}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "export" && (
            <div className="rounded border border-border bg-card p-6 space-y-4">
              <h2 className="text-xl font-normal text-foreground">Export School Data (CSV)</h2>
              <p className="text-xs text-muted-foreground">
                Download complete CSV exports for Hargrave Secondary School pastoral reviews and Ofsted inspection evidence.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  className="cc-btn-green gap-1.5"
                  onClick={() =>
                    downloadCsv(
                      "hargrave-1200-pupils.csv",
                      ["ID", "First Name", "Last Name", "Year", "Form", "House", "Target", "SEN", "FSM", "EAL", "Gifted", "Positive", "Negative", "ShortTerm%"],
                      pupils.map((p) => [
                        p.id, p.firstName, p.lastName, p.year, p.form, p.house, p.targetLevel,
                        p.sen ? "Yes" : "No", p.fsm ? "Yes" : "No", p.eal ? "Yes" : "No", p.gifted ? "Yes" : "No",
                        p.positivePoints, p.negativePoints, p.shortTermPct,
                      ])
                    )
                  }
                >
                  <Download className="h-4 w-4" /> Export All 1,200 Pupils
                </Button>
                <Button
                  variant="outline"
                  className="gap-1.5"
                  onClick={() =>
                    downloadCsv(
                      "hargrave-behaviour-log.csv",
                      ["Date", "Pupil", "Class", "Behaviour", "Points", "Detention", "Teacher"],
                      events.map((e) => {
                        const p = pupilById.get(e.pupilId);
                        return [
                          new Date(e.timestamp).toISOString(),
                          p ? `${p.firstName} ${p.lastName} (${p.form})` : e.pupilId,
                          e.classCode, e.behaviourLabel, e.points, e.isDetention ? "Yes" : "No", e.teacher,
                        ];
                      })
                    )
                  }
                >
                  <Download className="h-4 w-4" /> Export Behaviour Feed ({events.length})
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}