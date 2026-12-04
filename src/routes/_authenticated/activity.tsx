import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Bell, PlusCircle, Search } from "lucide-react";
import { useClassCharts } from "@/context/ClassChartsContext";
import { PupilAvatar } from "@/components/classcharts/PupilAvatar";
import { BehaviourAwardModal } from "@/components/classcharts/BehaviourAwardModal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { YearGroup } from "@/types/classcharts";

export const Route = createFileRoute("/_authenticated/activity")({
  head: () => ({
    meta: [
      { title: "Activity Feed · Hargrave Secondary School ClassCharts" },
      {
        name: "description",
        content: "Real-time whole-school behaviour activity feed and on-call pastoral monitoring for Hargrave Secondary School.",
      },
      { property: "og:title", content: "Activity Feed · Hargrave Secondary School ClassCharts" },
      {
        property: "og:description",
        content: "Real-time whole-school behaviour activity feed and on-call pastoral monitoring for Hargrave Secondary School.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ActivityFeedPage,
});

function formatRelative(ts: number): string {
  const diffMins = Math.max(0, Math.round((Date.now() - ts) / 60_000));
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const hrs = Math.round(diffMins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function ActivityFeedPage() {
  const { events, alerts, pupils, pupilById } = useClassCharts();
  const [filter, setFilter] = useState<"all" | "positive" | "negative" | "detentions" | "alerts">("all");
  const [yearFilter, setYearFilter] = useState<YearGroup | "all">("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(40);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [awardPupilId, setAwardPupilId] = useState<string | null>(null);

  const filteredEvents = useMemo(() => {
    if (filter === "alerts") return [];
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      const pupil = pupilById.get(e.pupilId);
      if (!pupil) return false;
      if (filter === "positive" && e.polarity !== "positive") return false;
      if (filter === "negative" && e.polarity !== "negative") return false;
      if (filter === "detentions" && !e.isDetention) return false;
      if (yearFilter !== "all" && pupil.year !== yearFilter) return false;
      if (q) {
        const full = `${pupil.firstName} ${pupil.lastName} ${pupil.form} ${e.classCode} ${e.behaviourLabel} ${e.teacher}`.toLowerCase();
        if (!full.includes(q)) return false;
      }
      return true;
    });
  }, [events, filter, pupilById, search, yearFilter]);

  const pickerMatches = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return pupils.slice(0, 12);
    return pupils
      .filter((p) => `${p.firstName} ${p.lastName} ${p.form}`.toLowerCase().includes(q))
      .slice(0, 15);
  }, [pickerQuery, pupils]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-4">
        <div>
          <h1 className="cc-heading text-3xl">School Activity Feed</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time behaviour &amp; achievement feed across all 1,200 pupils — ideal for Pastoral on-call monitoring.
          </p>
        </div>
        <Button onClick={() => setPickerOpen(true)} className="cc-btn-green gap-1.5 self-start">
          <PlusCircle className="h-4 w-4" /> Log Pastoral Incident / Award
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: "all", label: "All Activity" },
              { id: "positive", label: "Positive" },
              { id: "negative", label: "Negative" },
              { id: "detentions", label: "Detentions" },
              { id: "alerts", label: `Intelligence Alerts (${alerts.length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === f.id
                  ? "bg-cc-blue text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-52">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pupil, class, staff..."
              className="pl-8 h-8 text-xs"
            />
          </div>
          <select
            aria-label="Filter year"
            value={yearFilter}
            onChange={(e) =>
              setYearFilter(e.target.value === "all" ? "all" : (Number(e.target.value) as YearGroup))
            }
            className="h-8 rounded border border-input bg-background px-2 text-xs"
          >
            <option value="all">All Years</option>
            <option value="7">Year 7</option>
            <option value="8">Year 8</option>
            <option value="9">Year 9</option>
            <option value="10">Year 10</option>
            <option value="11">Year 11</option>
          </select>
        </div>
      </div>

      {/* Exact ClassCharts Activity Feed Rows (Frame 21) */}
      {filter === "alerts" ? (
        <div className="space-y-2.5">
          {alerts.length === 0 ? (
            <p className="rounded border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              No intelligence events triggered yet.
            </p>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-start gap-3 rounded border border-cc-green/50 bg-cc-green-soft/35 p-4"
              >
                <Bell className="h-5 w-5 shrink-0 text-cc-green-deep mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">{alert.ruleName}</span>
                    <span className="text-xs text-muted-foreground">{formatRelative(alert.timestamp)}</span>
                  </div>
                  <p className="text-sm text-foreground mt-0.5">{alert.summary}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Informed: {alert.informedStaff} ·{" "}
                    <Link
                      to="/pupils/$pupilId"
                      params={{ pupilId: alert.pupilId }}
                      className="text-cc-blue underline"
                    >
                      Open Pupil Report
                    </Link>
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredEvents.slice(0, visibleCount).map((evt) => {
            const pupil = pupilById.get(evt.pupilId);
            if (!pupil) return null;
            const isDet = evt.isDetention;

            return (
              <div
                key={evt.id}
                className={`flex items-center gap-3.5 rounded border px-4 py-3 transition-colors ${
                  isDet
                    ? "bg-cc-red-banner border-cc-red text-primary-foreground"
                    : "bg-card border-border text-foreground"
                }`}
              >
                <PupilAvatar pupil={pupil} size="md" />

                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-xs ${
                    isDet
                      ? "bg-cc-red text-primary-foreground border border-primary-foreground/40"
                      : evt.polarity === "positive"
                        ? "bg-cc-green text-primary-foreground"
                        : "bg-cc-red text-primary-foreground"
                  }`}
                >
                  {evt.points > 0 ? `+${evt.points}` : evt.points}
                </span>

                <div className="flex-1 min-w-0 text-sm">
                  <p className="leading-snug">
                    {isDet ? (
                      <span className="inline-flex items-center gap-1 font-semibold mr-1">
                        <AlertTriangle className="h-3.5 w-3.5" /> Detention awarded to
                      </span>
                    ) : (
                      "Awarded to "
                    )}
                    <Link
                      to="/pupils/$pupilId"
                      params={{ pupilId: pupil.id }}
                      className={`underline font-medium ${
                        isDet ? "text-primary-foreground" : "text-cc-ink hover:text-cc-blue"
                      }`}
                    >
                      {pupil.firstName} {pupil.lastName}
                    </Link>{" "}
                    for <em className="italic">{evt.behaviourLabel}</em> in{" "}
                    <Link
                      to="/classes/$classId"
                      params={{ classId: evt.classId }}
                      className={`underline ${
                        isDet ? "text-primary-foreground" : "text-cc-blue"
                      }`}
                    >
                      {evt.classCode}
                    </Link>
                  </p>
                  <p
                    className={`text-xs mt-0.5 ${
                      isDet ? "text-primary-foreground/85" : "text-muted-foreground"
                    }`}
                  >
                    by {evt.teacher} in Room {evt.room} · Form {pupil.form}
                    {evt.comment ? ` · "${evt.comment}"` : ""}
                  </p>
                </div>

                <span
                  className={`text-xs shrink-0 ${
                    isDet ? "text-primary-foreground/85" : "text-muted-foreground"
                  }`}
                >
                  {formatRelative(evt.timestamp)}
                </span>
              </div>
            );
          })}

          {filteredEvents.length > visibleCount && (
            <div className="pt-2 text-center">
              <Button variant="outline" onClick={() => setVisibleCount((c) => c + 40)}>
                Load more activity ({filteredEvents.length - visibleCount} more)
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Pastoral On-Call Quick Pupil Picker */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="cc-heading text-2xl">Select Pupil (1,200 Roll)</DialogTitle>
          </DialogHeader>
          <Input
            value={pickerQuery}
            onChange={(e) => setPickerQuery(e.target.value)}
            placeholder="Type pupil name or form (e.g. Tiffany, 9C)..."
            autoFocus
          />
          <div className="max-h-72 overflow-y-auto divide-y divide-border rounded border border-border">
            {pickerMatches.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPickerOpen(false);
                  setAwardPupilId(p.id);
                }}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted/60"
              >
                <span className="flex items-center gap-2.5">
                  <PupilAvatar pupil={p} size="sm" />
                  <span>
                    <span className="font-medium text-foreground">{p.firstName} {p.lastName}</span>
                    <span className="ml-2 text-xs text-muted-foreground">Form {p.form}</span>
                  </span>
                </span>
                <span className="text-xs font-semibold text-cc-green-deep">
                  {p.positivePoints - p.negativePoints}
                </span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <BehaviourAwardModal
        open={awardPupilId !== null}
        onOpenChange={(open) => !open && setAwardPupilId(null)}
        pupilIds={awardPupilId ? [awardPupilId] : []}
      />
    </main>
  );
}