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
  Shield,
  Shuffle,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Star,
  StickyNote,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
  ZoomIn,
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
import type { DeskSlot } from "@/types/classcharts";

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

  // Seating slots & layout state
  const slots: DeskSlot[] = useMemo(() => {
    if (!cls) return [];
    const saved = seatingByClass[cls.id];
    if (saved && saved.length > 0) return saved;

    const total = cls.rows * cls.cols;
    const initial: DeskSlot[] = [];
    cls.pupilIds.forEach((pid, i) => {
      if (i < total) {
        initial.push({ slotId: `slot-${i}`, deskIndex: i, kind: "pupil", pupilId: pid });
      }
    });
    for (let i = cls.pupilIds.length; i < total; i++) {
      initial.push({ slotId: `slot-${i}`, deskIndex: i, kind: "empty" });
    }
    return initial;
  }, [cls, seatingByClass]);

  // Display toggles
  const [showPhotos, setShowPhotos] = useState(true);
  const [showTargetGrade, setShowTargetGrade] = useState(false);
  const [showSen, setShowSen] = useState(true);
  const [showFsm, setShowFsm] = useState(true);
  const [showEal, setShowEal] = useState(false);
  const [showGifted, setShowGifted] = useState(false);
  const [showOnReport, setShowOnReport] = useState(true);
  const [showInfluences, setShowInfluences] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<"normal" | "large" | "compact">("normal");

  // Interaction modes
  const [multiMode, setMultiMode] = useState(false);
  const [selectedDeskIndices, setSelectedDeskIndices] = useState<number[]>([]);
  const [swapFirstIdx, setSwapFirstIdx] = useState<number | null>(null);
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);
  const [randomHighlightId, setRandomHighlightId] = useState<string | null>(null);

  // Dialogs & Drawers
  const [awardModalOpen, setAwardModalOpen] = useState(false);
  const [modalPupilIds, setModalPupilIds] = useState<string[]>([]);
  const [quickPupilId, setQuickPupilId] = useState<string | null>(null);

  // ClassCharts Pupil Panel State
  const [sidebarTab, setSidebarTab] = useState<
    "positive" | "negative" | "wellbeing" | "report" | "sen" | "safeguarding" | "notes" | "qa"
  >("positive");
  const [sidebarSelectedBehaviourId, setSidebarSelectedBehaviourId] = useState<string | null>(null);
  const [sidebarComment, setSidebarComment] = useState("");
  const [sidebarOutcome, setSidebarOutcome] = useState("Discussed with Pupil");
  const [sidebarReferOpen, setSidebarReferOpen] = useState(false);
  const [sidebarReferColleague, setSidebarReferColleague] = useState("Pastoral Lead");
  const [sidebarReferPriority, setSidebarReferPriority] = useState("Standard");
  const [sidebarDateOpen, setSidebarDateOpen] = useState(false);
  const [sidebarCustomDate, setSidebarCustomDate] = useState(() => new Date().toISOString().slice(0, 16));

  // Wellbeing state
  const [wellbeingMood, setWellbeingMood] = useState<number | null>(0);
  const [wellbeingTrackers, setWellbeingTrackers] = useState<Record<string, { teacher: boolean; parent: boolean; pupil: boolean; alerts: boolean }>>({
    "Exam pressure": { teacher: false, parent: false, pupil: false, alerts: false },
    "Anxiety": { teacher: false, parent: false, pupil: false, alerts: false },
    "Anger": { teacher: false, parent: false, pupil: false, alerts: false },
    "Abuse": { teacher: false, parent: false, pupil: false, alerts: false },
    "Tiredness": { teacher: false, parent: false, pupil: false, alerts: false },
    "Physical fitness": { teacher: false, parent: false, pupil: false, alerts: false },
    "Physical appearance": { teacher: false, parent: false, pupil: false, alerts: false },
  });
  const [wellbeingNote, setWellbeingNote] = useState("");

  // Safeguarding state
  const [sgReporter, setSgReporter] = useState("Mr Paul Brown");
  const [sgDate, setSgDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [sgConcerns, setSgConcerns] = useState<string[]>(["Antisocial behaviour"]);
  const [sgReason, setSgReason] = useState("");
  const [sgAllegation, setSgAllegation] = useState(false);

  // Notes state
  const [newNoteText, setNewNoteText] = useState("");

  // Q&A state
  const [qaQuestion, setQaQuestion] = useState("");
  const [qaRating, setQaRating] = useState<"correct" | "partial" | "incorrect" | "no_attempt">("correct");

  // On-Report Sign-off state
  const [reportPeriod, setReportPeriod] = useState("Period 1");
  const [reportScore, setReportScore] = useState<"met" | "partial" | "not_met">("met");
  const [reportComment, setReportComment] = useState("");

  // Other modals
  const [unseatedDrawerOpen, setUnseatedDrawerOpen] = useState(false);
  const [rearrangeOpen, setRearrangeOpen] = useState(false);
  const [pupilDataOpen, setPupilDataOpen] = useState(false);
  const [endClassReportOpen, setEndClassReportOpen] = useState(false);
  const [detentionDialogOpen, setDetentionDialogOpen] = useState(false);
  const [fullReportModalPupil, setFullReportModalPupil] = useState<typeof pupils[0] | null>(null);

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

  // Seated vs Unseated pupils
  const seatedPupilIds = new Set(
    slots.filter((s): s is DeskSlot & { kind: "pupil" } => s.kind === "pupil").map((s) => s.pupilId)
  );
  const unseatedPupils = cls.pupilIds
    .filter((id) => !seatedPupilIds.has(id))
    .map((id) => pupilById.get(id))
    .filter(Boolean);

  // Net score map for this class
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

  // Quick Pupil object
  const quickPupil = quickPupilId ? pupilById.get(quickPupilId) : null;
  const quickPupilScore = quickPupil ? classScoreMap.get(quickPupil.id) ?? 0 : 0;
  const quickPupilEvents = quickPupil
    ? events.filter((e) => e.pupilId === quickPupil.id && e.classId === cls.id)
    : [];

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
    const temp = next[fromIdx]!;
    next[fromIdx] = { ...next[toIdx]!, deskIndex: fromIdx };
    next[toIdx] = { ...temp, deskIndex: toIdx };
    setSeatingGrid(cls.id, next);
    setSwapFirstIdx(null);
    setDragFromIdx(null);
    toast.success("Desks swapped");
  };

  const handleSeatUnseatedPupil = (pupilId: string, toIdx?: number) => {
    let targetIdx = toIdx;
    if (targetIdx === undefined) {
      targetIdx = slots.findIndex((s) => s.kind === "empty");
    }
    if (targetIdx === -1 || targetIdx === undefined) {
      toast.error("No empty desks available in the room");
      return;
    }
    const next = [...slots];
    next[targetIdx] = {
      slotId: next[targetIdx]?.slotId || `slot-${targetIdx}`,
      deskIndex: targetIdx,
      kind: "pupil",
      pupilId,
    };
    setSeatingGrid(cls.id, next);
    const p = pupilById.get(pupilId);
    toast.success(`${p ? p.firstName : "Pupil"} seated at desk ${targetIdx + 1}`);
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
      setRandomHighlightId(chosen.pupilId);
      setQuickPupilId(chosen.pupilId);
      setSidebarTab("positive");
      const p = pupilById.get(chosen.pupilId);
      toast.success(`Random pupil: ${p ? `${p.firstName} ${p.lastName}` : chosen.pupilId}`);
    }
  };

  const handleUnseatAll = () => {
    const next: DeskSlot[] = slots.map((s, idx) => ({
      slotId: s.slotId || `slot-${idx}`,
      deskIndex: idx,
      kind: "empty",
      shape: s.shape || "single",
    }));
    setSeatingGrid(cls.id, next);
    toast.info("All pupils unseated into the unseated tray");
    setUnseatedDrawerOpen(true);
  };

  const handleRearrange = (weights: Parameters<typeof rearrangeSeatingByData>[3]) => {
    const next = rearrangeSeatingByData(cls, slots, pupils, weights);
    setSeatingGrid(cls.id, next);
    toast.success("Seating rearranged using selected weights");
  };

  const handleOptimiseBehaviour = () => {
    const next = optimiseSeatingForBehaviour(cls, slots, pupils, events);
    setSeatingGrid(cls.id, next);
    toast.success("Seating plan rearranged to reduce peer friction");
  };

  const handleApplyPreset = (preset: "rows" | "pairs" | "groups" | "horseshoe") => {
    const next = applyRoomPreset(cls, preset);
    setSeatingGrid(cls.id, next);
    toast.success(`Applied ${preset} room layout`);
  };

  const handleFlipHorizontal = () => {
    const next: DeskSlot[] = [];
    for (let r = 0; r < cls.rows; r++) {
      const rowSlots = slots.slice(r * cls.cols, (r + 1) * cls.cols).reverse();
      rowSlots.forEach((s, c) => {
        next.push({ ...s, deskIndex: r * cls.cols + c });
      });
    }
    setSeatingGrid(cls.id, next);
    toast.success("Seating plan flipped horizontally");
  };

  const handleFlipVertical = () => {
    const next: DeskSlot[] = [];
    for (let r = cls.rows - 1; r >= 0; r--) {
      const rowSlots = slots.slice(r * cls.cols, (r + 1) * cls.cols);
      rowSlots.forEach((s, c) => {
        next.push({ ...s, deskIndex: (cls.rows - 1 - r) * cls.cols + c });
      });
    }
    setSeatingGrid(cls.id, next);
    toast.success("Seating plan flipped vertically");
  };

  const toggleDeskSelect = (deskIdx: number) => {
    setSelectedDeskIndices((prev) =>
      prev.includes(deskIdx) ? prev.filter((i) => i !== deskIdx) : [...prev, deskIdx]
    );
  };

  const handleAwardMultiple = () => {
    const targetPupilIds = selectedDeskIndices
      .map((idx) => slots[idx])
      .filter((s): s is DeskSlot & { kind: "pupil" } => s?.kind === "pupil")
      .map((s) => s.pupilId);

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

    const noteBody = `[Wellbeing Check-in] Mood: ${wellbeingMood ?? 0}. Trackers: ${
      trackedItems.length > 0 ? trackedItems.join("; ") : "None"
    }. Note: ${wellbeingNote || "No additional comments"}`;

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

    const noteBody = `[SAFEGUARDING CONCERN] Reported by: ${sgReporter}. Date: ${sgDate}. Concerns: ${sgConcerns.join(
      ", "
    )}. Staff Allegation: ${sgAllegation ? "YES" : "No"}. Reason: ${sgReason}`;

    addNote({
      pupilId: quickPupil.id,
      author: sgReporter,
      content: noteBody,
      category: "Safeguarding",
    });

    toast.success("Safeguarding concern securely recorded and alerted to DSL");
    setSgReason("");
  };

  const handleSaveNote = () => {
    if (!quickPupil || !newNoteText.trim()) return;
    addNote({
      pupilId: quickPupil.id,
      author: "Class Teacher",
      content: newNoteText.trim(),
      category: "Pastoral",
    });
    setNewNoteText("");
    toast.success("Pastoral note saved");
  };

  const handleSaveQa = () => {
    if (!quickPupil) return;
    const noteBody = `[Q&A Log] Question: "${qaQuestion || "Lesson participation"}" — Rating: ${qaRating}`;
    addNote({
      pupilId: quickPupil.id,
      author: "Subject Teacher",
      content: noteBody,
      category: "Academic",
    });
    setQaQuestion("");
    toast.success("Q&A answer logged");
  };

  const handleSaveReportSignOff = () => {
    if (!quickPupil) return;
    const ratingLabel = reportScore === "met" ? "✓ Targets Met" : reportScore === "partial" ? "~ Partially Met" : "✕ Targets Not Met";
    const noteBody = `[On-Report Sign-off] ${reportPeriod} (${cls.code}): ${ratingLabel}. Teacher Feedback: ${reportComment || "Completed during lesson."}`;

    addNote({
      pupilId: quickPupil.id,
      author: "Subject Teacher",
      content: noteBody,
      category: "Pastoral",
    });

    toast.success(`On-Report signed off for ${reportPeriod}`);
    setReportComment("");
  };

  const positiveBehaviours = behaviours.filter((b) => b.type === "positive");
  const negativeBehaviours = behaviours.filter((b) => b.type === "negative");

  return (
    <div className="flex flex-col min-h-screen bg-muted/20">
      {/* Top Class Lesson Toolbar */}
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur-sm px-4 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Class Code & Home Link */}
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

          {/* Quick Classroom Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Award Multiple Toggle */}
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

            {/* Random Pupil Selector */}
            <button
              type="button"
              onClick={handlePickRandom}
              className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
              title="Pick a random pupil"
            >
              <Shuffle className="h-3.5 w-3.5 text-amber-500" />
              Random
            </button>

            {/* Unseated Pupils Drawer Toggle */}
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

            {/* Issue Detention Modal */}
            <button
              type="button"
              onClick={() => setDetentionDialogOpen(true)}
              className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              <Gavel className="h-3.5 w-3.5 text-destructive" />
              Detentions
            </button>

            {/* Room Layout Presets */}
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
                <div className="my-1 border-t border-border" />
                <DropdownMenuItem onClick={handleFlipHorizontal}>
                  Flip Left / Right
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleFlipVertical}>
                  Flip Front / Back
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleOptimiseBehaviour}>
                  Rearrange for Behaviour
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* End Class dual-axis summary */}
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

        {/* Second Row: Badge overlays, Zoom & Room summary */}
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
                className="inline-flex items-center gap-1 rounded border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-2.5 py-1 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40 text-xs font-medium"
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

      {/* Main Seating Plan Desk Grid */}
      <main className="flex-1 p-4 max-w-7xl mx-auto w-full">
        <div
          className="grid gap-3 transition-all"
          style={{
            gridTemplateColumns: `repeat(${cls.cols}, minmax(0, 1fr))`,
          }}
        >
          {slots.map((slot, idx) => {
            if (slot.kind === "empty") {
              const isDropTarget = dragFromIdx !== null && dragFromIdx !== idx;
              return (
                <div
                  key={slot.slotId || `empty-${idx}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                  }}
                  onDrop={() => {
                    if (dragFromIdx !== null) {
                      handleDeskSwap(dragFromIdx, idx);
                    }
                  }}
                  onClick={() => {
                    if (swapFirstIdx !== null) {
                      handleDeskSwap(swapFirstIdx, idx);
                    }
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

            const p = pupilById.get(slot.pupilId);
            if (!p) return null;

            const netScore = classScoreMap.get(p.id) ?? 0;
            const isMultiSelected = selectedDeskIndices.includes(idx);
            const isRandomHighlighted = randomHighlightId === p.id;
            const isSwapFirst = swapFirstIdx === idx;

            // Influences border styling
            let influenceBorder = "";
            if (showInfluences) {
              const neighbours: string[] = [];
              const leftIdx = idx - 1;
              const rightIdx = idx + 1;
              if (leftIdx >= 0 && Math.floor(leftIdx / cls.cols) === Math.floor(idx / cls.cols)) {
                const s = slots[leftIdx];
                if (s?.kind === "pupil") neighbours.push(s.pupilId);
              }
              if (rightIdx < slots.length && Math.floor(rightIdx / cls.cols) === Math.floor(idx / cls.cols)) {
                const s = slots[rightIdx];
                if (s?.kind === "pupil") neighbours.push(s.pupilId);
              }
              const hasNegativeFriction = neighbours.some(
                (nbId) => getPairInfluence(p.id, nbId) === "negative"
              );
              if (hasNegativeFriction) {
                influenceBorder = "border-2 border-red-500 shadow-red-100";
              }
            }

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
                } ${influenceBorder}`}
              >
                {/* Top desk bar: Avatar + Net Score Badge + Seating Pin */}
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

                  {/* Class Net Score Pill */}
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

                {/* Pupil Name */}
                <div
                  onClick={() => handlePupilCardClick(p.id)}
                  className="font-bold text-sm tracking-tight truncate text-foreground hover:underline"
                >
                  {p.firstName} {p.lastName}
                </div>

                {/* Demographic & Indicator Badges */}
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

                {/* Multi-Select Checkmark Overlay */}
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

      {/* FLOATING ACTION BAR: Award Multiple Pupils Mode */}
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
              const allIndices = slots
                .map((s, idx) => (s.kind === "pupil" ? idx : null))
                .filter((x): x is number => x !== null);
              setSelectedDeskIndices(allIndices);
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

      {/* QUICK PUPIL SIDEBAR (Exact ClassCharts Slide-out Drawer) */}
      {quickPupil && (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[500px] md:w-[560px] bg-background border-l border-border shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
          {/* Header Cyan Bar */}
          <div className="bg-[#17a2b8] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-wide">PUPIL BEHAVIOUR & PASTORAL</span>
            </div>
            <button
              type="button"
              onClick={() => setQuickPupilId(null)}
              className="rounded p-1 hover:bg-white/20 text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Pupil Identity Banner */}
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

            {/* Net Score Badge */}
            <div
              className={`rounded-full px-3 py-1 text-sm font-black ${
                quickPupilScore > 0
                  ? "bg-emerald-500 text-white"
                  : quickPupilScore < 0
                  ? "bg-red-500 text-white"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {quickPupilScore > 0 ? `+${quickPupilScore}` : quickPupilScore} pts
            </div>
          </div>

          {/* Tabs Bar: Positive | Negative | Other (Wellbeing) | On Report */}
          <div className="border-b border-border bg-muted/40 px-4 py-2 flex flex-wrap items-center justify-between gap-1 text-xs">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("positive");
                  setSidebarSelectedBehaviourId(null);
                }}
                className={`rounded px-3 py-1 font-bold transition-all ${
                  sidebarTab === "positive"
                    ? "bg-[#28a745] text-white shadow-xs"
                    : "bg-background text-emerald-700 hover:bg-emerald-50"
                }`}
              >
                Positive
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("negative");
                  setSidebarSelectedBehaviourId(null);
                }}
                className={`rounded px-3 py-1 font-bold transition-all ${
                  sidebarTab === "negative"
                    ? "bg-[#e83e8c] text-white shadow-xs"
                    : "bg-background text-pink-700 hover:bg-pink-50"
                }`}
              >
                Negative
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("wellbeing");
                  setSidebarSelectedBehaviourId(null);
                }}
                className={`rounded px-3 py-1 font-bold transition-all ${
                  sidebarTab === "wellbeing"
                    ? "bg-[#17a2b8] text-white shadow-xs"
                    : "bg-background text-cyan-700 hover:bg-cyan-50"
                }`}
              >
                Other (Wellbeing)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("report");
                  setSidebarSelectedBehaviourId(null);
                }}
                className={`rounded px-3 py-1 font-bold transition-all ${
                  sidebarTab === "report"
                    ? "bg-amber-500 text-white shadow-xs"
                    : "bg-background text-amber-700 hover:bg-amber-50"
                }`}
              >
                On Report
              </button>
            </div>

            <div className="flex items-center gap-1 font-semibold text-muted-foreground">
              <button
                type="button"
                onClick={() => setSidebarTab("safeguarding")}
                className={`hover:text-amber-600 px-1.5 py-0.5 rounded ${
                  sidebarTab === "safeguarding" ? "bg-amber-100 text-amber-800" : ""
                }`}
              >
                Safeguarding
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab("notes")}
                className={`hover:text-primary px-1.5 py-0.5 rounded ${
                  sidebarTab === "notes" ? "bg-primary/10 text-primary" : ""
                }`}
              >
                Notes
              </button>
            </div>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* POSITIVE BEHAVIOURS */}
            {sidebarTab === "positive" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {positiveBehaviours.map((beh) => (
                    <button
                      key={beh.id}
                      type="button"
                      onClick={() => handleQuickAward(beh.id)}
                      className="flex flex-col items-center justify-center p-3 rounded-lg border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100 text-emerald-950 transition-all text-center"
                    >
                      <BehaviourIcon icon={beh.icon} className="h-6 w-6 text-emerald-600 mb-1" />
                      <span className="font-bold text-xs leading-tight">{beh.name}</span>
                      <span className="text-[10px] font-black text-emerald-600 mt-0.5">
                        +{beh.points}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* NEGATIVE BEHAVIOURS */}
            {sidebarTab === "negative" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {negativeBehaviours.map((beh) => (
                    <button
                      key={beh.id}
                      type="button"
                      onClick={() => handleQuickAward(beh.id)}
                      className="flex flex-col items-center justify-center p-3 rounded-lg border border-red-200 bg-red-50/50 hover:bg-red-100 text-red-950 transition-all text-center"
                    >
                      <BehaviourIcon icon={beh.icon} className="h-6 w-6 text-red-600 mb-1" />
                      <span className="font-bold text-xs leading-tight">{beh.name}</span>
                      <span className="text-[10px] font-black text-red-600 mt-0.5">
                        {beh.points}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* WELLBEING TRACKER */}
            {sidebarTab === "wellbeing" && (
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    How is this pupil feeling?
                  </h4>
                  <div className="grid grid-cols-5 gap-1.5 text-center">
                    {[
                      { val: -2, label: "Dismayed", color: "bg-red-500" },
                      { val: -1, label: "Overwhelmed", color: "bg-amber-500" },
                      { val: 0, label: "Balanced", color: "bg-blue-500" },
                      { val: 1, label: "Good", color: "bg-emerald-500" },
                      { val: 2, label: "Amazing", color: "bg-teal-500" },
                    ].map((m) => (
                      <button
                        key={m.val}
                        type="button"
                        onClick={() => setWellbeingMood(m.val)}
                        className={`p-2 rounded-lg border text-center transition-all ${
                          wellbeingMood === m.val
                            ? "border-primary bg-primary/10 ring-2 ring-primary"
                            : "border-border hover:bg-muted"
                        }`}
                      >
                        <div className={`w-3 h-3 rounded-full mx-auto mb-1 ${m.color}`} />
                        <span className="text-[11px] font-bold block">{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    Wellbeing Trackers
                  </h4>
                  <div className="border border-border rounded-lg divide-y divide-border text-xs">
                    {Object.entries(wellbeingTrackers).map(([category, flags]) => (
                      <div key={category} className="p-2.5 flex items-center justify-between">
                        <span className="font-semibold">{category}</span>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={flags.teacher}
                              onChange={(e) =>
                                setWellbeingTrackers((prev) => ({
                                  ...prev,
                                  [category]: { ...flags, teacher: e.target.checked },
                                }))
                              }
                            />
                            <span className="text-[10px] text-muted-foreground">Teacher</span>
                          </label>
                          <label className="flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={flags.alerts}
                              onChange={(e) =>
                                setWellbeingTrackers((prev) => ({
                                  ...prev,
                                  [category]: { ...flags, alerts: e.target.checked },
                                }))
                              }
                            />
                            <span className="text-[10px] text-muted-foreground">Alert</span>
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <textarea
                    rows={2}
                    value={wellbeingNote}
                    onChange={(e) => setWellbeingNote(e.target.value)}
                    placeholder="Pastoral notes or comments regarding wellbeing..."
                    className="w-full rounded border border-border bg-background p-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleSaveWellbeing}
                    className="mt-2 w-full rounded bg-cyan-600 py-1.5 text-xs font-bold text-white hover:bg-cyan-700"
                  >
                    Save Wellbeing Record
                  </button>
                </div>
              </div>
            )}

            {/* ON REPORT TAB */}
            {sidebarTab === "report" && (
              <div className="space-y-4">
                <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200 uppercase">
                      Active On-Report Card
                    </span>
                    <button
                      type="button"
                      onClick={() => setFullReportModalPupil(quickPupil)}
                      className="text-[10px] font-bold text-primary underline"
                    >
                      Open 5-Day Card
                    </button>
                  </div>
                  <ul className="text-xs text-amber-900 dark:text-amber-200 list-disc list-inside space-y-1">
                    <li>Arrive on time with equipment</li>
                    <li>Follow staff instructions first time</li>
                    <li>No disruption to other learners</li>
                  </ul>
                </div>

                <div className="border border-border rounded-lg p-3 space-y-3">
                  <h4 className="text-xs font-bold text-foreground">Sign Off Current Lesson</h4>
                  <div className="flex items-center gap-2">
                    <select
                      value={reportPeriod}
                      onChange={(e) => setReportPeriod(e.target.value)}
                      className="rounded border border-border bg-background px-2 py-1 text-xs"
                    >
                      <option>Period 1</option>
                      <option>Period 2</option>
                      <option>Period 3</option>
                      <option>Period 4</option>
                      <option>Period 5</option>
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setReportScore("met")}
                        className={`rounded px-2 py-1 text-xs font-bold ${
                          reportScore === "met" ? "bg-emerald-600 text-white" : "border border-border bg-background"
                        }`}
                      >
                        ✓ Met
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportScore("partial")}
                        className={`rounded px-2 py-1 text-xs font-bold ${
                          reportScore === "partial" ? "bg-amber-500 text-white" : "border border-border bg-background"
                        }`}
                      >
                        ~ Part
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportScore("not_met")}
                        className={`rounded px-2 py-1 text-xs font-bold ${
                          reportScore === "not_met" ? "bg-red-600 text-white" : "border border-border bg-background"
                        }`}
                      >
                        ✕ Not
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={reportComment}
                    onChange={(e) => setReportComment(e.target.value)}
                    placeholder="Lesson feedback comment..."
                    className="w-full rounded border border-border bg-background p-2 text-xs"
                  />

                  <button
                    type="button"
                    onClick={handleSaveReportSignOff}
                    className="w-full rounded bg-amber-600 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                  >
                    Submit Sign-Off
                  </button>
                </div>
              </div>
            )}

            {/* SAFEGUARDING TAB */}
            {sidebarTab === "safeguarding" && (
              <div className="space-y-3">
                <div className="rounded border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
                  ⚠️ Safeguarding concerns are dispatched immediately to the Designated Safeguarding Lead (DSL).
                </div>

                <div>
                  <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                    Reason for concern
                  </label>
                  <textarea
                    rows={3}
                    value={sgReason}
                    onChange={(e) => setSgReason(e.target.value)}
                    placeholder="Factual details of the concern..."
                    className="w-full rounded border border-border bg-background p-2 text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveSafeguarding}
                  className="w-full rounded bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700"
                >
                  Submit Safeguarding Concern
                </button>
              </div>
            )}

            {/* PASTORAL NOTES TAB */}
            {sidebarTab === "notes" && (
              <div className="space-y-3">
                <textarea
                  rows={3}
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder="Record an observation, parent conversation, or strategy..."
                  className="w-full rounded border border-border bg-background p-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="w-full rounded bg-primary py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90"
                >
                  Save Note
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* UNSEATED PUPILS DRAWER */}
      {unseatedDrawerOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-80 bg-background border-l border-border shadow-2xl p-4 flex flex-col animate-in slide-in-from-right duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <Users className="h-4 w-4" />
              Unseated Pupils ({unseatedPupils.length})
            </h3>
            <button
              type="button"
              onClick={() => setUnseatedDrawerOpen(false)}
              className="rounded p-1 hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="py-2">
            <button
              type="button"
              onClick={handleAutoSeatAll}
              className="w-full rounded bg-primary py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Auto-Seat All Pupils
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border/60">
            {unseatedPupils.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                All pupils have been seated!
              </p>
            ) : (
              unseatedPupils.map((p) => {
                if (!p) return null;
                return (
                  <div key={p.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <PupilAvatar pupil={p} size="sm" />
                      <div>
                        <div className="font-bold">{p.firstName} {p.lastName}</div>
                        <div className="text-[10px] text-muted-foreground">{p.form}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSeatUnseatedPupil(p.id)}
                      className="rounded border border-border px-2 py-1 text-[11px] font-medium hover:bg-muted"
                    >
                      Place
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* AWARD MULTIPLE DIALOG */}
      <BehaviourAwardModal
        open={awardModalOpen}
        onOpenChange={setAwardModalOpen}
        pupilIds={modalPupilIds}
        classId={cls.id}
      />

      {/* DETENTION MODAL */}
      <DetentionDialog
        open={detentionDialogOpen}
        onOpenChange={setDetentionDialogOpen}
        classId={cls.id}
      />

      {/* END CLASS REPORT SUMMARY DIALOG */}
      <EndClassReportDialog
        open={endClassReportOpen}
        onOpenChange={setEndClassReportOpen}
        classId={cls.id}
        classNameText={cls.code}
      />

      {/* FULL ON-REPORT 5-DAY CARD MODAL */}
      {fullReportModalPupil && (
        <OnReportCardDialog
          open={Boolean(fullReportModalPupil)}
          onOpenChange={(open: boolean) => !open && setFullReportModalPupil(null)}
          pupil={fullReportModalPupil}
        />
      )}

      {/* REARRANGE PUPILS DIALOG */}
      <RearrangePupilsDialog
        open={rearrangeOpen}
        onOpenChange={setRearrangeOpen}
        onOptimise={handleRearrange}
      />

      {/* PUPIL DATA FIELDS TOGGLE DIALOG */}
      <PupilDataDialog open={pupilDataOpen} onOpenChange={setPupilDataOpen} />
    </div>
  );
}
