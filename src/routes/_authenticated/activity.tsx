import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Filter,
  PlusCircle,
  Search,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useClassCharts } from "@/context/ClassChartsContext";
import { PupilAvatar } from "@/components/classcharts/PupilAvatar";
import { BehaviourAwardModal } from "@/components/classcharts/BehaviourAwardModal";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/activity")({
  head: () => ({
    meta: [
      { title: "Activity Feed · Hargrave Secondary School ClassCharts" },
      {
        name: "description",
        content: "Live behaviour and achievement feed across all pupils with instant filtering and incident logging.",
      },
      { property: "og:title", content: "Activity Feed · Hargrave Secondary School ClassCharts" },
      {
        property: "og:description",
        content: "Live behaviour and achievement feed across all pupils with instant filtering and incident logging.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ActivityFeedPage,
});

function ActivityFeedPage() {
  const { events, pupilById, pupils, alerts } = useClassCharts();
  const [filter, setFilter] = useState<"all" | "positive" | "negative" | "detentions" | "safeguarding" | "alerts">("all");
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState<number | "all">("all");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [awardedPupilId, setAwardedPupilId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(40);

  const filteredEvents = useMemo(() => {
    if (filter === "alerts") return [];
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      const pupil = pupilById.get(e.pupilId);
      if (!pupil) return false;
      if (filter === "positive" && e.polarity !== "positive") return false;
      if (filter === "negative" && e.polarity !== "negative") return false;
      if (filter === "detentions" && !e.isDetention) return false;
      if (
        filter === "safeguarding" &&
        !(
          e.behaviourLabel.toLowerCase().includes("safeguarding") ||
          (e.comment && (e.comment.includes("SAFEGUARDING") || e.comment.includes("MyConcern")))
        )
      ) {
        return false;
      }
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
              { id: "safeguarding", label: "Safeguarding (MyConcern)" },
              { id: "alerts", label: `Intelligence Alerts (${alerts.length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === f.id
                  ? f.id === "safeguarding"
                    ? "bg-[#008b99] text-white"
                    : "bg-cc-blue text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-56">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search feed..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 text-xs"
            />
          </div>

          <select
            value={yearFilter}
            onChange={(e) =>
              setYearFilter(e.target.value === "all" ? "all" : Number(e.target.value))
            }
            className="h-8 rounded border border-input bg-card px-2 text-xs font-medium"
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

      {/* Feed list */}
      {filter === "alerts" ? (
        <div className="space-y-2">
          {alerts.length === 0 ? (
            <div className="rounded border border-border bg-card p-12 text-center text-muted-foreground">
              <CheckCircle2 className="mx-auto h-8 w-8 text-cc-green mb-2" />
              <p className="font-semibold text-foreground">No active intelligence alerts</p>
              <p className="text-xs mt-1">
                Your pastoral threshold rules have not been triggered in this timeframe.
              </p>
            </div>
          ) : (
            alerts.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded border border-amber-300 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-bold text-foreground">{a.ruleName}</p>
                    <p className="text-muted-foreground">{a.summary}</p>
                  </div>
                </div>
                <span className="text-[11px] text-muted-foreground shrink-0">
                  {formatRelative(a.triggeredAt)}
                </span>
              </div>
            ))
          )}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="rounded border border-border bg-card p-12 text-center text-muted-foreground">
          <Filter className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
          <p className="font-semibold text-foreground">No matching behaviour records</p>
          <p className="text-xs mt-1">Try clearing your search query or switching filters above.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredEvents.slice(0, visibleCount).map((evt) => {
            const pupil = pupilById.get(evt.pupilId);
            if (!pupil) return null;
            const isDet = evt.isDetention;
            const isSafeguarding =
              evt.behaviourLabel.toLowerCase().includes("safeguarding") ||
              (evt.comment && (evt.comment.includes("SAFEGUARDING") || evt.comment.includes("MyConcern")));

            return (
              <div
                key={evt.id}
                className={`flex items-center gap-3.5 rounded border px-4 py-3 transition-colors ${
                  isDet
                    ? "bg-cc-red-banner border-cc-red text-primary-foreground"
                    : isSafeguarding
                    ? "bg-teal-50/50 dark:bg-teal-950/20 border-teal-200 dark:border-teal-900 text-foreground"
                    : "bg-card border-border text-foreground"
                }`}
              >
                <PupilAvatar pupil={pupil} size="md" />

                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-xs ${
                    isDet
                      ? "bg-cc-red text-primary-foreground border border-primary-foreground/40"
                      : isSafeguarding
                      ? "bg-[#008b99] text-white"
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
                    ) : isSafeguarding ? (
                      <span className="inline-flex items-center gap-1 font-semibold mr-1 text-[#008b99]">
                        <ShieldAlert className="h-3.5 w-3.5" /> Safeguarding record logged for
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
                    for <em className="italic font-semibold">{evt.behaviourLabel}</em> in{" "}
                    <Link
                      to="/classes/$classId"
                      params={{ classId: evt.classId }}
                      className={`underline ${
                        isDet ? "text-primary-foreground" : "text-cc-blue"
                      }`}
                    >
                      {evt.classCode}
                    </Link>

                    {isSafeguarding && (
                      <Link
                        to="/myconcern/dashboard"
                        className="ml-2 inline-flex items-center gap-1 rounded bg-[#008b99] hover:bg-[#007380] text-white px-2 py-0.5 text-[11px] font-bold shadow-xs transition-colors"
                      >
                        <ShieldAlert className="h-3 w-3" /> View on MyConcern
                      </Link>
                    )}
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => setVisibleCount((c) => c + 40)}
                className="text-xs"
              >
                Load more activity ({filteredEvents.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Pupil Picker Dialog */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Select a Pupil to Award</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              type="search"
              placeholder="Type pupil name or form..."
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              className="text-xs"
              autoFocus
            />

            <div className="max-h-72 divide-y divide-border overflow-y-auto rounded border border-border">
              {pickerMatches.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setAwardedPupilId(p.id);
                    setPickerOpen(false);
                  }}
                  className="flex w-full items-center justify-between p-2.5 text-left text-xs transition-colors hover:bg-muted"
                >
                  <div className="flex items-center gap-2.5">
                    <PupilAvatar pupil={p} size="sm" />
                    <div>
                      <p className="font-semibold text-foreground">
                        {p.firstName} {p.lastName}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Year {p.year} · Form {p.form}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold text-cc-blue">Select →</span>
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Direct Award Modal */}
      {awardedPupilId && (
        <BehaviourAwardModal
          open={Boolean(awardedPupilId)}
          onOpenChange={(open) => {
            if (!open) setAwardedPupilId(null);
          }}
          pupilIds={[awardedPupilId]}
        />
      )}
    </main>
  );
}

function formatRelative(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
