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
  Footprints,
  Frown,
  Gavel,
  Grid,
  Image as ImageIcon,
  LayoutGrid,
  Meh,
  Pin,
  Printer,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Star,
  Trash2,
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
import type { DeskSlot, BehaviourType, Pupil } from "@/types/classcharts";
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
    deleteEvent,
    staff,
  } = useClassCharts();

  const cls = classes.find((c) => c.id === classId) ?? classes[0];
  const pupilById = useMemo(() => new Map(pupils.map((p) => [p.id, p])), [pupils]);

  const slots = useMemo(() => {
    if (!cls) return [];
    return getSeatingGrid(cls.id);
  }, [cls, getSeatingGrid]);

  // Badge toggles
  const [showPhotos, setShowPhotos] = useState(true);
  const [showScores, setShowScores] = useState(true);
  const [showSEN, setShowSEN] = useState(true);
  const [showFSM, setShowFSM] = useState(true);
  const [showEAL, setShowEAL] = useState(true);
  const [showOnReport, setShowOnReport] = useState(true);
  const [showTarget, setShowTarget] = useState(false);

  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedDeskIndices, setSelectedDeskIndices] = useState<Set<number>>(new Set());

  // Room / desk designer mode
  const [editLayoutMode, setEditLayoutMode] = useState(false);
  const [layoutTool, setLayoutTool] = useState<"single" | "double" | "pod4" | "aisle" | "clear">("single");

  // Multi-award details modal (Tes Class Charts incident modal)
  const [multiAwardPickerOpen, setMultiAwardPickerOpen] = useState(false);
  const [incidentDetailsOpen, setIncidentDetailsOpen] = useState(false);
  const [pendingIncidentBehaviour, setPendingIncidentBehaviour] = useState<BehaviourType | null>(null);
  const [singlePupilForIncident, setSinglePupilForIncident] = useState<Pupil | null>(null);
  const [incidentNote, setIncidentNote] = useState("");
  const [incidentOutcome, setIncidentOutcome] = useState("Merit Points");
  const [incidentDateTime, setIncidentDateTime] = useState(() => {
    const now = new Date();
    return `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  });

  // Pupil sidebar
  const [quickPupilId, setQuickPupilId] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<"positive" | "negative" | "wellbeing" | "report" | "safeguarding">("positive");
  const [wellbeingMood, setWellbeingMood] = useState<number | null>(null);
  const [safeguardingStaff, setSafeguardingStaff] = useState("");
  const [safeguardingReason, setSafeguardingReason] = useState("");
  const [safeguardingConcern, setSafeguardingConcern] = useState<string[]>([]);
  const [reportPeriod, setReportPeriod] = useState("Period 1");
  const [reportStatus, setReportStatus] = useState<"met" | "partially_met" | "not_met">("met");
  const [reportComment, setReportComment] = useState("");

  // Dialogs
  const [unseatedDrawerOpen, setUnseatedDrawerOpen] = useState(false);
  const [rearrangeOpen, setRearrangeOpen] = useState(false);
  const [pupilDataOpen, setPupilDataOpen] = useState(false);
  const [endClassReportOpen, setEndClassReportOpen] = useState(false);
  const [detentionDialogOpen, setDetentionDialogOpen] = useState(false);
  const [fullReportModalPupil, setFullReportModalPupil] = useState<Pupil | null>(null);

  const [swapFirstIndex, setSwapFirstIndex] = useState<number | null>(null);
  const [randomHighlightedPupilId, setRandomHighlightedPupilId] = useState<string | null>(null);

  const [awardModalOpen, setAwardModalOpen] = useState(false);
  const [modalPupilIds, setModalPupilIds] = useState<string[]>([]);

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
    .filter((p): p is Pupil => Boolean(p));

  const quickPupil = quickPupilId ? pupilById.get(quickPupilId) ?? null : null;

  const positiveBehaviours = behaviours.filter((b) => b.polarity === "positive");
  const negativeBehaviours = behaviours.filter((b) => b.polarity === "negative");

  // Chronological event activity feed for the selected pupil in this class
  const pupilClassEvents = useMemo(() => {
    if (!quickPupil) return [];
    return events
      .filter((e) => e.pupilId === quickPupil.id && (!cls || e.classId === cls.id))
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [events, quickPupil, cls]);

  // Selected pupils in multi-award mode
  const pendingIncidentPupils = useMemo(() => {
    return Array.from(selectedDeskIndices)
      .map((idx) => {
        const s = slots[idx];
        return s && s.kind === "pupil" ? pupilById.get(s.pupilId) : null;
      })
      .filter((p): p is Pupil => Boolean(p));
  }, [selectedDeskIndices, slots, pupilById]);

  // Active pupils targeted for the incident modal (either single from sidebar or multiple)
  const activeIncidentPupils = useMemo(() => {
    if (singlePupilForIncident) return [singlePupilForIncident];
    return pendingIncidentPupils;
  }, [singlePupilForIncident, pendingIncidentPupils]);

  // Handlers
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

  // Custom table and desk designer actions
  const handleSlotDesignClick = (index: number) => {
    const updated = [...slots];
    const totalCols = cls.cols;

    if (layoutTool === "single") {
      updated[index] = { kind: "empty" };
      toast.info("Single desk placed");
    } else if (layoutTool === "double") {
      updated[index] = { kind: "empty" };
      if ((index + 1) % totalCols !== 0 && index + 1 < updated.length) {
        updated[index + 1] = { kind: "empty" };
      }
      toast.info("Double desk placed");
    } else if (layoutTool === "pod4") {
      const row = Math.floor(index / totalCols);
      const col = index % totalCols;
      const targets = [
        row * totalCols + col,
        row * totalCols + (col + 1),
        (row + 1) * totalCols + col,
        (row + 1) * totalCols + (col + 1),
      ];
      targets.forEach((t) => {
        if (t >= 0 && t < updated.length) {
          updated[t] = { kind: "empty" };
        }
      });
      toast.info("4-desk pod placed");
    } else if (layoutTool === "aisle") {
      updated[index] = { kind: "aisle" };
      toast.info("Aisle / walkway set");
    } else if (layoutTool === "clear") {
      updated[index] = { kind: "aisle" };
      toast.info("Slot cleared");
    }

    setSeatingGrid(cls.id, updated);
  };

  const handleDeskClick = (index: number) => {
    if (editLayoutMode) {
      handleSlotDesignClick(index);
      return;
    }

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

  // Multi-award picker selection
  const handleSelectBehaviourForIncident = (beh: BehaviourType) => {
    setSinglePupilForIncident(null);
    setPendingIncidentBehaviour(beh);
    setMultiAwardPickerOpen(false);
    setIncidentDetailsOpen(true);
  };

  // Sidebar behaviour tile click -> opens modal in middle of screen like the image
  const handleQuickAward = (behaviourId: string) => {
    if (!quickPupil) return;
    const beh = behaviours.find((b) => b.id === behaviourId);
    if (!beh) return;
    setSinglePupilForIncident(quickPupil);
    setPendingIncidentBehaviour(beh);
    setIncidentDetailsOpen(true);
  };

  const handleSaveAndCloseIncident = async () => {
    if (!pendingIncidentBehaviour || activeIncidentPupils.length === 0) return;
    const pupilIds = activeIncidentPupils.map((p) => p.id);

    await awardBehaviour({
      pupilIds,
      behaviourId: pendingIncidentBehaviour.id,
      classId: cls.id,
      ...(incidentNote.trim() ? { comment: incidentNote.trim() } : {}),
    });

    if (incidentNote.trim()) {
      for (const pid of pupilIds) {
        await addNote(
          pid,
          `[Incident Outcome: ${incidentOutcome}] ${incidentNote.trim()}`,
          "Pastoral"
        );
      }
    }

    toast.success(
      `Awarded ${pendingIncidentBehaviour.label} to ${pupilIds.length} pupil${pupilIds.length === 1 ? "" : "s"}`
    );
    setIncidentDetailsOpen(false);
    setPendingIncidentBehaviour(null);
    setSinglePupilForIncident(null);
    setIncidentNote("");
    if (!singlePupilForIncident) {
      setSelectedDeskIndices(new Set());
      setMultiSelectMode(false);
    }
  };

  const handleSaveAndContinueIncident = async () => {
    if (!pendingIncidentBehaviour || activeIncidentPupils.length === 0) return;
    const pupilIds = activeIncidentPupils.map((p) => p.id);

    await awardBehaviour({
      pupilIds,
      behaviourId: pendingIncidentBehaviour.id,
      classId: cls.id,
      ...(incidentNote.trim() ? { comment: incidentNote.trim() } : {}),
    });

    if (incidentNote.trim()) {
      for (const pid of pupilIds) {
        await addNote(
          pid,
          `[Incident Outcome: ${incidentOutcome}] ${incidentNote.trim()}`,
          "Pastoral"
        );
      }
    }

    toast.success(`Saved incident for ${pupilIds.length} pupil${pupilIds.length === 1 ? "" : "s"}`);
    setIncidentDetailsOpen(false);
    setPendingIncidentBehaviour(null);
    setIncidentNote("");

    // Re-open award selection so user can immediately award another behaviour
    if (!singlePupilForIncident && multiSelectMode) {
      setMultiAwardPickerOpen(true);
    }
  };

  const handleReferIncident = async () => {
    if (!pendingIncidentBehaviour || activeIncidentPupils.length === 0) return;
    const pupilIds = activeIncidentPupils.map((p) => p.id);

    await awardBehaviour({
      pupilIds,
      behaviourId: pendingIncidentBehaviour.id,
      classId: cls.id,
      ...(incidentNote.trim() ? { comment: incidentNote.trim() } : {}),
    });

    for (const pid of pupilIds) {
      await addNote(
        pid,
        `[INCIDENT REFERRED - ${incidentOutcome}] Staff notified. Note: ${incidentNote.trim() || "Behaviour incident referral"}`,
        "Pastoral"
      );
    }

    toast.error(`Incident referred to pastoral leads for ${pupilIds.length} pupil${pupilIds.length === 1 ? "" : "s"}`);
    setIncidentDetailsOpen(false);
    setPendingIncidentBehaviour(null);
    setSinglePupilForIncident(null);
    setIncidentNote("");
    if (!singlePupilForIncident) {
      setSelectedDeskIndices(new Set());
      setMultiSelectMode(false);
    }
  };

  const handleSaveWellbeing = () => {
    if (!quickPupil) return;
    addNote(
      quickPupil.id,
      `[Wellbeing Check-in] Mood: ${wellbeingMood ?? 0}. Routine pastoral tracker update.`,
      "Pastoral"
    );
    toast.success(`Saved wellbeing check for ${quickPupil.firstName}`);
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
      `[On-Report Sign-off - ${reportPeriod}] Target Status: ${reportStatus.toUpperCase()}. Teacher Comment: ${
        reportComment || "Checked in lesson"
      }`,
      "Support Plan"
    );
    toast.success(`Signed off ${reportPeriod} report card for ${quickPupil.firstName}`);
    setReportComment("");
  };

  return (
    <div className="min-h-screen bg-muted/20 pb-20">
      {/* TOP BAR */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md px-4 py-2.5 shadow-2xs">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/classes" className="flex items-center gap-2 group">
              <div className="transition-transform group-hover:scale-105">
                <ClassChartsEmblem size={32} />
              </div>
              <div>
                <h1 className="text-base font-extrabold text-foreground leading-tight flex items-center gap-2">
                  {cls.name}
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                    {cls.room}
                  </span>
                </h1>
                <p className="text-xs text-muted-foreground">
                  {cls.teacher} · {seatedPupilIds.size} / {cls.pupilIds.length} pupils seated
                </p>
              </div>
            </Link>
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePickRandom}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground shadow-2xs hover:bg-muted"
            >
              <Shuffle className="h-3.5 w-3.5 text-primary" />
              Random
            </button>

            <button
              type="button"
              onClick={() => {
                setMultiSelectMode(!multiSelectMode);
                setSelectedDeskIndices(new Set());
                if (editLayoutMode) setEditLayoutMode(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold shadow-2xs transition-colors ${
                multiSelectMode
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "border border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              {multiSelectMode ? "Cancel Multi" : "Award Multiple"}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditLayoutMode(!editLayoutMode);
                if (multiSelectMode) setMultiSelectMode(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold shadow-2xs transition-colors ${
                editLayoutMode
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "border border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              {editLayoutMode ? "Finish Layout" : "Edit Tables & Desks"}
            </button>

            <button
              type="button"
              onClick={() => setUnseatedDrawerOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground shadow-2xs hover:bg-muted"
            >
              <Users className="h-3.5 w-3.5" />
              Unseated
              {unseatedPupils.length > 0 && (
                <span className="rounded-full bg-red-600 px-1.5 py-0.2 text-[10px] font-extrabold text-white">
                  {unseatedPupils.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDetentionDialogOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground shadow-2xs hover:bg-muted"
            >
              <Gavel className="h-3.5 w-3.5 text-amber-600" />
              Detention
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground shadow-2xs hover:bg-muted"
                >
                  <Grid className="h-3.5 w-3.5" />
                  Presets
                  <ChevronDown className="h-3 w-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="text-xs">
                <DropdownMenuItem onClick={() => handleApplyPreset("rows")}>
                  Traditional Rows
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleApplyPreset("pairs")}>
                  Paired Desks
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleApplyPreset("groups")}>
                  Group Pods (4s)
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
                showFSM ? "bg-blue-500/10 border-blue-500 text-blue-600" : "border-border text-muted-foreground"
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
        <div className="sticky top-[86px] z-20 bg-slate-900 text-white px-4 py-2.5 shadow-lg border-b border-slate-800 animate-in fade-in duration-150">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-600 text-white text-xs font-bold">
                {selectedDeskIndices.size}
              </span>
              <span className="text-xs font-bold text-slate-200">
                Pupils selected for multiple award
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const allSeated = new Set<number>();
                  slots.forEach((s, idx) => {
                    if (s.kind === "pupil") allSeated.add(idx);
                  });
                  if (selectedDeskIndices.size === allSeated.size) {
                    setSelectedDeskIndices(new Set());
                  } else {
                    setSelectedDeskIndices(allSeated);
                  }
                }}
                className="rounded bg-slate-800 border border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700 text-white transition-colors"
              >
                Toggle all
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDeskIndices(new Set());
                  setMultiSelectMode(false);
                }}
                className="rounded bg-slate-800 border border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700 text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={selectedDeskIndices.size === 0}
                onClick={() => setMultiAwardPickerOpen(true)}
                className="rounded bg-[#ff8c00] hover:bg-[#e07b00] px-4 py-1.5 text-xs font-bold text-white shadow-sm transition-colors disabled:opacity-40"
              >
                Choose award
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ROOM & DESK DESIGNER BAR */}
      {editLayoutMode && (
        <div className="sticky top-[86px] z-20 bg-blue-900 text-white px-4 py-3 shadow-xl border-b border-blue-800 animate-in fade-in duration-150">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-blue-200 uppercase tracking-wider mr-1">
                Desk Tools:
              </span>
              <button
                type="button"
                onClick={() => setLayoutTool("single")}
                className={`rounded px-3 py-1 text-xs font-bold transition-colors ${
                  layoutTool === "single"
                    ? "bg-white text-blue-900 shadow-sm"
                    : "bg-blue-800 text-blue-100 hover:bg-blue-700"
                }`}
              >
                Single Desk
              </button>
              <button
                type="button"
                onClick={() => setLayoutTool("double")}
                className={`rounded px-3 py-1 text-xs font-bold transition-colors ${
                  layoutTool === "double"
                    ? "bg-white text-blue-900 shadow-sm"
                    : "bg-blue-800 text-blue-100 hover:bg-blue-700"
                }`}
              >
                Double Desk
              </button>
              <button
                type="button"
                onClick={() => setLayoutTool("pod4")}
                className={`rounded px-3 py-1 text-xs font-bold transition-colors ${
                  layoutTool === "pod4"
                    ? "bg-white text-blue-900 shadow-sm"
                    : "bg-blue-800 text-blue-100 hover:bg-blue-700"
                }`}
              >
                4-Pod Table
              </button>
              <button
                type="button"
                onClick={() => setLayoutTool("aisle")}
                className={`rounded px-3 py-1 text-xs font-bold transition-colors ${
                  layoutTool === "aisle"
                    ? "bg-white text-blue-900 shadow-sm"
                    : "bg-blue-800 text-blue-100 hover:bg-blue-700"
                }`}
              >
                Walkway / Aisle
              </button>
              <button
                type="button"
                onClick={() => setLayoutTool("clear")}
                className={`rounded px-3 py-1 text-xs font-bold transition-colors ${
                  layoutTool === "clear"
                    ? "bg-white text-blue-900 shadow-sm"
                    : "bg-blue-800 text-blue-100 hover:bg-blue-700"
                }`}
              >
                Clear Cell
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const filled: DeskSlot[] = slots.map((s) =>
                    s.kind === "pupil" ? s : { kind: "empty" }
                  );
                  setSeatingGrid(cls.id, filled);
                  toast.success("Filled all slots with empty desks");
                }}
                className="rounded bg-blue-800 border border-blue-700 px-3 py-1 text-xs font-semibold hover:bg-blue-700 text-white"
              >
                Fill All Desks
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditLayoutMode(false);
                  toast.success("Custom room layout saved!");
                }}
                className="rounded bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1 text-xs font-bold text-white shadow-sm"
              >
                Done / Save Layout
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
            const isRandomHighlighted = randomHighlightedPupilId !== null && p?.id === randomHighlightedPupilId;
            const isSwapFirst = swapFirstIndex === index;

            if (slot.kind === "aisle") {
              return (
                <div
                  key={index}
                  onClick={() => handleDeskClick(index)}
                  className={`h-24 rounded-lg flex items-center justify-center transition-all ${
                    editLayoutMode
                      ? "border-2 border-dashed border-blue-400 bg-blue-50/20 dark:bg-blue-950/20 cursor-pointer hover:bg-blue-100/40"
                      : "opacity-25 pointer-events-none"
                  }`}
                  title={editLayoutMode ? "Click to place desk here" : "Aisle / Walkway"}
                >
                  {editLayoutMode && (
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                      <Footprints className="h-3 w-3" /> Aisle
                    </span>
                  )}
                </div>
              );
            }

            if (slot.kind === "empty") {
              return (
                <div
                  key={index}
                  onClick={() => handleDeskClick(index)}
                  className={`h-24 rounded-lg border-2 border-dashed flex flex-col items-center justify-center p-2 text-center transition-all cursor-pointer ${
                    editLayoutMode
                      ? "border-blue-500 bg-blue-50/30 dark:bg-blue-950/30 hover:bg-blue-100/50"
                      : "border-border/80 bg-card/40 hover:border-primary/50 hover:bg-card/70"
                  }`}
                  title={editLayoutMode ? "Click to modify desk shape" : "Empty Desk"}
                >
                  <span className="text-xs font-semibold text-muted-foreground">Empty Desk</span>
                  <span className="text-[10px] text-muted-foreground/70">
                    {editLayoutMode ? "Click to edit" : "Slot ready"}
                  </span>
                </div>
              );
            }

            if (!p) return null;

            return (
              <div
                key={index}
                onClick={() => handleDeskClick(index)}
                className={`relative h-24 rounded-lg border p-2 flex flex-col justify-between transition-all cursor-pointer select-none shadow-2xs ${
                  isMultiSelected
                    ? "ring-4 ring-red-600 bg-red-50 dark:bg-red-950/40 border-red-500"
                    : isRandomHighlighted
                    ? "ring-4 ring-amber-500 bg-amber-50 dark:bg-amber-950/40 border-amber-400 animate-pulse"
                    : isSwapFirst
                    ? "ring-2 ring-primary bg-primary/10 border-primary"
                    : "bg-card dark:bg-card border-border hover:border-primary/50 text-foreground shadow-xs hover:shadow-md"
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    {showPhotos && <PupilAvatar pupil={p} size="sm" />}
                    <div className="min-w-0">
                      <div className="font-bold text-xs truncate text-foreground leading-tight">
                        {p.firstName} {p.lastName}
                      </div>
                      {showTarget && (
                        <div className="text-[10px] text-muted-foreground">Target: 7+</div>
                      )}
                    </div>
                  </div>

                  {showScores && (
                    <div className="flex items-center gap-1 text-[11px] font-extrabold shrink-0">
                      <span className="rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 px-1 py-0.2">
                        +{p.positivePoints}
                      </span>
                      <span className="rounded bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 px-1 py-0.2">
                        -{p.negativePoints}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
                  {showSEN && p.sen && (
                    <span className="rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 px-1">
                      SEN
                    </span>
                  )}
                  {showFSM && p.fsm && (
                    <span className="rounded bg-blue-500/10 text-blue-600 border border-blue-500/20 px-1">
                      PP
                    </span>
                  )}
                  {showEAL && p.eal && (
                    <span className="rounded bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/20 px-1">
                      EAL
                    </span>
                  )}
                  {showOnReport && (p as { statusFlags?: string[] }).statusFlags?.includes("on_report") && (
                    <span className="rounded bg-orange-500/10 text-orange-700 dark:text-orange-400 border border-orange-500/20 px-1">
                      REPORT
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* MULTI-AWARD BEHAVIOUR PICKER MODAL */}
      {multiAwardPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-2xl rounded-xl bg-background border border-border shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="bg-[#ff8c00] text-white px-5 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">
                Choose Behaviour Award ({selectedDeskIndices.size} Pupils Selected)
              </span>
              <button
                type="button"
                onClick={() => setMultiAwardPickerOpen(false)}
                className="rounded p-1 hover:bg-white/20 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div>
                <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-2">
                  Positive Behaviours
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {positiveBehaviours.map((beh) => (
                    <button
                      key={beh.id}
                      type="button"
                      onClick={() => handleSelectBehaviourForIncident(beh)}
                      className="flex items-center gap-2.5 p-2.5 rounded-lg border border-border bg-card hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:border-emerald-300 transition-all text-left group"
                    >
                      <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-emerald-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-foreground group-hover:text-emerald-700 dark:group-hover:text-emerald-300 truncate">
                          {beh.label}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-semibold">
                          +{beh.points} pt
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-rose-600 uppercase tracking-wider mb-2">
                  Negative Behaviours
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {negativeBehaviours.map((beh) => (
                    <button
                      key={beh.id}
                      type="button"
                      onClick={() => handleSelectBehaviourForIncident(beh)}
                      className="flex items-center gap-2.5 p-2.5 rounded-lg border border-border bg-card hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:border-rose-300 transition-all text-left group"
                    >
                      <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-rose-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-foreground group-hover:text-rose-700 dark:group-hover:text-rose-300 truncate">
                          {beh.label}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-semibold">
                          {beh.points} pt
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* "ADD DETAILS TO THE INCIDENT" MODAL (Centered for both sidebar & multi-award) */}
      {incidentDetailsOpen && pendingIncidentBehaviour && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-xl bg-background border border-border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Blue Header Bar */}
            <div className="bg-[#007bff] text-white px-5 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">Add details to the incident</span>
              <button
                type="button"
                onClick={() => {
                  setIncidentDetailsOpen(false);
                  setSinglePupilForIncident(null);
                }}
                className="rounded p-1 hover:bg-white/20 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Summary of award and pupils */}
              <div className="text-xs font-semibold text-foreground bg-muted/40 p-3 rounded-lg border border-border/60">
                <span
                  className={
                    pendingIncidentBehaviour.polarity === "positive"
                      ? "text-emerald-600 font-bold"
                      : "text-rose-600 font-bold"
                  }
                >
                  {pendingIncidentBehaviour.polarity === "positive"
                    ? `+${pendingIncidentBehaviour.points}`
                    : `-${Math.abs(pendingIncidentBehaviour.points)}`}
                </span>{" "}
                given to{" "}
                <span className="font-bold">
                  {activeIncidentPupils.map((p) => `${p.firstName} ${p.lastName}`).join(", ")}
                </span>{" "}
                for <span className="italic font-bold">{pendingIncidentBehaviour.label}</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1.5">
                  Note:
                </label>
                <textarea
                  rows={3}
                  value={incidentNote}
                  onChange={(e) => setIncidentNote(e.target.value)}
                  placeholder="Excellent approach to work"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus:ring-2 focus:ring-[#007bff] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1.5">
                  Outcome:
                </label>
                <select
                  value={incidentOutcome}
                  onChange={(e) => setIncidentOutcome(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus:ring-2 focus:ring-[#007bff] focus:outline-hidden"
                >
                  <option value="Merit Points">Merit Points</option>
                  <option value="Discussed with Pupil">Discussed with Pupil</option>
                  <option value="Teacher Verbal Warning">Teacher Verbal Warning</option>
                  <option value="Restorative Chat">Restorative Chat</option>
                  <option value="Parent / Carer Contacted">Parent / Carer Contacted</option>
                  <option value="Detention Issued">Detention Issued</option>
                  <option value="Isolation / Internal Exclusion">Isolation / Internal Exclusion</option>
                  <option value="Placed On-Report">Placed On-Report</option>
                  <option value="Referred to Head of Year">Referred to Head of Year</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1.5">
                  Date & time:
                </label>
                <input
                  type="text"
                  value={incidentDateTime}
                  onChange={(e) => setIncidentDateTime(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus:ring-2 focus:ring-[#007bff] focus:outline-hidden"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={handleSaveAndCloseIncident}
                  className="rounded bg-[#007bff] hover:bg-[#0069d9] px-4 py-2 text-xs font-bold text-white transition-colors shadow-xs"
                >
                  Save & close
                </button>
                <button
                  type="button"
                  onClick={handleSaveAndContinueIncident}
                  className="rounded bg-[#007bff] hover:bg-[#0069d9] px-4 py-2 text-xs font-bold text-white transition-colors shadow-xs"
                >
                  Save & continue
                </button>
                <button
                  type="button"
                  onClick={handleReferIncident}
                  className="rounded border border-input bg-background hover:bg-muted px-4 py-2 text-xs font-bold text-foreground transition-colors"
                >
                  Refer incident
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UNSEATED PUPILS DRAWER */}
      {unseatedDrawerOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-80 bg-background border-l border-border shadow-2xl flex flex-col p-4 animate-in slide-in-from-right duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-border mb-3">
            <h2 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Unseated Pupils ({unseatedPupils.length})
            </h2>
            <button
              type="button"
              onClick={() => setUnseatedDrawerOpen(false)}
              className="rounded p-1 hover:bg-muted text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {unseatedPupils.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                All pupils have been seated in desks.
              </p>
            ) : (
              unseatedPupils.map((pupil) => (
                <div
                  key={pupil.id}
                  className="flex items-center justify-between p-2 rounded-lg border border-border bg-card text-xs hover:border-primary/50 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PupilAvatar pupil={pupil} size="sm" />
                    <span className="font-bold text-foreground truncate">
                      {pupil.firstName} {pupil.lastName}
                    </span>
                  </div>
                  <span className="text-[10px] text-muted-foreground font-semibold">Form {pupil.form}</span>
                </div>
              ))
            )}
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
              className="w-full rounded bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 mt-3"
            >
              Auto-Seat All
            </button>
          )}
        </div>
      )}

      {/* QUICK PUPIL SIDEBAR */}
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

          {/* Pupil Header with Circles */}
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
                  {quickPupil.fsm && <span className="font-semibold text-blue-600">PP</span>}
                  {(quickPupil as { statusFlags?: string[] }).statusFlags?.includes("on_report") && (
                    <span className="font-bold text-orange-600">ON REPORT</span>
                  )}
                </div>
              </div>
            </div>

            {/* Circular behaviour points badges */}
            <div className="flex flex-col items-center gap-1">
              <div
                className="w-8 h-8 rounded-full bg-emerald-500 text-white font-black text-xs flex items-center justify-center shadow-xs"
                title="Positive Points"
              >
                {quickPupil.positivePoints}
              </div>
              <div
                className="w-8 h-8 rounded-full bg-rose-500 text-white font-black text-xs flex items-center justify-center shadow-xs"
                title="Negative Points"
              >
                -{quickPupil.negativePoints}
              </div>
            </div>
          </div>

          {/* Drawer Navigation Tabs */}
          <div className="flex border-b border-border bg-card text-xs font-bold overflow-x-auto">
            <button
              type="button"
              onClick={() => setSidebarTab("positive")}
              className={`px-4 py-2.5 transition-colors border-b-2 shrink-0 ${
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
              className={`px-4 py-2.5 transition-colors border-b-2 shrink-0 ${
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
              className={`px-4 py-2.5 transition-colors border-b-2 shrink-0 ${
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
              className={`px-4 py-2.5 transition-colors border-b-2 shrink-0 ${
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
              className={`px-4 py-2.5 transition-colors border-b-2 shrink-0 ${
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
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  {positiveBehaviours.map((beh) => (
                    <button
                      key={beh.id}
                      type="button"
                      onClick={() => handleQuickAward(beh.id)}
                      className="flex items-center gap-2 p-2.5 rounded-lg border border-border bg-card hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:border-emerald-300 transition-all text-left group"
                    >
                      <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-emerald-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-foreground group-hover:text-emerald-700 dark:group-hover:text-emerald-300 truncate">
                          {beh.label}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-semibold">
                          +{beh.points} pt
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Chronological Activity Feed */}
                <div className="pt-3 border-t border-border">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    Pupil Activity Feed (This Class)
                  </h4>
                  {pupilClassEvents.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-2 italic">
                      No behaviours awarded yet in this class.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {pupilClassEvents.map((ev) => {
                        const timeStr = new Date(ev.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                        return (
                          <div
                            key={ev.id}
                            className="flex items-center justify-between gap-2 p-2 rounded-md bg-muted/40 border border-border/80 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold shrink-0 ${
                                  ev.polarity === "positive"
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                    : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                }`}
                              >
                                {ev.polarity === "positive" ? `+${ev.points}` : `-${Math.abs(ev.points)}`}
                              </span>
                              <div className="min-w-0">
                                <span className="font-bold text-foreground">{ev.behaviourLabel}</span>
                                <span className="text-[10px] text-muted-foreground ml-1.5">
                                  {ev.teacher} · {ev.room || cls.room} · {timeStr}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteEvent(ev.id);
                                toast.success("Behaviour award deleted");
                              }}
                              className="p-1 rounded text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                              title="Delete award"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {sidebarTab === "negative" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  {negativeBehaviours.map((beh) => (
                    <button
                      key={beh.id}
                      type="button"
                      onClick={() => handleQuickAward(beh.id)}
                      className="flex items-center gap-2 p-2.5 rounded-lg border border-border bg-card hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:border-rose-300 transition-all text-left group"
                    >
                      <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-rose-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-foreground group-hover:text-rose-700 dark:group-hover:text-rose-300 truncate">
                          {beh.label}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-semibold">
                          {beh.points} pt
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Chronological Activity Feed */}
                <div className="pt-3 border-t border-border">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    Pupil Activity Feed (This Class)
                  </h4>
                  {pupilClassEvents.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-2 italic">
                      No behaviours awarded yet in this class.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {pupilClassEvents.map((ev) => {
                        const timeStr = new Date(ev.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                        return (
                          <div
                            key={ev.id}
                            className="flex items-center justify-between gap-2 p-2 rounded-md bg-muted/40 border border-border/80 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold shrink-0 ${
                                  ev.polarity === "positive"
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                    : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                }`}
                              >
                                {ev.polarity === "positive" ? `+${ev.points}` : `-${Math.abs(ev.points)}`}
                              </span>
                              <div className="min-w-0">
                                <span className="font-bold text-foreground">{ev.behaviourLabel}</span>
                                <span className="text-[10px] text-muted-foreground ml-1.5">
                                  {ev.teacher} · {ev.room || cls.room} · {timeStr}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteEvent(ev.id);
                                toast.success("Behaviour award deleted");
                              }}
                              className="p-1 rounded text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                              title="Delete award"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {sidebarTab === "wellbeing" && (
              <div className="space-y-3">
                <div className="rounded-lg border border-border bg-card p-3">
                  <div className="text-xs font-bold text-foreground mb-2">Today's Mood Check</div>
                  <div className="flex items-center justify-between gap-1">
                    {[
                      { val: 1, icon: Frown, label: "Very Low", color: "text-rose-500" },
                      { val: 2, icon: Frown, label: "Low", color: "text-orange-500" },
                      { val: 3, icon: Meh, label: "Neutral", color: "text-amber-500" },
                      { val: 4, icon: Smile, label: "Good", color: "text-emerald-500" },
                      { val: 5, icon: Smile, label: "Great", color: "text-green-600" },
                    ].map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.val}
                          type="button"
                          onClick={() => setWellbeingMood(m.val)}
                          className={`flex flex-col items-center gap-1 rounded-md p-2 text-center transition-all ${
                            wellbeingMood === m.val
                              ? "bg-primary/10 border border-primary ring-1 ring-primary"
                              : "hover:bg-muted"
                          }`}
                        >
                          <Icon className={`h-6 w-6 ${m.color}`} />
                          <span className="text-[10px] font-semibold">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSaveWellbeing}
                  className="w-full rounded-lg bg-orange-500 py-2 text-xs font-bold text-white hover:bg-orange-600 shadow-2xs"
                >
                  Save Wellbeing Check
                </button>
              </div>
            )}

            {sidebarTab === "safeguarding" && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">
                    Staff Member Logging:
                  </label>
                  <input
                    type="text"
                    value={safeguardingStaff}
                    onChange={(e) => setSafeguardingStaff(e.target.value)}
                    placeholder="e.g. Mr M White"
                    className="w-full rounded border border-input bg-background px-2.5 py-1.5 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">
                    Concern Details:
                  </label>
                  <textarea
                    rows={3}
                    value={safeguardingReason}
                    onChange={(e) => setSafeguardingReason(e.target.value)}
                    placeholder="Describe pastoral or safeguarding observation..."
                    className="w-full rounded border border-input bg-background px-2.5 py-1.5 text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveSafeguarding}
                  className="w-full rounded-lg bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-700 shadow-2xs"
                >
                  Log Safeguarding Incident
                </button>
              </div>
            )}

            {sidebarTab === "report" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
                    On-Report Targets
                  </span>
                  <button
                    type="button"
                    onClick={() => setFullReportModalPupil(quickPupil)}
                    className="text-[11px] font-bold text-primary underline"
                  >
                    Open 5-Day Card
                  </button>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="rounded border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-2 font-medium">
                    1. Arrive to lesson within 3 minutes of bell
                  </div>
                  <div className="rounded border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-2 font-medium">
                    2. Maintain focus and complete classwork
                  </div>
                  <div className="rounded border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-2 font-medium">
                    3. Respect teacher and peer instructions
                  </div>
                </div>

                <div className="pt-2 border-t border-border">
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">
                    Sign Off Lesson Status:
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 mb-2">
                    <button
                      type="button"
                      onClick={() => setReportStatus("met")}
                      className={`py-1.5 rounded text-xs font-bold border transition-colors ${
                        reportStatus === "met"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      ✓ Met
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportStatus("partially_met")}
                      className={`py-1.5 rounded text-xs font-bold border transition-colors ${
                        reportStatus === "partially_met"
                          ? "bg-amber-600 text-white border-amber-600"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      ~ Partial
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportStatus("not_met")}
                      className={`py-1.5 rounded text-xs font-bold border transition-colors ${
                        reportStatus === "not_met"
                          ? "bg-rose-600 text-white border-rose-600"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      ✕ Not Met
                    </button>
                  </div>

                  <input
                    type="text"
                    value={reportComment}
                    onChange={(e) => setReportComment(e.target.value)}
                    placeholder="Lesson feedback / comment..."
                    className="w-full rounded border border-input bg-background px-2.5 py-1.5 text-xs mb-2"
                  />

                  <button
                    type="button"
                    onClick={handleSignOffReport}
                    className="w-full rounded-lg bg-amber-600 py-2 text-xs font-bold text-white hover:bg-amber-700"
                  >
                    Sign Off Lesson
                  </button>
                </div>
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

      {fullReportModalPupil && (
        <OnReportCardDialog
          open={Boolean(fullReportModalPupil)}
          onOpenChange={(open) => {
            if (!open) setFullReportModalPupil(null);
          }}
          pupil={fullReportModalPupil}
        />
      )}
    </div>
  );
}
