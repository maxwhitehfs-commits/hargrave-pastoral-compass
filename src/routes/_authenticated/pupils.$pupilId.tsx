import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Flag, Gift, Plus, ShieldAlert, Smartphone, Sparkles, Star, Trash2 } from "lucide-react";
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
            PUPIL ACCOUNT
          </button>
          <button
            type="button"
            onClick={() => setAccountPreview("parent")}
            className="cc-btn-green rounded-xs px-3 py-1.5 text-xs"
          >
            PARENT ACCOUNT
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cc-btn-green rounded-xs px-3 py-1.5 text-xs"
          >
            PRINT
          </button>
          <button
            type="button"
            onClick={() => setPlanOpen(true)}
            className="cc-btn-green rounded-xs px-3 py-1.5 text-xs font-bold bg-[#1e88e5] hover:bg-[#1565c0] flex items-center gap-1"
          >
            <Sparkles className="h-3.5 w-3.5" /> DRAFT SUPPORT PLAN (AI)
          </button>
          <button
            type="button"
            onClick={() => setAwardOpen(true)}
            className="cc-btn-green rounded-xs px-3.5 py-1.5 text-xs font-bold shadow-xs"
          >
            AWARD BEHAVIOUR
          </button>
        </div>
      </section>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <aside className="lg:col-span-1">
          <DateRangeSidebar value={dateRange} onChange={setDateRange} />
        </aside>

        <div className="space-y-6 lg:col-span-3">
          {/* Pupil Summary Card */}
          <section className="rounded border border-border bg-card p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <PupilAvatar pupil={pupil} size="lg" />
                <div>
                  <h2 className="cc-heading text-xl">
                    {pupil.firstName} {pupil.lastName}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Year {pupil.year} · Form {pupil.form} · Target Level: {pupil.targetLevel || "N/A"}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1 text-[11px]">
                    {pupil.sen && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-900">
                        SEN
                      </span>
                    )}
                    {pupil.fsm && (
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 font-bold text-sky-900">
                        FSM
                      </span>
                    )}
                    {pupil.eal && (
                      <span className="rounded bg-purple-100 px-1.5 py-0.5 font-bold text-purple-900">
                        EAL
                      </span>
                    )}
                    {pupil.pupilPremium && (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-900">
                        Pupil Premium
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Point Circles */}
              <div className="flex items-center gap-3 self-end sm:self-center">
                <div className="text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cc-green text-sm font-bold text-primary-foreground shadow-xs">
                    +{pupil.positivePoints}
                  </div>
                  <span className="mt-1 block text-[10px] font-semibold uppercase text-muted-foreground">
                    Positives
                  </span>
                </div>
                <div className="text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cc-red text-sm font-bold text-primary-foreground shadow-xs">
                    -{pupil.negativePoints}
                  </div>
                  <span className="mt-1 block text-[10px] font-semibold uppercase text-muted-foreground">
                    Negatives
                  </span>
                </div>
                <div className="text-center">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold text-primary-foreground shadow-xs ${
                      netScore >= 0 ? "bg-cc-navy" : "bg-cc-red"
                    }`}
                  >
                    {netScore > 0 ? `+${netScore}` : netScore}
                  </div>
                  <span className="mt-1 block text-[10px] font-semibold uppercase text-muted-foreground">
                    Net Score
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Charts Row */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="rounded border border-border bg-card p-5">
              <h3 className="cc-heading text-lg mb-3">Weekly Behaviour Trend</h3>
              <WeeklyBehaviourChart events={pupilEvents} />
            </section>

            <section className="rounded border border-border bg-card p-5">
              <h3 className="cc-heading text-lg mb-3">Behaviour Breakdown</h3>
              <BehaviourBreakdownDonut events={pupilEvents} />
            </section>
          </div>

          {/* Pastoral Notes */}
          <section className="rounded border border-border bg-card p-5 space-y-4">
            <h2 className="cc-heading text-xl">Pastoral &amp; Safeguarding Notes</h2>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={noteCat}
                onChange={(e) => setNoteCat(e.target.value as PupilNote["category"])}
                className="h-9 rounded border border-input bg-card px-2.5 text-xs font-semibold"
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
                pupilNotes.map((n) => {
                  const isSafeguarding =
                    n.category === "Safeguarding" ||
                    n.text.includes("SAFEGUARDING") ||
                    n.text.includes("MyConcern");

                  return (
                    <div key={n.id} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-semibold ${
                              isSafeguarding ? "text-rose-600 dark:text-rose-400" : "text-cc-blue"
                            }`}
                          >
                            {n.category} · {n.author}
                          </span>
                          {isSafeguarding && (
                            <Link
                              to="/myconcern/dashboard"
                              className="inline-flex items-center gap-1 rounded bg-[#008b99] hover:bg-[#007380] px-2 py-0.5 text-[10px] font-bold text-white transition-colors shadow-xs"
                            >
                              <ShieldAlert className="h-3 w-3" /> View on MyConcern
                            </Link>
                          )}
                        </div>
                        <span>{new Date(n.timestamp).toLocaleDateString("en-GB")}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-foreground">{n.text}</p>
                    </div>
                  );
                })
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
                pupilEvents.slice(0, 15).map((e) => {
                  const isSafeguardingEvent =
                    e.behaviourLabel.toLowerCase().includes("safeguarding") ||
                    (e.comment && (e.comment.includes("SAFEGUARDING") || e.comment.includes("MyConcern")));

                  return (
                    <div key={e.id} className="flex items-center justify-between gap-2 py-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-primary-foreground ${
                            isSafeguardingEvent
                              ? "bg-[#008b99]"
                              : e.polarity === "positive"
                              ? "bg-cc-green"
                              : "bg-cc-red"
                          }`}
                        >
                          {e.points > 0 ? `+${e.points}` : e.points}
                        </span>
                        <div>
                          <span className="font-medium text-foreground">{e.behaviourLabel}</span>
                          <span className="text-muted-foreground">
                            {" "}in {e.classCode} by {e.teacher}
                          </span>
                          {isSafeguardingEvent && (
                            <Link
                              to="/myconcern/dashboard"
                              className="ml-2 inline-flex items-center gap-1 rounded bg-[#008b99] hover:bg-[#007380] px-1.5 py-0.5 text-[10px] font-bold text-white transition-colors"
                            >
                              <ShieldAlert className="h-2.5 w-2.5" /> View on MyConcern
                            </Link>
                          )}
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
                  );
                })
              )}
            </div>
          </section>

          {/* Reward Store / Pupil Badges */}
          <section className="rounded border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="cc-heading text-xl">Reward Store &amp; Redemptions</h2>
              <span className="text-xs text-muted-foreground">
                Available balance: <strong className="text-cc-green font-bold">{pupil.positivePoints} pts</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {REWARD_STORE_ITEMS.map((item) => {
                const canAfford = pupil.positivePoints >= item.cost;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded border border-border bg-muted/20 p-3 text-center text-xs"
                  >
                    <div>
                      <Gift className="mx-auto h-6 w-6 text-cc-green mb-1.5" />
                      <p className="font-semibold text-foreground">{item.name}</p>
                      <p className="text-[11px] text-muted-foreground">{item.category}</p>
                      <p className="mt-1 font-bold text-cc-green">{item.cost} points</p>
                    </div>
                    <Button
                      size="sm"
                      disabled={!canAfford}
                      onClick={() => void redeemReward(pupil.id, item.id)}
                      className="mt-2.5 h-7 text-[11px]"
                    >
                      Redeem
                    </Button>
                  </div>
                );
              })}
            </div>

            {redeemed.length > 0 && (
              <div className="border-t border-border pt-3">
                <p className="text-xs font-bold text-foreground mb-2">Redeemed Items:</p>
                <div className="flex flex-wrap gap-2">
                  {redeemed.map((r, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded bg-muted px-2 py-1 text-xs text-muted-foreground"
                    >
                      <Star className="h-3 w-3 text-cc-gold" />
                      {r.itemName} ({new Date(r.timestamp).toLocaleDateString("en-GB")})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Pupil / Parent Account Preview Dialog */}
      <Dialog open={Boolean(accountPreview)} onOpenChange={() => setAccountPreview(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {accountPreview === "pupil" ? "Pupil Account Access Code" : "Parent Account Invitation"}
            </DialogTitle>
          </DialogHeader>

          {accountPreview === "pupil" ? (
            <div className="space-y-4 text-xs">
              <p className="text-muted-foreground">
                Give this confidential access code to {pupil.firstName} to log into ClassCharts Pupil Portal:
              </p>
              <div className="rounded border border-cc-blue bg-blue-50/50 p-4 text-center">
                <span className="text-2xl font-black tracking-wider text-cc-blue font-mono">
                  HFS-{pupil.firstName.slice(0, 3).toUpperCase()}{pupil.year}9X
                </span>
              </div>
              <p className="text-muted-foreground text-[11px]">
                Pupil login link: <code>https://www.classcharts.com/student/login</code>
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <p className="text-muted-foreground">
                Parent invitation code for {pupil.firstName}&apos;s parents / carers:
              </p>
              <div className="rounded border border-emerald-500 bg-emerald-50/50 p-4 text-center">
                <span className="text-2xl font-black tracking-wider text-emerald-800 font-mono">
                  P-HARG-{pupil.lastName.slice(0, 3).toUpperCase()}2026
                </span>
              </div>
              <p className="text-muted-foreground text-[11px]">
                Parents can download the ClassCharts Parents app on iOS and Android or visit{" "}
                <code>https://www.classcharts.com/parent/login</code>.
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
      />
    </main>
  );
}
