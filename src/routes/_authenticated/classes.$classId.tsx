import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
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
import {
  applyRoomPreset,
  optimiseSeatingForBehaviour,
  rearrangeSeatingByData,
} from "@/lib/seatingAlgorithms";

export const Route = createFileRoute("/_authenticated/classes/$classId")({
  component: ClassSeatingPlanPage,
});

function ClassSeatingPlanPage() {
  const { classId } = Route.useParams();
  const {
    classes,
    pupils,
    behaviours,
    events,
    seatingByClass,
    setSeatingGrid,
    awardBehaviour,
    addNote,
    staff,
  } = useClassCharts();

  const cls = classes.find((c) => c.id === classId) ?? classes[0];
  const pupilById = useMemo(() => new Map(pupils.map((p) => [p.id, p])), [pupils]);

  const slots = useMemo(() => {
    if (!cls) return [];
    const saved = seatingByClass[cls.id];
    if (saved && saved.length > 0) return saved;

    const total = cls.rows * cls.cols;
    const initial = [];
    cls.pupilIds.forEach((pid, i) => {
      if (i < total) {
        initial.push({ slotId: `slot-${i}`, deskIndex: i, kind: "pupil" as const, pupilId: pid });
      }
    });
    for (let i = cls.pupilIds.length; i < total; i++) {
      initial.push({ slotId: `slot-${i}`, deskIndex: i, kind: "empty" as const });
    }
    return initial;
  }, [cls, seatingByClass]);

  const [showPhotos, setShowPhotos] = useState(true);
  const [showTargetGrade, setShowTargetGrade] = useState(false);
  const [showSen, setShowSen] = useState(true);
  const [showFsm, setShowFsm] = useState(true);
  const [showEal, setShowEal] = useState(false);
  const [showGifted, setShowGifted] = useState(false);
  const [showOnReport, setShowOnReport] = useState(true);
  const [showInfluences, setShowInfluences] = useState(false);

  const [multiMode, setMultiMode] = useState(false);
  const [selectedDeskIndices, setSelectedDeskIndices] = useState<number[]>([]);
  const [swapFirstIdx, setSwapFirstIdx] = useState<number | null>(null);
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);
  const [randomHighlightId, setRandomHighlightId] = useState<string | null>(null);

  const [awardModalOpen, setAwardModalOpen] = useState(false);
  const [modalPupilIds, setModalPupilIds] = useState<string[]>([]);
  const [quickPupilId, setQuickPupilId] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<"positive" | "negative" | "wellbeing" | "sen" | "safeguarding" | "notes" | "qa" | "report">("positive");
  const [sidebarSelectedBehaviourId, setSidebarSelectedBehaviourId] = useState<string | null>(null);
  const [sidebarComment, setSidebarComment] = useState("");
  const [sidebarOutcome, setSidebarOutcome] = useState("Discussed with Pupil");
  const [sidebarReferOpen, setSidebarReferOpen] = useState(false);
  const [sidebarReferColleague, setSidebarReferColleague] = useState("Pastoral Lead");
  const [sidebarReferPriority, setSidebarReferPriority] = useState<"Standard" | "Urgent" | "Immediate">("Standard");
  const [sidebarDateOpen, setSidebarDateOpen] = useState(false);
  const [sidebarCustomDate, setSidebarCustomDate] = useState(() => new Date().toISOString().slice(0, 16));

  const [wellbeingMood, setWellbeingMood] = useState<number | null>(0);
  const [wellbeingTrackers, setWellbeingTrackers] = useState<Record<string, { teacher: boolean; parent: boolean; pupil: boolean; alerts: boolean }>>({
    "Exam pressure": { teacher: false, parent: false, pupil: false, alerts: false },
    Anxiety: { teacher: false, parent: false, pupil: false, alerts: false },
    Anger: { teacher: false, parent: false, pupil: false, alerts: false },
    Abuse: { teacher: false, parent: false, pupil: false, alerts: false },
    Tiredness: { teacher: false, parent: false, pupil: false, alerts: false },
    "Physical fitness": { teacher: false, parent: false, pupil: false, alerts: false },
    "Physical appearance": { teacher: false, parent: false, pupil: false, alerts: false },
  });
  const [wellbeingNote, setWellbeingNote] = useState("");

  const [sgReporter, setSgReporter] = useState("Mr Paul Brown");
  const [sgDate, setSgDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [sgConcerns, setSgConcerns] = useState<string[]>(["Antisocial behaviour"]);
  const [sgReason, setSgReason] = useState("");
  const [sgAllegation, setSgAllegation] = useState(false);

  const [newNoteText, setNewNoteText] = useState("");
  const [qaQuestion, setQaQuestion] = useState("");
  const [qaRating, setQaRating] = useState<"correct" | "partial" | "incorrect">("correct");

  const [reportPeriod, setReportPeriod] = useState("Period 1");
  const [reportScore, setReportScore] = useState<"met" | "partial" | "not_met">("met");
  const [reportComment, setReportComment] = useState("");

  const [unseatedDrawerOpen, setUnseatedDrawerOpen] = useState(false);
  const [rearrangeOpen, setRearrangeOpen] = useState(false);
  const [pupilDataOpen, setPupilDataOpen] = useState(false);
  const [endClassReportOpen, setEndClassReportOpen] = useState(false);
  const [detentionDialogOpen, setDetentionDialogOpen] = useState(false);
  const [fullReportModalPupil, setFullReportModalPupil] = useState<any | null>(null);

  if (!cls) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted-foreground">Class not found.</p>
        <Link to="/classes" className="mt-4 inline-block text-primary underline">
          Back to classes
        </Link>
      </div>
    );
  }

  const seatedPupilIds = new Set(slots.filter((s) => s.kind === "pupil").map((s) => s.pupilId!));
  const unseatedPupils = cls.pupilIds
    .filter((id) => !seatedPupilIds.has(id))
    .map((id) => pupilById.get(id))
    .filter(Boolean);

  const classScoreMap = useMemo(() => {
    const map = new Map<string, number>();
    events
      .filter((e) => e.classId === cls.id)
      .forEach((e) => {
        const cur = map.get(e.pupilId) ?? 0;
        map.set(e.pupilId, cur + e.points);
      });
    return map;
  }, [events, cls.id]);

  const quickPupil = quickPupilId ? pupilById.get(quickPupilId) : null;
  const quickPupilScore = quickPupil ? classScoreMap.get(quickPupil.id) ?? 0 : 0;

  const handlePupilCardClick = (pupilId: string) => {
    if (multiMode) {
      const idx = slots.findIndex((s) => s.kind === "pupil" && s.pupilId === pupilId);
      if (idx >= 0) toggleDeskSelect(idx);
      return;
    }
    setQuickPupilId(pupilId);
    setSidebarTab("positive");
    setSidebarSelectedBehaviourId(null);
    setSidebarComment("");
  };

  const handleDeskSwap = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    const next = [...slots];
    const temp = next[fromIdx];
    next[fromIdx] = { ...next[toIdx]!, deskIndex: fromIdx };
    next[toIdx] = { ...temp!, deskIndex: toIdx };
    setSeatingGrid(cls.id, next);
    setSwapFirstIdx(null);
    setDragFromIdx(null);
    toast.success("Desks swapped");
  };

  const handleAutoSeatAll = () => {
    const emptyIndices: number[] = [];
    slots.forEach((s, idx) => {
      if (s.kind === "empty") emptyIndices.push(idx);
    });
    if (emptyIndices.length === 0) {
      toast.error("No empty desks available");
      return;
    }
    const next = [...slots];
    let placed = 0;
    unseatedPupils.forEach((p) => {
      if (!p) return;
      const slotIndex = emptyIndices[placed];
      if (slotIndex !== undefined) {
        next[slotIndex] = {
          slotId: next[slotIndex]?.slotId || `slot-${slotIndex}`,
          deskIndex: slotIndex,
          kind: "pupil",
          pupilId: p.id,
        };
        placed++;
      }
    });
    setSeatingGrid(cls.id, next);
    toast.success(`Automatically seated ${placed} pupil${placed === 1 ? "" : "s"}`);
    setUnseatedDrawerOpen(false);
  };

  const handlePickRandom = () => {
    const seated = slots.filter((s) => s.kind === "pupil");
    if (seated.length === 0) {
      if (pupils.length > 0) {
        const p = pupils[Math.floor(Math.random() * pupils.length)]!;
        setRandomHighlightId(p.id);
        setQuickPupilId(p.id);
        setSidebarTab("positive");
        toast.success(`Random pupil selected: ${p.firstName} ${p.lastName}`);
      }
      return;
    }
    const chosen = seated[Math.floor(Math.random() * seated.length)]!;
    if (chosen.kind === "pupil") {
      setRandomHighlightId(chosen.pupilId!);
      setQuickPupilId(chosen.pupilId!);
      setSidebarTab("positive");
      const p = pupilById.get(chosen.pupilId!);
      toast.success(`Random pupil: ${p ? `${p.firstName} ${p.lastName}` : chosen.pupilId}`);
    }
  };

  const handleUnseatAll = () => {
    const next = slots.map((s, idx) => ({
      slotId: s.slotId || `slot-${idx}`,
      deskIndex: idx,
      kind: "empty" as const,
    }));
    setSeatingGrid(cls.id, next);
    toast.info("All pupils unseated into the unseated tray");
    setUnseatedDrawerOpen(true);
  };

  const handleApplyPreset = (preset: "rows" | "pairs" | "groups" | "horseshoe") => {
    const next = applyRoomPreset(cls.pupilIds, cls.rows, cls.cols, preset);
    setSeatingGrid(cls.id, next);
    toast.success(`Applied ${preset} room layout`);
  };

  const toggleDeskSelect = (deskIdx: number) => {
    setSelectedDeskIndices((prev) =>
      prev.includes(deskIdx) ? prev.filter((i) => i !== deskIdx) : [...prev, deskIdx]
    );
  };

  const handleAwardMultiple = () => {
    const targetPupilIds = selectedDeskIndices
      .map((idx) => slots[idx])
      .filter((s) => s?.kind === "pupil")
      .map((s) => s!.pupilId!);
    if (targetPupilIds.length === 0) {
      toast.error("Please select at least one desk with a pupil");
      return;
    }
    setModalPupilIds(targetPupilIds);
    setAwardModalOpen(true);
  };

  const handleQuickAward = (behaviourId: string, pointOverride?: number) => {
    if (!quickPupil) return;
    const beh = behaviours.find((b) => b.id === behaviourId);
    if (!beh) return;

    let finalNote = sidebarComment.trim();
    if (sidebarOutcome) {
      finalNote = finalNote ? `${finalNote} [Outcome: ${sidebarOutcome}]` : `[Outcome: ${sidebarOutcome}]`;
    }
    if (sidebarReferOpen && sidebarReferColleague) {
      finalNote = `${finalNote} [Referred to: ${sidebarReferColleague} (${sidebarReferPriority})]`;
    }

    awardBehaviour({
      pupilIds: [quickPupil.id],
      behaviourId: beh.id,
      classId: cls.id,
      points: pointOverride ?? beh.points,
      note: finalNote || undefined,
    });

    toast.success(`Awarded ${beh.name} to ${quickPupil.firstName}`, {
      description: `${beh.points > 0 ? "+" : ""}${beh.points} points`,
    });
    setSidebarSelectedBehaviourId(null);
    setSidebarComment("");
  };

  const handleSaveWellbeing = () => {
    if (!quickPupil) return;
    const trackedItems = Object.entries(wellbeingTrackers)
      .filter(([, v]) => v.teacher || v.parent || v.pupil || v.alerts)
      .map(([k, v]) => {
        const flags = [];
        if (v.teacher) flags.push("Teacher");
        if (v.parent) flags.push("Parent");
        if (v.pupil) flags.push("Pupil");
        if (v.alerts) flags.push("Alerts");
        return `${k} (${flags.join(", ")})`;
      });

    const noteBody = `[Wellbeing Check-in] Mood: ${wellbeingMood ?? 0}. Trackers: ${trackedItems.length > 0 ? trackedItems.join("; ") : "None"}. Note: ${wellbeingNote || "No additional comments"}`;
    addNote({
      pupilId: quickPupil.id,
      author: "Mr S Dumbbell",
      content: noteBody,
      category: "Pastoral",
    });
    toast.success(`Wellbeing recorded for ${quickPupil.firstName}`);
    setWellbeingNote("");
  };

  const handleSaveSafeguarding = () => {
    if (!quickPupil) return;
    if (!sgReason.trim()) {
      toast.error("Please enter a reason for the safeguarding concern");
      return;
    }
    const noteBody = `[SAFEGUARDING CONCERN] Reported by: ${sgReporter}. Date: ${sgDate}. Concerns: ${sgConcerns.join(", ")}. Staff Allegation: ${sgAllegation ? "YES" : "No"}. Reason: ${sgReason}`;
    addNote({
      pupilId: quickPupil.id,
      author: sgReporter,
      content: noteBody,
      category: "Safeguarding",
    });
    toast.success("Safeguarding concern securely recorded and alerted to DSL");
    setSgReason("");
  };

  const positiveBehaviours = behaviours.filter((b) => b.type === "positive");
  const negativeBehaviours = behaviours.filter((b) => b.type === "negative");

  return (
    <div className="flex flex-col min-h-screen bg-muted/20">
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur-sm px-4 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/classes"
              className="flex items-center gap-2 font-bold text-foreground hover:text-primary transition-colors"
            >
              <ClassChartsEmblem size="sm" />
              <span className="text-base font-extrabold tracking-tight">{cls.name}</span>
            </Link>
            <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
              {cls.code}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMultiMode(!multiMode);
                setSelectedDeskIndices([]);
              }}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold transition-all shadow-xs ${
                multiMode
                  ? "bg-red-600 text-white ring-2 ring-red-600 ring-offset-2 animate-pulse"
                  : "bg-background border border-border text-foreground hover:bg-muted"
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Award Multiple
            </button>

            <button
              type="button"
              onClick={handlePickRandom}
              className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
              title="Pick a random pupil"
            >
              <Shuffle className="h-3.5 w-3.5 text-amber-500" />
              Random
            </button>

            <button
              type="button"
              onClick={() => setUnseatedDrawerOpen(true)}
              className="relative inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              <Users className="h-3.5 w-3.5" />
              Unseated
              {unseatedPupils.length > 0 && (
                <span className="ml-1 rounded-full bg-red-600 text-white px-1.5 py-0.2 text-[10px] font-bold">
                  {unseatedPupils.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDetentionDialogOpen(true)}
              className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              <Gavel className="h-3.5 w-3.5 text-destructive" />
              Detentions
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  <RotateCw className="h-3.5 w-3.5 text-muted-foreground" />
                  Layout
                  <ChevronDown className="h-3 w-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 bg-card border border-border">
                <DropdownMenuItem onClick={() => handleApplyPreset("rows")}>
                  Rows Preset
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleApplyPreset("pairs")}>
                  Pairs Preset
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
              className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
            >
              <BarChart2 className="h-3.5 w-3.5" />
              End Class
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-muted-foreground">Badges:</span>
            <button
              type="button"
              onClick={() => setShowPhotos(!showPhotos)}
              className={`rounded px-2 py-0.5 font-medium border ${
                showPhotos ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground"
              }`}
            >
              Photo
            </button>
            <button
              type="button"
              onClick={() => setShowSen(!showSen)}
              className={`rounded px-2 py-0.5 font-medium border ${
                showSen ? "bg-amber-100 border-amber-300 text-amber-800 dark:bg-amber-950 dark:text-amber-200" : "border-border text-muted-foreground"
              }`}
            >
              SEN
            </button>
            <button
              type="button"
              onClick={() => setShowFsm(!showFsm)}
              className={`rounded px-2 py-0.5 font-medium border ${
                showFsm ? "bg-blue-100 border-blue-300 text-blue-800 dark:bg-blue-950 dark:text-blue-200" : "border-border text-muted-foreground"
              }`}
            >
              FSM / PP
            </button>
            <button
              type="button"
              onClick={() => setShowTargetGrade(!showTargetGrade)}
              className={`rounded px-2 py-0.5 font-medium border ${
                showTargetGrade ? "bg-purple-100 border-purple-300 text-purple-800 dark:bg-purple-950 dark:text-purple-200" : "border-border text-muted-foreground"
              }`}
            >
              Target
            </button>
            <button
              type="button"
              onClick={() => setShowInfluences(!showInfluences)}
              className={`rounded px-2 py-0.5 font-medium border ${
                showInfluences ? "bg-emerald-100 border-emerald-300 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "border-border text-muted-foreground"
              }`}
            >
              Influences
            </button>
          </div>

          {!multiMode && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRearrangeOpen(true)}
                className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1 text-foreground hover:bg-muted"
              >
                <ArrowLeftRight className="h-3 w-3" />
                Rearrange
              </button>
              <button
                type="button"
                onClick={() => setPupilDataOpen(true)}
                className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1 text-foreground hover:bg-muted"
              >
                <SlidersHorizontal className="h-3 w-3" />
                Pupil Data
              </button>
              <button
                type="button"
                onClick={handleUnseatAll}
                className="inline-flex items-center gap-1 rounded border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-2.5 py-1 text-red-700 dark:text-red-300 hover:bg-red-100 text-xs font-medium"
              >
                <XCircle className="h-3 w-3" />
                Unseat all
              </button>
            </div>
          )}

          <div className="flex items-center gap-3 text-muted-foreground">
            <span>{cls.pupilIds.length} pupils</span>
            <span>·</span>
            <span>Room {cls.room}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 max-w-7xl mx-auto w-full">
        <div
          className="grid gap-3 transition-all"
          style={{ gridTemplateColumns: `repeat(${cls.cols}, minmax(0, 1fr))` }}
        >
          {slots.map((slot, idx) => {
            if (slot.kind === "empty") {
              const isDropTarget = dragFromIdx !== null && dragFromIdx !== idx;
              return (
                <div
                  key={slot.slotId || `empty-${idx}`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragFromIdx !== null) handleDeskSwap(dragFromIdx, idx);
                  }}
                  onClick={() => {
                    if (swapFirstIdx !== null) handleDeskSwap(swapFirstIdx, idx);
                  }}
                  className={`min-h-[105px] rounded-lg border-2 border-dashed p-2 transition-all flex flex-col items-center justify-center text-xs text-muted-foreground ${
                    isDropTarget
                      ? "border-primary bg-primary/5"
                      : swapFirstIdx !== null
                      ? "border-amber-400 bg-amber-50/50 cursor-pointer"
                      : "border-border/60 bg-card/40"
                  }`}
                >
                  <span>Desk {idx + 1}</span>
                  <span className="text-[10px] text-muted-foreground/60">Empty</span>
                </div>
              );
            }

            const p = pupilById.get(slot.pupilId!);
            if (!p) return null;

            const netScore = classScoreMap.get(p.id) ?? 0;
            const isMultiSelected = selectedDeskIndices.includes(idx);
            const isRandomHighlighted = randomHighlightId === p.id;

            return (
              <div
                key={slot.slotId || p.id}
                draggable
                onDragStart={() => setDragFromIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragFromIdx !== null) {
                    handleDeskSwap(dragFromIdx, idx);
                    setDragFromIdx(null);
                  }
                }}
                className={`group relative cursor-pointer rounded-lg border p-2.5 transition-all select-none hover:shadow-md ${
                  isMultiSelected
                    ? "ring-4 ring-red-600 border-red-600 bg-red-50/80 shadow-md"
                    : isRandomHighlighted
                    ? "ring-4 ring-amber-500 bg-amber-50 shadow-lg animate-pulse"
                    : "bg-card dark:bg-card border-border hover:border-primary/50 text-foreground shadow-xs hover:shadow-md"
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <div className="flex items-center gap-1.5">
                    {showPhotos ? (
                      <PupilAvatar pupil={p} size="sm" />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-muted text-foreground flex items-center justify-center font-bold text-[10px]">
                        {p.firstName[0]}
                      </div>
                    )}
                    {p.seatingPref !== "none" && (
                      <Pin
                        className={`h-3 w-3 ${
                          p.seatingPref === "front" ? "text-cc-gold fill-cc-gold" : "text-slate-400"
                        }`}
                      />
                    )}
                  </div>
                  <div
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      netScore > 0
                        ? "bg-emerald-500 text-white"
                        : netScore < 0
                        ? "bg-red-500 text-white"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {netScore > 0 ? `+${netScore}` : netScore}
                  </div>
                </div>

                <div
                  onClick={() => handlePupilCardClick(p.id)}
                  className="font-bold text-sm tracking-tight truncate text-foreground hover:underline"
                >
                  {p.firstName} {p.lastName}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px]">
                  {showSen && p.sen && (
                    <span className="rounded bg-amber-500 text-white px-1 py-0.2 font-bold">
                      SEN
                    </span>
                  )}
                  {showFsm && p.fsm && (
                    <span className="rounded bg-blue-600 text-white px-1 py-0.2 font-bold">
                      PP
                    </span>
                  )}
                  {showEal && (
                    <span className="rounded bg-emerald-600 text-white px-1 py-0.2 font-bold">
                      EAL
                    </span>
                  )}
                  {showOnReport && p.statusFlags.includes("on_report") && (
                    <span className="rounded bg-orange-600 text-white px-1 py-0.2 font-bold">
                      OR
                    </span>
                  )}
                  {showTargetGrade && (
                    <span className="ml-auto rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 px-1 py-0.2 font-semibold">
                      T: {p.targetGrade ?? 5}
                    </span>
                  )}
                </div>

                {isMultiSelected && (
                  <div className="absolute top-2 right-2 rounded-full bg-red-600 p-0.5 text-white">
                    <Check className="h-3 w-3" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* MULTI-AWARD BAR */}
      {multiMode && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-full border border-red-200 bg-white dark:bg-slate-900 px-5 py-2.5 shadow-2xl ring-4 ring-red-500/20">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
              {selectedDeskIndices.length}
            </span>
            <span className="text-xs font-bold text-foreground">Selected</span>
          </div>
          <div className="h-4 w-px bg-border" />
          <button
            type="button"
            onClick={() => {
              const all = slots
                .map((s, idx) => (s.kind === "pupil" ? idx : null))
                .filter((x): x is number => x !== null);
              setSelectedDeskIndices(all);
            }}
            className="rounded px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:bg-muted"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={() => setSelectedDeskIndices([])}
            className="rounded px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:bg-muted"
          >
            None
          </button>
          <button
            type="button"
            onClick={handleAwardMultiple}
            className="rounded-full bg-red-600 px-4 py-1.5 text-xs font-bold text-white shadow hover:bg-red-700 transition-colors"
          >
            Choose Award...
          </button>
          <button
            type="button"
            onClick={() => {
              setMultiMode(false);
              setSelectedDeskIndices([]);
            }}
            className="rounded-full p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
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
              className="rounded p-1 hover:bg-white/20 text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-4 bg-card border-b border-border flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <PupilAvatar pupil={quickPupil} size="md" />
              <div>
                <div className="text-base font-extrabold text-foreground">
                  {quickPupil.firstName} {quickPupil.lastName}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                  <span>Year {quickPupil.yearGroup}</span>
                  <span>·</span>
                  <span>Form {quickPupil.form}</span>
                  {quickPupil.sen && <span className="font-semibold text-amber-600">SEN</span>}
                  {quickPupil.fsm && <span className="font-semibold text-blue-600">PP</span>}
                </div>
              </div>
            </div>
            <div
              className={`rounded-full px-3 py-1 text-sm font-extrabold ${
                quickPupilScore >= 0 ? "bg-emerald-500 text-white" : "bg-red-500 text-white"
              }`}
            >
              {quickPupilScore >= 0 ? `+${quickPupilScore}` : quickPupilScore}
            </div>
          </div>

          <div className="flex border-b border-border bg-muted/40 text-xs font-bold overflow-x-auto">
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
                  ? "border-[#ff9800] text-[#ff9800] bg-background"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Safeguarding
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
                    <BehaviourIcon name={beh.icon} polarity="positive" className="h-5 w-5 text-emerald-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">{beh.name}</div>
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
                    <BehaviourIcon name={beh.icon} polarity="negative" className="h-5 w-5 text-rose-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">{beh.name}</div>
                      <div className="text-[11px] font-extrabold text-rose-600">{beh.points}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {sidebarTab === "wellbeing" && (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-bold block mb-1">Mood Face:</label>
                  <div className="flex items-center gap-2">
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
                  className="w-full rounded bg-[#ff9800] py-2 font-bold text-white shadow hover:bg-[#f57c00]"
                >
                  Save Wellbeing Check-in
                </button>
              </div>
            )}

            {sidebarTab === "safeguarding" && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold block mb-1">Reason for concern:</label>
                  <textarea
                    value={sgReason}
                    onChange={(e) => setSgReason(e.target.value)}
                    placeholder="Enter factual observations..."
                    className="w-full rounded border border-border p-2 bg-background h-24"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveSafeguarding}
                  className="w-full rounded bg-red-600 py-2 font-bold text-white shadow hover:bg-red-700"
                >
                  Submit Safeguarding Concern
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* UNSEATED TRAY */}
      {unseatedDrawerOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-80 bg-background border-l border-border shadow-2xl p-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <span className="font-bold text-sm">Unseated Pupils ({unseatedPupils.length})</span>
            <button type="button" onClick={() => setUnseatedDrawerOpen(false)}>
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto py-3 space-y-2">
            {unseatedPupils.map((p) => p && (
              <div key={p.id} className="p-2.5 rounded border border-border bg-card flex items-center justify-between">
                <span className="text-xs font-bold">{p.firstName} {p.lastName}</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = [...slots];
                    const firstEmpty = next.findIndex((s) => s.kind === "empty");
                    if (firstEmpty >= 0) {
                      next[firstEmpty] = {
                        slotId: `slot-${firstEmpty}`,
                        deskIndex: firstEmpty,
                        kind: "pupil",
                        pupilId: p.id,
                      };
                      setSeatingGrid(cls.id, next);
                      toast.success(`Seated ${p.firstName}`);
                    }
                  }}
                  className="rounded bg-primary text-primary-foreground text-[10px] px-2 py-1 font-bold"
                >
                  Seat
                </button>
              </div>
            ))}
          </div>
          {unseatedPupils.length > 0 && (
            <button
              type="button"
              onClick={handleAutoSeatAll}
              className="w-full rounded bg-primary text-primary-foreground py-2 font-bold text-xs"
            >
              Auto-Seat All
            </button>
          )}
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
        defaultPupilIds={modalPupilIds.length > 0 ? modalPupilIds : quickPupil ? [quickPupil.id] : []}
        classId={cls.id}
      />

      <EndClassReportDialog
        open={endClassReportOpen}
        onOpenChange={setEndClassReportOpen}
        cls={cls}
        pupils={pupils}
        events={events}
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
