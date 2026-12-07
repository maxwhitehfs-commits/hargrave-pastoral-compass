import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Flag, Gift, Plus, Smartphone, Sparkles, Star, Trash2 } from "lucide-react";
import { SupportPlanDialog } from "@/components/classcharts/SupportPlanDialog";
import { useClassCharts } from "@/context/ClassChartsContext";
import { PupilAvatar } from "@/components/classcharts/PupilAvatar";
import { BehaviourAwardModal } from "@/components/classcharts/BehaviourAwardModal";
import {
  BehaviourBreakdownDonut,
  DateRangeSidebar,
  filterEventsByRange,
  WeeklyBehaviourChart,
} from "@/components/classcharts/BehaviourCharts";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { REWARD_STORE_ITEMS } from "@/data/schoolDefaults";
import type { DateRangePreset, PupilNote } from "@/types/classcharts";

export const Route = createFileRoute("/_authenticated/pupils/$pupilId")({
  head: () => ({
    meta: [
      { title: "Pupil Report · Hargrave Secondary School ClassCharts" },
      {
        name: "description",
        content: "Individual pupil behaviour report, pastoral notes, timetable, parent view, and reward store.",
      },
      { property: "og:title", content: "Pupil Report · Hargrave Secondary School ClassCharts" },
      {
        property: "og:description",
        content: "Individual pupil behaviour report, pastoral notes, timetable, parent view, and reward store.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PupilReportPage,
});

function PupilReportPage() {
  const { pupilId } = Route.useParams();
  const {
    pupilById,
    classById,
    events,
    notes,
    addNote,
    deleteEvent,
    redeemedByPupil,
    redeemReward,
  } = useClassCharts();

  const pupil = pupilById.get(pupilId);
  const [dateRange, setDateRange] = useState<DateRangePreset>("last_30");
  const [awardOpen, setAwardOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [accountPreview, setAccountPreview] = useState<"pupil" | "parent" | null>(null);
  const [noteText, setNoteText] = useState("");
  const [noteCat, setNoteCat] = useState<PupilNote["category"]>("Pastoral");

  const pupilEvents = useMemo(() => {
    const list = events.filter((e) => e.pupilId === pupilId);
    return filterEventsByRange(list, dateRange);
  }, [dateRange, events, pupilId]);

  const pupilNotes = useMemo(
    () => notes.filter((n) => n.pupilId === pupilId),
    [notes, pupilId]
  );

  if (!pupil) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="cc-heading text-3xl">Pupil not found</h1>
        <Link to="/pupils" className="cc-btn-green inline-block rounded px-4 py-2 text-sm">
          Back to Pupils
        </Link>
      </main>
    );
  }

  const netScore = pupil.positivePoints - pupil.negativePoints;
  const pupilClasses = pupil.classIds
    .map((id) => classById.get(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const primaryClass = pupilClasses.find((c) => !c.isForm) ?? pupilClasses[0];
  const redeemed = redeemedByPupil[pupil.id] ?? [];

  const handleSaveNote = () => {
    if (!noteText.trim()) return;
    void addNote(pupil.id, noteText, noteCat).then(() => setNoteText("")).catch(() => undefined);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      {/* Exact Frame 22 Header & Lime Green Action Buttons */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-border pb-4">
        <h1 className="cc-heading text-2xl sm:text-3xl">
          Pupil Report{" "}
          {primaryClass && (
            <>
              (
              <Link
                to="/classes/$classId"
                params={{ classId: primaryClass.id }}
                className="underline hover:text-cc-blue"
              >
                {primaryClass.code}
              </Link>
              ){" "}
            </>
          )}
          for <span className="underline">{pupil.firstName} {pupil.lastName}</span>
        </h1>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setAccountPreview("pupil")}
            className="cc-btn-green rounded-xs px-3 py-1.5 text-xs"
          >
            Pupil account
          </button>
          <button
            type="button"
            onClick={() => setAccountPreview("parent")}
            className="cc-btn-green rounded-xs px-3 py-1.5 text-xs"
          >
            Parent account
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cc-btn-green rounded-xs px-3 py-1.5 text-xs"
          >
            Print
          </button>
          {primaryClass && (
            <Link
              to="/classes/$classId"
              params={{ classId: primaryClass.id }}
              className="cc-btn-green rounded-xs px-3 py-1.5 text-xs"
            >
              Class report
            </Link>
          )}
          <button
            type="button"
            onClick={() => setAwardOpen(true)}
            className="cc-btn-green rounded-xs px-3 py-1.5 text-xs"
          >
            Award behaviour
          </button>
          <button
            type="button"
            onClick={() => setPlanOpen(true)}
            className="cc-btn-green inline-flex items-center gap-1 rounded-xs px-3 py-1.5 text-xs"
          >
            <Sparkles className="h-3 w-3" /> Draft Support Plan (AI)
          </button>
        </div>
      </section>

      {/* 3-Column Frame 22 Body: Pupil Card | Charts & Details | Right Date Range */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Pupil Summary Card */}
        <aside className="w-full lg:w-60 shrink-0 space-y-4">
          <div className="rounded border border-border bg-card p-4 space-y-3">
            <div className="flex items-center gap-3">
              <PupilAvatar pupil={pupil} size="lg" />
              <div>
                <p className="font-semibold text-foreground">{pupil.firstName}</p>
                <p className="text-sm text-muted-foreground">{pupil.lastName}</p>
                <span
                  className={`mt-1 inline-flex h-6 min-w-8 items-center justify-center rounded-full px-2 text-xs font-bold text-primary-foreground ${
                    netScore >= 0 ? "bg-cc-green" : "bg-cc-red"
                  }`}
                >
                  {netScore} pts
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
              <div>
                <span className="text-muted-foreground block">Year &amp; Form</span>
                <span className="font-semibold text-foreground">Year {pupil.year} · {pupil.form}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">House</span>
                <span className="font-semibold text-foreground">{pupil.house}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">Positive / Neg</span>
                <span className="font-semibold">
                  <span className="text-cc-green-deep">+{pupil.positivePoints}</span> /{" "}
                  <span className="text-cc-red">-{pupil.negativePoints}</span>
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Target Level</span>
                <span className="rounded-xs bg-cc-orange px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                  {pupil.targetLevel}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2.5 text-xs">
              {pupil.fsm && <span className="rounded bg-cc-green-soft/60 px-1.5 py-0.5 font-semibold text-cc-green-deep">FSM</span>}
              {pupil.sen && <span className="rounded bg-cc-blue-soft px-1.5 py-0.5 font-semibold text-cc-blue">SEN</span>}
              {pupil.eal && (
                <span className="inline-flex items-center gap-1 rounded bg-cc-blue-soft px-1.5 py-0.5 font-semibold text-cc-blue">
                  <Flag className="h-3 w-3" /> EAL
                </span>
              )}
              {pupil.gifted && (
                <span className="inline-flex items-center gap-1 rounded bg-cc-yellow-soft px-1.5 py-0.5 font-semibold text-foreground">
                  <Star className="h-3 w-3 fill-cc-gold text-cc-gold" /> Gifted
                </span>
              )}
            </div>
          </div>

          {/* Pupil's Form & Random Subject Classes */}
          <div className="rounded border border-border bg-card p-4 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Form &amp; Random Classes ({pupilClasses.length})
            </h2>
            <ul className="divide-y divide-border text-xs">
              {pupilClasses.map((c) => (
                <li key={c.id} className="py-1.5 flex items-center justify-between gap-2">
                  <Link
                    to="/classes/$classId"
                    params={{ classId: c.id }}
                    className="font-semibold text-cc-blue hover:underline"
                  >
                    {c.code}
                  </Link>
                  <span className="text-muted-foreground truncate">
                    {c.isForm ? "Form Tutor" : c.subject} · {c.room}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Centre Charts, Pastoral Notes & Timeline */}
        <div className="flex-1 min-w-0 space-y-6">
          <div className="rounded border border-border bg-card p-5 space-y-6">
            <BehaviourBreakdownDonut events={pupilEvents} fallbackPupil={pupil} />
            <div className="border-t border-border pt-5">
              <WeeklyBehaviourChart events={pupilEvents} fallbackPupil={pupil} />
            </div>
          </div>

          {/* Pastoral Notes */}
          <section className="rounded border border-border bg-card p-5 space-y-3">
            <h2 className="cc-heading text-xl">Pastoral Notes ({pupilNotes.length})</h2>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                aria-label="Pastoral note category"
                value={noteCat}
                onChange={(e) => setNoteCat(e.target.value as PupilNote["category"])}
                className="h-9 rounded border border-input bg-background px-2 text-xs"
              >
                <option value="Pastoral">Pastoral</option>
                <option value="Safeguarding">Safeguarding</option>
                <option value="SEN">SEN</option>
                <option value="Parent Contact">Parent Contact</option>
                <option value="Academic">Academic</option>
                <option value="Support Plan">Support Plan</option>
              </select>
              <Textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Record a pastoral note, parent call, or check-in..."
                className="flex-1 text-xs"
              />
              <Button onClick={handleSaveNote} className="cc-btn-green gap-1 self-end">
                <Plus className="h-3.5 w-3.5" /> Add note
              </Button>
            </div>
            <div className="divide-y divide-border">
              {pupilNotes.length === 0 ? (
                <p className="py-4 text-xs text-muted-foreground">No pastoral notes for this pupil yet.</p>
              ) : (
                pupilNotes.map((n) => (
                  <div key={n.id} className="py-2.5 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="font-semibold text-cc-blue">{n.category} · {n.author}</span>
                      <span>{new Date(n.timestamp).toLocaleDateString("en-GB")}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-foreground">{n.text}</p>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Recent Behaviour Log */}
          <section className="rounded border border-border bg-card p-5 space-y-3">
            <h2 className="cc-heading text-xl">Recent Behaviour Log ({pupilEvents.length})</h2>
            <div className="divide-y divide-border text-xs">
              {pupilEvents.length === 0 ? (
                <p className="py-4 text-muted-foreground">No events recorded in this period.</p>
              ) : (
                pupilEvents.slice(0, 15).map((e) => (
                  <div key={e.id} className="flex items-center justify-between gap-2 py-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-primary-foreground ${
                          e.polarity === "positive" ? "bg-cc-green" : "bg-cc-red"
                        }`}
                      >
                        {e.points > 0 ? `+${e.points}` : e.points}
                      </span>
                      <div>
                        <span className="font-medium text-foreground">{e.behaviourLabel}</span>
                        <span className="text-muted-foreground">
                          {" "}in {e.classCode} by {e.teacher}
                        </span>
                      </div>
                    </div>
                    <span className="flex items-center gap-2 text-muted-foreground">
                      {new Date(e.timestamp).toLocaleDateString("en-GB")}
                      <button
                        type="button"
                        aria-label={`Delete ${e.behaviourLabel}`}
                        onClick={() => {
                          if (window.confirm(`Delete "${e.behaviourLabel}" (${e.points > 0 ? "+" : ""}${e.points})?`)) void deleteEvent(e.id).catch(() => undefined);
                        }}
                        className="hover:text-cc-red"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Date Range Selector (Frames 22 & 25) */}
        <DateRangeSidebar value={dateRange} onChange={setDateRange} />
      </div>

      {/* Pupil / Parent Mobile App Preview Modal (Frames 23 & 24) */}
      <Dialog open={accountPreview !== null} onOpenChange={(o) => !o && setAccountPreview(null)}>
        <DialogContent className="max-w-sm p-0 overflow-hidden">
          <DialogHeader className="bg-cc-blue px-4 py-3 text-primary-foreground">
            <DialogTitle className="flex items-center justify-between text-base font-medium text-primary-foreground">
              <span className="inline-flex items-center gap-2">
                <Smartphone className="h-4 w-4" />
                {accountPreview === "pupil" ? "Pupil App · Rewards Store" : "Parent App · Weekly Stats"}
              </span>
            </DialogTitle>
          </DialogHeader>

          {accountPreview === "pupil" ? (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between rounded bg-cc-surface p-3 border border-border">
                <span className="text-sm font-medium text-foreground">Rewards Balance:</span>
                <span className="rounded-full bg-cc-green px-3 py-1 text-xs font-bold text-primary-foreground">
                  {Math.max(0, netScore)} points
                </span>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {REWARD_STORE_ITEMS.map((item) => {
                  const canAfford = netScore >= item.cost;
                  const count = redeemed.filter((id) => id === item.id).length;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded border border-border p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-foreground flex items-center gap-1.5">
                          <Gift className="h-3.5 w-3.5 text-cc-orange" /> {item.name}
                        </p>
                        <p className="text-muted-foreground">
                          {item.category} · {item.cost} pts {count > 0 ? `(Redeemed ×${count})` : ""}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        disabled={!canAfford}
                        className="cc-btn-green h-7 text-xs"
                        onClick={() => redeemReward(pupil.id, item.id, item.cost, item.name)}
                      >
                        Redeem
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">
                  {pupil.firstName} {pupil.lastName} (Form {pupil.form})
                </span>
                <span className="text-cc-green-deep font-semibold">{pupil.shortTermPct}% positive</span>
              </div>
              <WeeklyBehaviourChart events={pupilEvents} fallbackPupil={pupil} />
              <p className="text-[11px] text-muted-foreground text-center">
                Parents receive instant push notifications when positive awards or detentions are logged.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <SupportPlanDialog open={planOpen} onOpenChange={setPlanOpen} pupil={pupil} events={pupilEvents} notes={pupilNotes} />

      <BehaviourAwardModal
        open={awardOpen}
        onOpenChange={setAwardOpen}
        pupilIds={[pupil.id]}
        {...(primaryClass ? { classId: primaryClass.id } : {})}
      />
    </main>
  );
}