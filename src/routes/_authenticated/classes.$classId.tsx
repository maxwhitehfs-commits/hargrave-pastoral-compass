import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  Award,
  BarChart2,
  Calendar,
  Check,
  ChevronDown,
  ClipboardList,
  Eye,
  EyeOff,
  Flag,
  Frown,
  Gavel,
  Image as ImageIcon,
  Meh,
  Pin,
  Printer,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Star,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useClassCharts } from "@/context/ClassChartsContext";
import { ClassChartsEmblem } from "@/components/classcharts/ClassChartsLogo";
import { PupilAvatar } from "@/components/classcharts/PupilAvatar";
import { BehaviourIcon } from "@/components/classcharts/BehaviourIcons";
import { BehaviourAwardModal } from "@/components/classcharts/BehaviourAwardModal";
import { DetentionDialog } from "@/components/classcharts/DetentionDialog";
import {
  EndClassReportDialog,
  OnReportCardDialog,
  PupilDataDialog,
  RearrangePupilsDialog,
} from "@/components/classcharts/SeatingPanels";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getPairInfluence } from "@/data/schoolGenerator";
import type { DeskSlot } from "@/types/classcharts";
import {
  applyRoomPreset,
  optimiseSeatingForBehaviour,
  rearrangeSeatingByData,
} from "@/lib/seatingAlgorithms";

export const Route = createFileRoute("/_authenticated/classes/$classId")({
  component: ClassSeatingPlanPage,
});

function ClassSeatingPlanPage() {
  const navigate = useNavigate();
  const { classId } = Route.useParams();
  const {
    classes,
    pupils,
    behaviourTypes: behaviours = [],
    events,
    getSeatingGrid,
    setSeatingGrid,
    awardBehaviour,
    addNote,
    staff,
  } = useClassCharts();

  const cls = classes.find((c) => c.id === classId) ?? classes[0];
  const pupilById = useMemo(() => new Map(pupils.map((p) => [p.id, p])), [pupils]);

  const slots = useMemo(() => {
    if (!cls) return [];
    return getSeatingGrid(cls.id);
  }, [cls, getSeatingGrid]);

  const [showPhotos, setShowPhotos] = useState(true);
  const [showScores, setShowScores] = useState(true);
  const [showSEN, setShowSEN] = useState(true);
  const [showFSM, setShowFSM] = useState(true);
  const [showEAL, setShowEAL] = useState(true);
  const [showOnReport, setShowOnReport] = useState(true);
  const [showTarget, setShowTarget] = useState(false);

  const [deskShape, setDeskShape] = useState<"single" | "double" | "pod" | "horseshoe">("single");
  const [influencesOn, setInfluencesOn] = useState(false);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedDeskIndices, setSelectedDeskIndices] = useState<Set<number>>(new Set());

  const [quickPupilId, setQuickPupilId] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<"positive" | "negative" | "wellbeing" | "report" | "safeguarding">("positive");
  const [incidentNote, setIncidentNote] = useState("");
  const [incidentOutcome, setIncidentOutcome] = useState("Discussed with Pupil");
  const [incidentStaffReferral, setIncidentStaffReferral] = useState("pastoral_lead");
  const [incidentReferralUrgency, setIncidentReferralUrgency] = useState("standard");
  const [issueDetentionWithIncident, setIssueDetentionWithIncident] = useState(false);
  const [wellbeingMood, setWellbeingMood] = useState<number | null>(null);
  const [safeguardingStaff, setSafeguardingStaff] = useState("");
  const [safeguardingReason, setSafeguardingReason] = useState("");
  const [safeguardingConcern, setSafeguardingConcern] = useState<string[]>([]);
  const [reportPeriod, setReportPeriod] = useState("Period 1");
  const [reportStatus, setReportStatus] = useState<"met" | "partially_met" | "not_met">("met");
  const [reportComment, setReportComment] = useState("");

  const [unseatedDrawerOpen, setUnseatedDrawerOpen] = useState(false);
  const [rearrangeOpen, setRearrangeOpen] = useState(false);
  const [pupilDataOpen, setPupilDataOpen] = useState(false);
  const [endClassReportOpen, setEndClassReportOpen] = useState(false);
  const [detentionDialogOpen, setDetentionDialogOpen] = useState(false);
  const [fullReportModalPupil, setFullReportModalPupil] = useState<any | null>(null);

  if (!cls) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Class not found.{" "}
        <Link to="/classes" className="text-primary underline">
          Back to Classes
        </Link>
      </div>
    );
  }

  const seatedPupilIds = new Set(
    slots
      .filter((s): s is { kind: "pupil"; pupilId: string } => s.kind === "pupil")
      .map((s) => s.pupilId)
  );
  const unseatedPupils = cls.pupilIds
    .filter((id) => !seatedPupilIds.has(id))
    .map((id) => pupilById.get(id))
    .filter(Boolean) as typeof pupils;

  const quickPupil = quickPupilId ? pupilById.get(quickPupilId) ?? null : null;

  const positiveBehaviours = behaviours.filter((b) => b.polarity === "positive");
  const negativeBehaviours = behaviours.filter((b) => b.polarity === "negative");

  const [swapFirstIndex, setSwapFirstIndex] = useState<number | null>(null);
  const [randomHighlightedPupilId, setRandomHighlightedPupilId] = useState<string | null>(null);

  const [awardModalOpen, setAwardModalOpen] = useState(false);
  const [modalPupilIds, setModalPupilIds] = useState<string[]>([]);

  const handlePickRandom = () => {
    const activeIds = Array.from(seatedPupilIds);
    if (activeIds.length === 0) {
      toast.info("No pupils seated in this room to pick from");
      return;
    }
    const chosen = activeIds[Math.floor(Math.random() * activeIds.length)]!;
    setRandomHighlightedPupilId(chosen);
    setQuickPupilId(chosen);
    setSidebarTab("positive");
    const p = pupilById.get(chosen);
    toast.success(`Selected: ${p?.firstName} ${p?.lastName}`);
  };

  const handleApplyPreset = (preset: "rows" | "pairs" | "groups" | "horseshoe") => {
    const updated = applyRoomPreset(cls.pupilIds, cls.rows, cls.cols, preset);
    setSeatingGrid(cls.id, updated);
    toast.success(`Applied ${preset} room layout`);
  };

  const handleUnseatAll = () => {
    const cleared: DeskSlot[] = slots.map((s) => (s.kind === "aisle" ? { kind: "aisle" } : { kind: "empty" }));
    setSeatingGrid(cls.id, cleared);
    setSelectedDeskIndices(new Set());
    setSwapFirstIndex(null);
    toast.success("All pupils unseated to side drawer");
  };

  const handleDeskClick = (index: number) => {
    const slot = slots[index];
    if (!slot) return;

    if (multiSelectMode) {
      const next = new Set(selectedDeskIndices);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      setSelectedDeskIndices(next);
      return;
    }

    if (swapFirstIndex !== null) {
      if (swapFirstIndex === index) {
        setSwapFirstIndex(null);
        return;
      }
      const updated = [...slots];
      const slotA = updated[swapFirstIndex];
      const slotB = updated[index];
      if (slotA && slotB) {
        updated[swapFirstIndex] = slotB;
        updated[index] = slotA;
        setSeatingGrid(cls.id, updated);
        toast.success("Pupils swapped desks");
      }
      setSwapFirstIndex(null);
      return;
    }

    if (slot.kind === "pupil") {
      setQuickPupilId(slot.pupilId);
      setSidebarTab("positive");
    }
  };

  const handleQuickAward = (behaviourId: string) => {
    if (!quickPupil) return;
    const beh = behaviours.find((b) => b.id === behaviourId);
    if (!beh) return;

    awardBehaviour({
      pupilIds: [quickPupil.id],
      behaviourId: beh.id,
      classId: cls.id,
      ...(incidentNote.trim() ? { comment: incidentNote.trim() } : {}),
    });

    if (incidentNote.trim()) {
      addNote(
        quickPupil.id,
        `[Incident Outcome: ${incidentOutcome}] ${incidentNote.trim()}`,
        "Pastoral"
      );
    }

    toast.success(`Awarded ${beh.label} to ${quickPupil.firstName}`);
    setIncidentNote("");
  };

  const handleSaveWellbeing = () => {
    if (!quickPupil) return;
    addNote(
      quickPupil.id,
      `[Wellbeing Check-in] Mood: ${wellbeingMood ?? 0}. Note: ${incidentNote || "Routine pastoral tracker update."}`,
      "Pastoral"
    );
    toast.success(`Saved wellbeing check for ${quickPupil.firstName}`);
    setIncidentNote("");
  };

  const handleSaveSafeguarding = () => {
    if (!quickPupil) return;
    addNote(
      quickPupil.id,
      `[SAFEGUARDING CONCERN] Staff: ${safeguardingStaff || "Class Teacher"} | Concerns: ${
        safeguardingConcern.join(", ") || "General Concern"
      } | Details: ${safeguardingReason}`,
      "Safeguarding"
    );
    toast.error(`Safeguarding incident logged for ${quickPupil.firstName}`);
    setSafeguardingReason("");
    setSafeguardingConcern([]);
  };

  const handleSignOffReport = () => {
    if (!quickPupil) return;
    addNote(
      quickPupil.id,
      `[On-Report Sign-off] ${reportPeriod}: ${
        reportStatus === "met" ? "Target Met" : reportStatus === "partially_met" ? "Partially Met" : "Target Not Met"
      }. Comment: ${reportComment || "Completed in class."}`,
      "Academic"
    );
    toast.success(`Signed off ${reportPeriod} for ${quickPupil.firstName}`);
    setReportComment("");
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-muted/20 pb-20">
      {/* CLASSROOM TOP TOOLBAR */}
      <header className="sticky top-0 z-20 border-b border-border bg-card px-4 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/classes" className="flex items-center gap-2 group">
              <ClassChartsEmblem size={32} />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-foreground">{cls.name}</h1>
                <span className="rounded bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  Room: {cls.room}
                </span>
                <span className="rounded bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  Year {cls.year}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Teacher: <span className="font-medium text-foreground">{cls.teacher}</span> ·{" "}
                {cls.pupilIds.length} enrolled ({seatedPupilIds.size} seated)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePickRandom}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-2xs hover:bg-muted"
            >
              <Shuffle className="h-3.5 w-3.5 text-cc-blue" />
              Random
            </button>

            <button
              type="button"
              onClick={() => {
                setMultiSelectMode(!multiSelectMode);
                setSelectedDeskIndices(new Set());
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-2xs transition-colors ${
                multiSelectMode
                  ? "border-red-600 bg-red-600 text-white"
                  : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Award Multiple
            </button>

            <button
              type="button"
              onClick={() => setUnseatedDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-2xs hover:bg-muted relative"
            >
              <Users className="h-3.5 w-3.5 text-amber-600" />
              Unseated
              {unseatedPupils.length > 0 && (
                <span className="ml-1 rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {unseatedPupils.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setModalPupilIds(Array.from(seatedPupilIds));
                setDetentionDialogOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-2xs hover:bg-muted"
            >
              <Gavel className="h-3.5 w-3.5 text-rose-600" />
              Detention
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-2xs hover:bg-muted"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Layout
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleApplyPreset("rows")}>
                  Traditional Rows
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleApplyPreset("pairs")}>
                  Pair Desks
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleApplyPreset("groups")}>
                  Group Pods
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleApplyPreset("horseshoe")}>
                  Horseshoe
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={() => setEndClassReportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              End Class
            </button>
          </div>
        </div>

        {/* SUB-TOOLBAR: BADGES & DESK CONTROLS */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide mr-1">
              Badges:
            </span>
            <button
              type="button"
              onClick={() => setShowPhotos(!showPhotos)}
              className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${
                showPhotos ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground"
              }`}
            >
              Photos
            </button>
            <button
              type="button"
              onClick={() => setShowScores(!showScores)}
              className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${
                showScores ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground"
              }`}
            >
              Scores
            </button>
            <button
              type="button"
              onClick={() => setShowSEN(!showSEN)}
              className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${
                showSEN ? "bg-amber-500/10 border-amber-500 text-amber-700 dark:text-amber-400" : "border-border text-muted-foreground"
              }`}
            >
              SEN
            </button>
            <button
              type="button"
              onClick={() => setShowFSM(!showFSM)}
              className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${
                showFSM ? "bg-cc-blue/10 border-cc-blue text-cc-blue" : "border-border text-muted-foreground"
              }`}
            >
              Pupil Premium
            </button>
            <button
              type="button"
              onClick={() => setShowEAL(!showEAL)}
              className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${
                showEAL ? "bg-purple-500/10 border-purple-500 text-purple-700 dark:text-purple-400" : "border-border text-muted-foreground"
              }`}
            >
              EAL
            </button>
            <button
              type="button"
              onClick={() => setShowOnReport(!showOnReport)}
              className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${
                showOnReport ? "bg-orange-500/10 border-orange-500 text-orange-700 dark:text-orange-400" : "border-border text-muted-foreground"
              }`}
            >
              On-Report
            </button>
            <button
              type="button"
              onClick={() => setShowTarget(!showTarget)}
              className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${
                showTarget ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground"
              }`}
            >
              Target Grades
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRearrangeOpen(true)}
              className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-semibold text-foreground hover:bg-muted"
            >
              <RotateCw className="h-3 w-3" />
              Rearrange
            </button>
            <button
              type="button"
              onClick={() => setPupilDataOpen(true)}
              className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-semibold text-foreground hover:bg-muted"
            >
              <BarChart2 className="h-3 w-3" />
              Pupil Data
            </button>
            <button
              type="button"
              onClick={handleUnseatAll}
              className="inline-flex items-center gap-1 rounded border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 px-2 py-1 text-[11px] font-bold hover:bg-rose-100 dark:hover:bg-rose-900/60"
            >
              <XCircle className="h-3 w-3" />
              Unseat all
            </button>
          </div>
        </div>
      </header>

      {/* MULTI-SELECT FLOATING BAR */}
      {multiSelectMode && (
        <div className="sticky top-[86px] z-20 bg-red-600 text-white px-4 py-2 shadow-md">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold">
              Award Multiple Pupils: {selectedDeskIndices.size} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const all = new Set<number>();
                  slots.forEach((s, idx) => {
                    if (s.kind === "pupil") all.add(idx);
                  });
                  setSelectedDeskIndices(all);
                }}
                className="rounded border border-border px-2 py-1 text-[11px] font-semibold hover:bg-muted"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectedDeskIndices(new Set())}
                className="rounded border border-border px-2 py-1 text-[11px] font-semibold hover:bg-muted"
              >
                Select None
              </button>
              <button
                type="button"
                disabled={selectedDeskIndices.size === 0}
                onClick={() => {
                  const ids = Array.from(selectedDeskIndices)
                    .map((idx) => {
                      const s = slots[idx];
                      return s && s.kind === "pupil" ? s.pupilId : null;
                    })
                    .filter((id): id is string => Boolean(id));
                  setModalPupilIds(ids);
                  setAwardModalOpen(true);
                }}
                className="rounded bg-red-600 px-3 py-1 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-40"
              >
                Choose Award
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN SEATING PLAN DESK GRID */}
      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-4 flex items-center justify-center">
          <div className="w-64 rounded-md border border-dashed border-border bg-card/60 py-1 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground shadow-2xs">
            Teacher Desk / Whiteboard
          </div>
        </div>

        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns: `repeat(${cls.cols}, minmax(0, 1fr))`,
          }}
        >
          {slots.map((slot, index) => {
            const p = slot.kind === "pupil" ? pupilById.get(slot.pupilId) ?? null : null;
            const isMultiSelected = selectedDeskIndices.has(index);
            const isRandomHighlighted = p && randomHighlightedPupilId === p.id;
            const isSwapSource = swapFirstIndex === index;

            return (
              <div
                key={index}
                onClick={() => handleDeskClick(index)}
                className={`relative flex flex-col justify-between rounded-lg border p-2 transition-all cursor-pointer select-none min-h-[96px] ${
                  isMultiSelected
                    ? "ring-4 ring-red-600 bg-red-50/20 border-red-600"
                    : isRandomHighlighted
                    ? "ring-4 ring-amber-400 border-amber-500 bg-amber-50/20"
                    : isSwapSource
                    ? "ring-2 ring-cc-blue border-cc-blue bg-cc-blue-soft/20"
                    : p
                    ? "bg-card dark:bg-card border-border hover:border-primary/50 text-foreground shadow-xs hover:shadow-md"
                    : "border-dashed border-border/80 bg-muted/10 hover:bg-muted/30"
                }`}
              >
                {p ? (
                  <>
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {showPhotos && (
                          <PupilAvatar pupil={p} size="sm" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">
                            {p.firstName} {p.lastName}
                          </div>
                          <div className="text-[10px] text-muted-foreground truncate">
                            {p.form}
                          </div>
                        </div>
                      </div>

                      {showScores && (
                        <div className="flex flex-col items-end shrink-0 text-[10px] font-extrabold leading-tight">
                          <span className="text-emerald-600">+{p.positivePoints}</span>
                          <span className="text-rose-600">-{p.negativePoints}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1 text-[9px] font-bold">
                      {showSEN && p.sen && (
                        <span className="rounded bg-amber-500 text-white px-1 py-0.2">
                          SEN
                        </span>
                      )}
                      {showFSM && p.fsm && (
                        <span className="rounded bg-cc-blue text-white px-1 py-0.2">
                          PP
                        </span>
                      )}
                      {showEAL && p.eal && (
                        <span className="rounded bg-purple-600 text-white px-1 py-0.2">
                          EAL
                        </span>
                      )}
                      {showOnReport && (p as { statusFlags?: string[] }).statusFlags?.includes("on_report") && (
                        <span className="rounded bg-orange-600 text-white px-1 py-0.2 font-bold">
                          OR
                        </span>
                      )}
                      {showTarget && (
                        <span className="rounded bg-muted text-foreground px-1 py-0.2 font-semibold">
                          Tgt: {p.targetLevel}
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex h-full items-center justify-center text-[11px] font-medium text-muted-foreground/60">
                    Empty Desk
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* UNSEATED PUPILS SLIDE-OUT TRAY */}
      {unseatedDrawerOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-80 bg-card border-l border-border shadow-2xl flex flex-col p-4 animate-in slide-in-from-right duration-200">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="font-bold text-sm text-foreground">Unseated Pupils</h2>
              <p className="text-xs text-muted-foreground">{unseatedPupils.length} pupils ready to seat</p>
            </div>
            <button
              type="button"
              onClick={() => setUnseatedDrawerOpen(false)}
              className="rounded p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto py-3 space-y-2">
            {unseatedPupils.map((pupil) => (
              <div
                key={pupil.id}
                className="flex items-center justify-between gap-2 p-2 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <PupilAvatar pupil={pupil} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">
                      {pupil.firstName} {pupil.lastName}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{pupil.form}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const firstEmpty = slots.findIndex((s) => s.kind === "empty");
                    if (firstEmpty === -1) {
                      toast.error("No empty desks available in this room");
                      return;
                    }
                    const updated = [...slots];
                    updated[firstEmpty] = { kind: "pupil", pupilId: pupil.id };
                    setSeatingGrid(cls.id, updated);
                    toast.success(`Seated ${pupil.firstName} at desk ${firstEmpty + 1}`);
                  }}
                  className="rounded bg-cc-blue px-2 py-1 text-[11px] font-bold text-white hover:bg-cc-blue/90"
                >
                  Place
                </button>
              </div>
            ))}
          </div>

          {unseatedPupils.length > 0 && (
            <button
              type="button"
              onClick={() => {
                let emptyIndex = 0;
                const updated = [...slots];
                unseatedPupils.forEach((p) => {
                  while (emptyIndex < updated.length && updated[emptyIndex]?.kind !== "empty") {
                    emptyIndex++;
                  }
                  if (emptyIndex < updated.length) {
                    updated[emptyIndex] = { kind: "pupil", pupilId: p.id };
                    emptyIndex++;
                  }
                });
                setSeatingGrid(cls.id, updated);
                toast.success("All pupils automatically placed into open desks");
                setUnseatedDrawerOpen(false);
              }}
              className="w-full rounded bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
            >
              Auto-Seat All
            </button>
          )}
        </div>
      )}

      {/* QUICK DRAWER */}
      {quickPupil && (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[500px] md:w-[560px] bg-background border-l border-border shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
          <div className="bg-[#17a2b8] text-white px-4 py-3 flex items-center justify-between">
            <span className="font-bold text-sm tracking-wide">PUPIL BEHAVIOUR & PASTORAL</span>
            <button
              type="button"
              onClick={() => setQuickPupilId(null)}
              className="rounded p-1 hover:bg-white/20 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-4 bg-muted/20 border-b border-border flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <PupilAvatar pupil={quickPupil} size="md" />
              <div>
                <div className="font-bold text-base text-foreground">
                  {quickPupil.firstName} {quickPupil.lastName}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                  <span>Year {quickPupil.year}</span>
                  <span>·</span>
                  <span>Form {quickPupil.form}</span>
                  {quickPupil.sen && <span className="font-semibold text-amber-600">SEN</span>}
                  {quickPupil.fsm && <span className="font-semibold text-cc-blue">PP</span>}
                  {(quickPupil as { statusFlags?: string[] }).statusFlags?.includes("on_report") && (
                    <span className="font-bold text-orange-600">ON REPORT</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-extrabold text-xs px-2 py-0.5">
                +{quickPupil.positivePoints}
              </span>
              <span className="rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 font-extrabold text-xs px-2 py-0.5">
                -{quickPupil.negativePoints}
              </span>
            </div>
          </div>

          {/* Drawer Navigation Tabs */}
          <div className="flex border-b border-border bg-card text-xs font-bold overflow-x-auto">
            <button
              type="button"
              onClick={() => setSidebarTab("positive")}
              className={`px-4 py-2.5 transition-colors border-b-2 ${
                sidebarTab === "positive"
                  ? "border-[#28a745] text-[#28a745] bg-background"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Positive
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab("negative")}
              className={`px-4 py-2.5 transition-colors border-b-2 ${
                sidebarTab === "negative"
                  ? "border-[#e83e8c] text-[#e83e8c] bg-background"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Negative
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab("wellbeing")}
              className={`px-4 py-2.5 transition-colors border-b-2 ${
                sidebarTab === "wellbeing"
                  ? "border-[#17a2b8] text-[#17a2b8] bg-background"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Wellbeing
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab("safeguarding")}
              className={`px-4 py-2.5 transition-colors border-b-2 ${
                sidebarTab === "safeguarding"
                  ? "border-[#ff4757] text-[#ff4757] bg-background"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Safeguarding
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab("report")}
              className={`px-4 py-2.5 transition-colors border-b-2 ${
                sidebarTab === "report"
                  ? "border-amber-600 text-amber-600 bg-background"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              On-Report
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {sidebarTab === "positive" && (
              <div className="grid grid-cols-2 gap-2">
                {positiveBehaviours.map((beh) => (
                  <button
                    key={beh.id}
                    type="button"
                    onClick={() => handleQuickAward(beh.id)}
                    className="flex items-center gap-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 p-2.5 text-left hover:bg-emerald-100 transition-colors"
                  >
                    <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-emerald-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">{beh.label}</div>
                      <div className="text-[11px] font-extrabold text-emerald-600">+{beh.points}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {sidebarTab === "negative" && (
              <div className="grid grid-cols-2 gap-2">
                {negativeBehaviours.map((beh) => (
                  <button
                    key={beh.id}
                    type="button"
                    onClick={() => handleQuickAward(beh.id)}
                    className="flex items-center gap-2.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/20 p-2.5 text-left hover:bg-rose-100 transition-colors"
                  >
                    <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-rose-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">{beh.label}</div>
                      <div className="text-[11px] font-extrabold text-rose-600">{beh.points}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {sidebarTab === "wellbeing" && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1.5">Mood Rating</label>
                  <div className="grid grid-cols-5 gap-1.5 text-center">
                    {[-2, -1, 0, 1, 2].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setWellbeingMood(m)}
                        className={`p-2 rounded-lg border text-sm font-bold ${
                          wellbeingMood === m ? "border-[#17a2b8] bg-[#17a2b8] text-white" : "border-border bg-muted/30"
                        }`}
                      >
                        {m === -2 ? "😢 -2" : m === -1 ? "🙁 -1" : m === 0 ? "😐 0" : m === 1 ? "🙂 +1" : "😄 +2"}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSaveWellbeing}
                  className="w-full rounded-lg bg-[#17a2b8] py-2 text-xs font-bold text-white hover:bg-[#138496]"
                >
                  Save Wellbeing Check
                </button>
              </div>
            )}

            {sidebarTab === "safeguarding" && (
              <div className="space-y-3">
                <textarea
                  value={safeguardingReason}
                  onChange={(e) => setSafeguardingReason(e.target.value)}
                  placeholder="Record immediate safeguarding or pastoral concern details..."
                  className="w-full rounded border border-border p-2 text-xs h-24"
                />
                <button
                  type="button"
                  onClick={handleSaveSafeguarding}
                  className="w-full rounded-lg bg-[#ff4757] py-2 text-xs font-bold text-white hover:bg-[#e04050]"
                >
                  Log Safeguarding Incident
                </button>
              </div>
            )}

            {sidebarTab === "report" && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <select
                    value={reportPeriod}
                    onChange={(e) => setReportPeriod(e.target.value)}
                    className="flex-1 rounded border border-border bg-background p-1.5 text-xs font-semibold"
                  >
                    <option>Period 1</option>
                    <option>Period 2</option>
                    <option>Period 3</option>
                    <option>Period 4</option>
                    <option>Period 5</option>
                  </select>
                  <select
                    value={reportStatus}
                    onChange={(e) => setReportStatus(e.target.value as any)}
                    className="flex-1 rounded border border-border bg-background p-1.5 text-xs font-semibold"
                  >
                    <option value="met">Target Met</option>
                    <option value="partially_met">Partially Met</option>
                    <option value="not_met">Not Met</option>
                  </select>
                </div>
                <input
                  value={reportComment}
                  onChange={(e) => setReportComment(e.target.value)}
                  placeholder="Teacher lesson comment..."
                  className="w-full rounded border border-border p-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSignOffReport}
                  className="w-full rounded-lg bg-amber-600 py-2 text-xs font-bold text-white hover:bg-amber-700"
                >
                  Sign Off Lesson
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* DIALOGS */}
      <BehaviourAwardModal
        open={awardModalOpen}
        onOpenChange={setAwardModalOpen}
        pupilIds={modalPupilIds}
        classId={cls.id}
      />

      <DetentionDialog
        open={detentionDialogOpen}
        onOpenChange={setDetentionDialogOpen}
        pupilIds={modalPupilIds.length > 0 ? modalPupilIds : quickPupil ? [quickPupil.id] : []}
      />

      <EndClassReportDialog
        open={endClassReportOpen}
        onOpenChange={(open) => {
          setEndClassReportOpen(open);
          if (!open) {
            navigate({ to: "/classes" });
          }
        }}
        classId={cls.id}
        classNameText={cls.name}
      />

      <RearrangePupilsDialog
        open={rearrangeOpen}
        onOpenChange={setRearrangeOpen}
        onOptimise={() => {
          const res = optimiseSeatingForBehaviour(slots, cls.cols, pupilById);
          setSeatingGrid(cls.id, res.slots);
          toast.success("Seating rearranged for behaviour");
        }}
      />

      <PupilDataDialog open={pupilDataOpen} onOpenChange={setPupilDataOpen} />
    </div>
  );
}
