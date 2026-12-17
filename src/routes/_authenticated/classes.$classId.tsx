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

  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedDeskIndices, setSelectedDeskIndices] = useState<Set<number>>(new Set());

  // Custom table & desk builder states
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

  // Quick Pupil Sidebar
  const [quickPupilId, setQuickPupilId] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<"positive" | "negative" | "other" | "safeguarding" | "report" | "notes">("positive");
  const [incidentCategory, setIncidentCategory] = useState<"all" | "classroom" | "corridor" | "playground">("all");

  // Additional dialogs
  const [rearrangeOpen, setRearrangeOpen] = useState(false);
  const [pupilDataOpen, setPupilDataOpen] = useState(false);
  const [endClassReportOpen, setEndClassReportOpen] = useState(false);
  const [unseatedDrawerOpen, setUnseatedDrawerOpen] = useState(false);
  const [detentionDialogOpen, setDetentionDialogOpen] = useState(false);
  const [fullReportModalPupil, setFullReportModalPupil] = useState<Pupil | null>(null);

  const [swapFirstIndex, setSwapFirstIndex] = useState<number | null>(null);
  const [randomHighlightedPupilId, setRandomHighlightedPupilId] = useState<string | null>(null);

  const [awardModalOpen, setAwardModalOpen] = useState(false);
  const [modalPupilIds, setModalPupilIds] = useState<string[]>([]);

  // Form states for sidebar
  const [wellbeingMood, setWellbeingMood] = useState<number>(3);
  const [safeguardingReason, setSafeguardingReason] = useState("");
  const [safeguardingStaff, setSafeguardingStaff] = useState("Mr M White");
  const [reportPeriod, setReportPeriod] = useState<"Period 1" | "Period 2" | "Period 3" | "Period 4" | "Period 5">("Period 1");
  const [reportFeedback, setReportFeedback] = useState("Achieved lesson expectations");

  if (!cls) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Class not found. <Link to="/classes" className="underline font-bold text-primary">Return to Classes</Link>
      </div>
    );
  }

  const seatedPupilIds = useMemo(() => {
    const set = new Set<string>();
    slots.forEach((s) => {
      if (s.kind === "pupil") set.add(s.pupilId);
    });
    return set;
  }, [slots]);

  const classPupils = useMemo(() => {
    return cls.pupilIds
      .map((id) => pupilById.get(id))
      .filter((p): p is Pupil => Boolean(p));
  }, [cls.pupilIds, pupilById]);

  const unseatedPupils = useMemo(() => {
    return classPupils.filter((p) => !seatedPupilIds.has(p.id));
  }, [classPupils, seatedPupilIds]);

  const quickPupil = quickPupilId ? pupilById.get(quickPupilId) ?? null : null;

  // Events for quickPupil in this class
  const pupilEventsInClass = useMemo(() => {
    if (!quickPupil) return [];
    return events
      .filter((e) => e.pupilId === quickPupil.id && (!cls || e.classId === cls.id))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [events, quickPupil, cls]);

  const positiveBehaviours = useMemo(
    () => behaviours.filter((b) => b.polarity === "positive"),
    [behaviours]
  );
  const negativeBehaviours = useMemo(
    () => behaviours.filter((b) => b.polarity === "negative"),
    [behaviours]
  );

  // Active pupils targeted for the incident modal
  const pendingIncidentPupils = useMemo(() => {
    return Array.from(selectedDeskIndices)
      .map((idx) => {
        const slot = slots[idx];
        if (slot && slot.kind === "pupil") {
          return pupilById.get(slot.pupilId) ?? null;
        }
        return null;
      })
      .filter((p): p is Pupil => Boolean(p));
  }, [selectedDeskIndices, slots, pupilById]);

  const activeIncidentPupils = useMemo(() => {
    if (singlePupilForIncident) return [singlePupilForIncident];
    return pendingIncidentPupils;
  }, [singlePupilForIncident, pendingIncidentPupils]);

  // Handlers
  const handleToggleDeskSelect = (index: number) => {
    const next = new Set(selectedDeskIndices);
    if (next.has(index)) {
      next.delete(index);
    } else {
      next.add(index);
    }
    setSelectedDeskIndices(next);
  };

  const handleSelectAll = () => {
    const all = new Set<number>();
    slots.forEach((s, idx) => {
      if (s.kind === "pupil") all.add(idx);
    });
    setSelectedDeskIndices(all);
  };

  const handleSelectNone = () => {
    setSelectedDeskIndices(new Set());
  };

  const handlePickRandom = () => {
    const seatedList: { id: string; name: string }[] = [];
    slots.forEach((s) => {
      if (s.kind === "pupil") {
        const p = pupilById.get(s.pupilId);
        if (p) seatedList.push({ id: p.id, name: `${p.firstName} ${p.lastName}` });
      }
    });

    if (seatedList.length === 0) {
      toast.info("No pupils currently seated in this room.");
      return;
    }

    const picked = seatedList[Math.floor(Math.random() * seatedList.length)]!;
    setRandomHighlightedPupilId(picked.id);
    setQuickPupilId(picked.id);
    setSidebarTab("positive");
    toast.success(`Random Pupil Picked: ${picked.name}`);
  };

  const handleUnseatAll = () => {
    const next = slots.map((s): DeskSlot => {
      if (s.kind === "pupil") return { kind: "empty" };
      return s;
    });
    setSeatingGrid(cls.id, next);
    setSelectedDeskIndices(new Set());
    setMultiSelectMode(false);
    toast.info("All pupils unseated into tray");
  };

  const handleAutoSeatAll = () => {
    const unseated = [...unseatedPupils];
    if (unseated.length === 0) {
      toast.info("No unseated pupils left");
      return;
    }

    const updated = [...slots];
    let uIndex = 0;

    for (let i = 0; i < updated.length; i++) {
      if (updated[i]?.kind === "empty" && uIndex < unseated.length) {
        updated[i] = { kind: "pupil", pupilId: unseated[uIndex]!.id };
        uIndex++;
      }
    }

    setSeatingGrid(cls.id, updated);
    toast.success(`Auto-seated ${uIndex} pupil(s) onto empty desks`);
    setUnseatedDrawerOpen(false);
  };

  const handleApplyPreset = (preset: "rows" | "pairs" | "groups" | "horseshoe") => {
    const newGrid = applyRoomPreset(preset, cls.pupilIds);
    setSeatingGrid(cls.id, newGrid);
    setSelectedDeskIndices(new Set());
    toast.success(`Applied ${preset} room layout preset`);
  };

  const handleSlotDesignClick = (index: number) => {
    const updated = [...slots];
    const totalCols = 8;
    const row = Math.floor(index / totalCols);
    const col = index % totalCols;

    if (layoutTool === "single") {
      updated[index] = { kind: "empty" };
      toast.info("Single desk placed");
    } else if (layoutTool === "double") {
      updated[index] = { kind: "empty" };
      if (col < totalCols - 1) {
        updated[index + 1] = { kind: "empty" };
      }
      toast.info("Paired desk placed");
    } else if (layoutTool === "pod4") {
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
      if (slot.kind === "pupil") {
        handleToggleDeskSelect(index);
      }
      return;
    }

    if (swapFirstIndex !== null) {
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
    setPendingIncidentBehaviour(beh);
    setMultiAwardPickerOpen(false);
    setQuickPupilId(null); // Closes sidebar when note dialog appears
    setIncidentDetailsOpen(true);
  };

  // Sidebar behaviour tile click
  const handleQuickAward = (behaviourId: string) => {
    if (!quickPupil) return;
    const beh = behaviours.find((b) => b.id === behaviourId);
    if (!beh) return;
    setSinglePupilForIncident(quickPupil);
    setPendingIncidentBehaviour(beh);
    setQuickPupilId(null); // Closes sidebar when note dialog appears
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

  // "Save & continue" immediately re-opens the centered Positive & Negative award grid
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

    // Brings user directly into the middle screen where they can do negatives & positives
    setMultiAwardPickerOpen(true);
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

  const handleSaveWellbeing = async () => {
    if (!quickPupil) return;
    await addNote(
      quickPupil.id,
      `Wellbeing tracker check-in score: ${wellbeingMood}/5. Staff check recorded.`,
      "Wellbeing"
    );
    toast.success(`Saved wellbeing check for ${quickPupil.firstName}`);
  };

  const handleSaveSafeguarding = async () => {
    if (!quickPupil) return;
    await addNote(
      quickPupil.id,
      `[SAFEGUARDING LOGGED by ${safeguardingStaff}]: ${safeguardingReason || "Pastoral observation recorded."}`,
      "Safeguarding"
    );
    setSafeguardingReason("");
    toast.error(`Safeguarding incident logged for ${quickPupil.firstName}`);
  };

  const handleSignOffReport = async () => {
    if (!quickPupil) return;
    await addNote(
      quickPupil.id,
      `On-Report lesson sign-off for ${cls.name} (${reportPeriod}): ${reportFeedback}`,
      "OnReport"
    );
    toast.success(`Signed off ${reportPeriod} report card for ${quickPupil.firstName}`);
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-foreground flex flex-col">
      {/* PROFESSIONAL CLEAN CLASSROOM TOOLBAR */}
      <header className="sticky top-0 z-30 border-b border-border bg-background px-4 py-2.5 shadow-2xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/classes"
              className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Back to Classes
            </Link>
            <div className="h-4 w-px bg-border" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold text-foreground tracking-tight">
                  {cls.name}
                </h1>
                <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                  {cls.subject}
                </span>
                <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                  Room {cls.room}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span>{cls.period}</span>
                <span>·</span>
                <span>{classPupils.length} pupils enrolled ({unseatedPupils.length} unseated)</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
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
                if (multiSelectMode) setSelectedDeskIndices(new Set());
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold shadow-2xs transition-colors ${
                multiSelectMode
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "border border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300 hover:bg-red-500/20"
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              {multiSelectMode ? "Cancel Select" : "Award Multiple"}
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
              {editLayoutMode ? "Finish Layout" : "Edit Tables"}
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
              onClick={() => setRearrangeOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground shadow-2xs hover:bg-muted"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Rearrange
            </button>

            <button
              type="button"
              onClick={() => setPupilDataOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground shadow-2xs hover:bg-muted"
            >
              <BarChart2 className="h-3.5 w-3.5" />
              Pupil Data
            </button>

            <button
              type="button"
              onClick={handleUnseatAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 px-3 py-1.5 text-xs font-bold hover:bg-rose-100"
            >
              <XCircle className="h-3.5 w-3.5" />
              Unseat all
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
      </header>

      {/* MULTI-SELECT FLOATING BAR */}
      {multiSelectMode && (
        <div className="sticky top-[58px] z-20 bg-slate-900 text-white px-4 py-2.5 shadow-lg border-b border-slate-800 animate-in fade-in duration-150">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-600 text-white text-xs font-bold">
                {selectedDeskIndices.size}
              </span>
              <span className="text-xs font-bold">Pupils selected for multi-award</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAll}
                className="rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs font-semibold"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={handleSelectNone}
                className="rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs font-semibold"
              >
                Select None
              </button>
              <button
                type="button"
                disabled={selectedDeskIndices.size === 0}
                onClick={() => {
                  setSinglePupilForIncident(null);
                  setMultiAwardPickerOpen(true);
                }}
                className="rounded bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-3.5 py-1 text-xs font-bold text-white transition-colors"
              >
                Choose Award ({selectedDeskIndices.size})
              </button>
              <button
                type="button"
                onClick={() => {
                  setMultiSelectMode(false);
                  setSelectedDeskIndices(new Set());
                }}
                className="rounded p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM DESK BUILDER SUB-BAR */}
      {editLayoutMode && (
        <div className="sticky top-[58px] z-20 bg-blue-900 text-white px-4 py-2 shadow-md border-b border-blue-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold">
            <LayoutGrid className="h-4 w-4 text-blue-300" />
            <span>Click any grid space to place desks or aisles:</span>
          </div>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "single", label: "Single Desk" },
                { id: "double", label: "Double Desk" },
                { id: "pod4", label: "4-Desk Pod" },
                { id: "aisle", label: "Walkway / Aisle" },
                { id: "clear", label: "Clear Slot" },
              ] as const
            ).map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => setLayoutTool(tool.id)}
                className={`rounded px-2.5 py-1 text-xs font-bold transition-all ${
                  layoutTool === tool.id
                    ? "bg-white text-blue-950 shadow-xs"
                    : "bg-blue-800 text-blue-100 hover:bg-blue-700"
                }`}
              >
                {tool.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setEditLayoutMode(false)}
              className="ml-2 rounded bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-500"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* WHITEBOARD / FRONT OF CLASS */}
      <div className="mx-auto max-w-2xl py-3 w-full px-4">
        <div className="rounded-lg border-2 border-dashed border-border/80 bg-background/80 py-1.5 text-center text-xs font-bold tracking-wider text-muted-foreground uppercase shadow-2xs">
          Whiteboard / Front of Classroom
        </div>
      </div>

      {/* MAIN SEATING GRID */}
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <div className="mx-auto max-w-7xl grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
          {slots.map((slot, index) => {
            if (slot.kind === "aisle") {
              return (
                <div
                  key={index}
                  onClick={() => handleDeskClick(index)}
                  className={`min-h-[110px] rounded-lg border border-dashed transition-all flex items-center justify-center ${
                    editLayoutMode
                      ? "border-blue-400 bg-blue-50/20 hover:bg-blue-100/40 cursor-pointer"
                      : "border-transparent bg-transparent"
                  }`}
                >
                  {editLayoutMode && (
                    <span className="text-[10px] text-blue-400 font-bold">Aisle</span>
                  )}
                </div>
              );
            }

            if (slot.kind === "empty") {
              return (
                <div
                  key={index}
                  onClick={() => handleDeskClick(index)}
                  className={`min-h-[110px] rounded-lg border-2 border-dashed transition-all flex flex-col items-center justify-center p-2 text-center ${
                    editLayoutMode
                      ? "border-blue-400 bg-blue-50/30 hover:bg-blue-100/50 cursor-pointer"
                      : "border-border/80 bg-card/40 hover:bg-muted/40 cursor-pointer"
                  }`}
                >
                  <span className="text-xs font-bold text-muted-foreground/60">Empty Desk</span>
                  <span className="text-[10px] text-muted-foreground/40 mt-1">
                    {editLayoutMode ? "Click to change" : "Drag or assign pupil"}
                  </span>
                </div>
              );
            }

            const p = pupilById.get(slot.pupilId);
            if (!p) return null;

            const isSelected = selectedDeskIndices.has(index);
            const isRandomPick = randomHighlightedPupilId === p.id;
            const isSwapFirst = swapFirstIndex === index;

            return (
              <div
                key={index}
                onClick={() => handleDeskClick(index)}
                className={`relative min-h-[110px] rounded-xl border p-2.5 shadow-2xs transition-all flex flex-col justify-between cursor-pointer select-none bg-card hover:shadow-md ${
                  isSelected
                    ? "border-red-600 ring-2 ring-red-600 shadow-md"
                    : isRandomPick
                    ? "border-amber-500 ring-2 ring-amber-500 bg-amber-50/20 shadow-md"
                    : isSwapFirst
                    ? "border-primary ring-2 ring-primary bg-primary/10 shadow-md"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <PupilAvatar pupil={p} size="sm" />
                  <div className="text-right">
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                        p.behaviourScore >= 0
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                      }`}
                    >
                      {p.behaviourScore >= 0 ? `+${p.behaviourScore}` : p.behaviourScore}
                    </span>
                  </div>
                </div>

                <div className="my-1.5">
                  <div className="text-xs font-bold text-foreground leading-tight truncate">
                    {p.firstName} {p.lastName}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5 truncate">
                    {p.formGroup}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
                  {p.sen && (
                    <span className="rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 px-1">
                      SEN
                    </span>
                  )}
                  {p.fsm && (
                    <span className="rounded bg-blue-500/10 text-blue-600 border border-blue-500/20 px-1">
                      PP
                    </span>
                  )}
                  {p.eal && (
                    <span className="rounded bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/20 px-1">
                      EAL
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* MULTI-AWARD BEHAVIOUR PICKER MODAL (CENTERED) */}
      {multiAwardPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-2xl rounded-xl bg-background border border-border shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="bg-[#ff8c00] text-white px-5 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">
                Choose Behaviour Award ({activeIncidentPupils.length} Pupil{activeIncidentPupils.length === 1 ? "" : "s"} Selected)
              </span>
              <button
                type="button"
                onClick={() => {
                  setMultiAwardPickerOpen(false);
                  setSinglePupilForIncident(null);
                }}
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

      {/* INCIDENT DETAILS / NOTE MODAL (CENTERED) */}
      {incidentDetailsOpen && pendingIncidentBehaviour && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-xl bg-background border border-border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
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
                  className="rounded bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition-colors shadow-xs"
                >
                  Save & continue
                </button>
                <button
                  type="button"
                  onClick={handleReferIncident}
                  className="rounded bg-amber-500 hover:bg-amber-600 px-4 py-2 text-xs font-bold text-white transition-colors shadow-xs"
                >
                  Refer incident
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UNSEATED PUPILS TRAY */}
      {unseatedDrawerOpen && (
        <div className="border-t border-border bg-card p-4 shadow-inner">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              <span className="text-xs font-bold">
                Unseated Pupils ({unseatedPupils.length})
              </span>
            </div>
            <div className="flex items-center gap-2">
              {unseatedPupils.length > 0 && (
                <button
                  type="button"
                  onClick={handleAutoSeatAll}
                  className="rounded bg-primary px-3 py-1 text-xs font-bold text-primary-foreground hover:bg-primary/90"
                >
                  Auto-Seat All
                </button>
              )}
              <button
                type="button"
                onClick={() => setUnseatedDrawerOpen(false)}
                className="rounded border border-border p-1 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {unseatedPupils.length === 0 ? (
            <div className="text-center py-4 text-xs text-muted-foreground font-semibold">
              All enrolled pupils are currently seated in this room.
            </div>
          ) : (
            <div className="mx-auto max-w-7xl flex flex-wrap gap-2 overflow-x-auto pb-1">
              {unseatedPupils.map((pupil) => (
                <button
                  key={pupil.id}
                  type="button"
                  onClick={() => {
                    const firstEmpty = slots.findIndex((s) => s.kind === "empty");
                    if (firstEmpty !== -1) {
                      const updated = [...slots];
                      updated[firstEmpty] = { kind: "pupil", pupilId: pupil.id };
                      setSeatingGrid(cls.id, updated);
                      toast.success(`Seated ${pupil.firstName} onto desk ${firstEmpty + 1}`);
                    } else {
                      toast.error("No empty desks available. Switch to Edit Tables to add one.");
                    }
                  }}
                  className="flex items-center gap-2 rounded-lg border border-border bg-background p-2 text-xs font-bold text-foreground hover:border-primary hover:bg-muted transition-all"
                >
                  <PupilAvatar pupil={pupil} size="xs" />
                  <span>{pupil.firstName} {pupil.lastName}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* QUICK PUPIL SIDEBAR (AUTOMATICALLY DISMISSED WHEN NOTES DIALOG IS ACTIVE) */}
      {quickPupil && !incidentDetailsOpen && (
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
                  <span>{quickPupil.formGroup}</span>
                  <span>·</span>
                  <span className="font-semibold text-foreground">
                    {quickPupil.attendancePercent}% attendance
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex flex-col items-center justify-center w-11 h-11 rounded-full border-2 border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-extrabold text-sm shadow-2xs">
                +{quickPupil.positivePoints}
              </div>
              <div className="flex flex-col items-center justify-center w-11 h-11 rounded-full border-2 border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 font-extrabold text-sm shadow-2xs">
                -{quickPupil.negativePoints}
              </div>
            </div>
          </div>

          <div className="flex border-b border-border bg-muted/40 px-2 overflow-x-auto text-xs font-bold">
            {(
              [
                { id: "positive", label: "Positive" },
                { id: "negative", label: "Negative" },
                { id: "other", label: "Other" },
                { id: "safeguarding", label: "Safeguarding" },
                { id: "report", label: "On-Report" },
                { id: "notes", label: "History" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSidebarTab(tab.id)}
                className={`py-2.5 px-3 border-b-2 transition-all whitespace-nowrap ${
                  sidebarTab === tab.id
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {sidebarTab === "positive" && (
              <div className="grid grid-cols-2 gap-2">
                {positiveBehaviours.map((beh) => (
                  <button
                    key={beh.id}
                    type="button"
                    onClick={() => handleQuickAward(beh.id)}
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-border bg-card hover:bg-emerald-50 hover:border-emerald-300 dark:hover:bg-emerald-950/30 transition-all text-left"
                  >
                    <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-foreground truncate">{beh.label}</div>
                      <div className="text-[10px] text-emerald-600 font-bold">+{beh.points} point</div>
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
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-border bg-card hover:bg-rose-50 hover:border-rose-300 dark:hover:bg-rose-950/30 transition-all text-left"
                  >
                    <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-rose-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-foreground truncate">{beh.label}</div>
                      <div className="text-[10px] text-rose-600 font-bold">{beh.points} point</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {sidebarTab === "other" && (
              <div className="space-y-3">
                <div className="rounded-lg border border-border bg-card p-3">
                  <div className="text-xs font-bold text-foreground mb-2">
                    How is {quickPupil.firstName} feeling today?
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      { val: 1, icon: Frown, label: "Low", color: "text-red-500" },
                      { val: 2, icon: Meh, label: "Struggling", color: "text-amber-500" },
                      { val: 3, icon: Meh, label: "Okay", color: "text-yellow-500" },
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
                    View 5-Day Card
                  </button>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20 p-3 space-y-1.5 text-xs">
                  <div className="font-bold text-foreground">Target 1: Arrive equipped & on time</div>
                  <div className="font-bold text-foreground">Target 2: Complete class tasks without disruption</div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">
                    Period Sign-Off:
                  </label>
                  <select
                    value={reportPeriod}
                    onChange={(e) => setReportPeriod(e.target.value as any)}
                    className="w-full rounded border border-input bg-background px-2 py-1.5 text-xs"
                  >
                    <option value="Period 1">Period 1</option>
                    <option value="Period 2">Period 2</option>
                    <option value="Period 3">Period 3</option>
                    <option value="Period 4">Period 4</option>
                    <option value="Period 5">Period 5</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">
                    Lesson Comment:
                  </label>
                  <input
                    type="text"
                    value={reportFeedback}
                    onChange={(e) => setReportFeedback(e.target.value)}
                    className="w-full rounded border border-input bg-background px-2.5 py-1.5 text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSignOffReport}
                  className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 shadow-2xs"
                >
                  Sign Off Lesson On Report
                </button>
              </div>
            )}

            {sidebarTab === "notes" && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                  Recent Activity in {cls.name}
                </div>
                {pupilEventsInClass.length === 0 ? (
                  <div className="text-xs text-muted-foreground text-center py-6">
                    No behaviour events logged for this pupil in {cls.name} yet.
                  </div>
                ) : (
                  pupilEventsInClass.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-lg border border-border bg-card p-2.5 text-xs flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-bold ${
                              ev.points >= 0 ? "text-emerald-600" : "text-rose-600"
                            }`}
                          >
                            {ev.points >= 0 ? `+${ev.points}` : ev.points}
                          </span>
                          <span className="font-semibold text-foreground">{ev.behaviourName}</span>
                        </div>
                        {ev.comment && (
                          <div className="text-muted-foreground mt-0.5 text-[11px] italic">
                            "{ev.comment}"
                          </div>
                        )}
                        <div className="text-[10px] text-muted-foreground/70 mt-1">
                          {new Date(ev.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          by {ev.recordedByName}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          deleteEvent(ev.id);
                          toast.success("Behaviour event removed");
                        }}
                        className="text-muted-foreground hover:text-rose-600 p-1"
                        title="Delete this event"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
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
        preselectedPupilId={quickPupilId ?? undefined}
      />

      <EndClassReportDialog
        open={endClassReportOpen}
        onOpenChange={setEndClassReportOpen}
        classId={cls.id}
        onClose={() => navigate({ to: "/classes" })}
      />

      <RearrangePupilsDialog
        open={rearrangeOpen}
        onOpenChange={setRearrangeOpen}
        classId={cls.id}
        onOptimise={(criterias) => {
          const reordered = rearrangeSeatingByData(slots, pupils, criterias);
          setSeatingGrid(cls.id, reordered);
          toast.success("Classroom seating rearranged by data criteria");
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

