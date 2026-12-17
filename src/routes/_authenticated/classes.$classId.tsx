import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowLeft,
  Award,
  BarChart2,
  Check,
  ChevronDown,
  ClipboardList,
  Eye,
  EyeOff,
  Gavel,
  Grid,
  LayoutGrid,
  Printer,
  RotateCw,
  Share2,
  Shuffle,
  Smile,
  Frown,
  Meh,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useClassCharts } from "@/context/ClassChartsContext";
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
import type { DeskSlot, BehaviourType, Pupil } from "@/types/classcharts";
import {
  applyRoomPreset,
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
  } = useClassCharts();

  const cls = classes.find((c) => c.id === classId) ?? classes[0];
  const pupilById = useMemo(() => new Map(pupils.map((p) => [p.id, p])), [pupils]);

  const slots = useMemo(() => {
    if (!cls) return [];
    return getSeatingGrid(cls.id);
  }, [cls, getSeatingGrid]);

  // Projector view mode (Eye icon from Seating Guide PDF)
  const [projectorMode, setProjectorMode] = useState(false);

  // Influences mode (from Behaviour Guide PDF)
  const [showInfluences, setShowInfluences] = useState(false);

  // Multi-select mode (from Behaviour Guide PDF)
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedDeskIndices, setSelectedDeskIndices] = useState<Set<number>>(new Set());

  // Room editor state (from Seating Guide PDF)
  const [editLayoutMode, setEditLayoutMode] = useState(false);
  const [layoutTool, setLayoutTool] = useState<"single" | "double" | "pod4" | "aisle" | "clear">("single");

  // Multi-award and incident modal states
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

  // Form states for sidebar tabs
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
    toast.success(`Auto-seated ${uIndex} pupil(s) onto desks`);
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

  const handleSelectBehaviourForIncident = (beh: BehaviourType) => {
    setPendingIncidentBehaviour(beh);
    setMultiAwardPickerOpen(false);
    setQuickPupilId(null); // Closes sidebar when note dialog appears
    setIncidentDetailsOpen(true);
  };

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

    // Automatically brings you onto the middle screen for more awards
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
    <div className="min-h-screen bg-[#eef2f5] text-foreground flex flex-col">
      {/* AUTHENTIC CLASSCHARTS CLASS MENU BAR (MATCHING QUICK START GUIDES) */}
      <header className="sticky top-0 z-30 border-b border-gray-300 bg-white px-4 py-2 shadow-2xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5">
          {/* Left: Return to Class + Class Info */}
          <div className="flex items-center gap-2.5">
            <Link
              to="/classes"
              className="inline-flex items-center gap-1.5 rounded border border-gray-300 bg-gray-50 hover:bg-gray-100 px-2.5 py-1.5 text-xs font-bold text-gray-700 shadow-2xs transition-colors"
              title="Return to Classes"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Classes</span>
            </Link>

            <div className="h-4 w-px bg-gray-300" />

            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-extrabold text-gray-900 tracking-tight">
                  {cls.name}
                </span>
                <span className="text-xs text-gray-500 font-medium">· Room {cls.room}</span>
              </div>
              <div className="text-[11px] text-gray-500 font-medium">
                {cls.period} · {classPupils.length} pupils
              </div>
            </div>
          </div>

          {/* Right: Official ClassCharts Toolbar buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Award Multiple (PDF Behaviour Guide Pg 3) */}
            <button
              type="button"
              onClick={() => {
                setMultiSelectMode(!multiSelectMode);
                if (multiSelectMode) setSelectedDeskIndices(new Set());
              }}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-bold transition-all shadow-2xs ${
                multiSelectMode
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "border border-gray-300 bg-white hover:bg-gray-50 text-gray-700"
              }`}
            >
              <Award className="h-3.5 w-3.5 text-amber-500" />
              <span>Award multiple</span>
            </button>

            {/* Random Pupil */}
            <button
              type="button"
              onClick={handlePickRandom}
              className="inline-flex items-center gap-1.5 rounded border border-gray-300 bg-white hover:bg-gray-50 px-2.5 py-1.5 text-xs font-bold text-gray-700 shadow-2xs transition-all"
            >
              <Shuffle className="h-3.5 w-3.5 text-blue-600" />
              <span>Random</span>
            </button>

            {/* Influences Toggle (PDF Behaviour Guide Pg 3) */}
            <button
              type="button"
              onClick={() => {
                setShowInfluences(!showInfluences);
                toast.info(showInfluences ? "Influences hidden" : "Displaying pupil interaction influences");
              }}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-bold transition-all shadow-2xs ${
                showInfluences
                  ? "bg-purple-600 text-white"
                  : "border border-gray-300 bg-white hover:bg-gray-50 text-gray-700"
              }`}
              title="Show how pupils interact with each other"
            >
              <Share2 className="h-3.5 w-3.5 text-purple-500" />
              <span>Influences</span>
            </button>

            {/* Rearrange (PDF Seating Guide Pg 2) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white hover:bg-gray-50 px-2.5 py-1.5 text-xs font-bold text-gray-700 shadow-2xs transition-all"
                >
                  <RotateCw className="h-3.5 w-3.5 text-gray-600" />
                  <span>Rearrange</span>
                  <ChevronDown className="h-3 w-3 text-gray-400" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="text-xs w-48">
                <DropdownMenuItem onClick={() => setRearrangeOpen(true)}>
                  Rearrange by Data Criteria...
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleAutoSeatAll}>
                  Auto-seat All Unseated Pupils
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleUnseatAll} className="text-rose-600 font-bold">
                  Unseat All Pupils
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Room (PDF Seating Guide Pg 3) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white hover:bg-gray-50 px-2.5 py-1.5 text-xs font-bold text-gray-700 shadow-2xs transition-all"
                >
                  <Grid className="h-3.5 w-3.5 text-gray-600" />
                  <span>Room</span>
                  <ChevronDown className="h-3 w-3 text-gray-400" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="text-xs w-44">
                <DropdownMenuItem onClick={() => setEditLayoutMode(!editLayoutMode)}>
                  {editLayoutMode ? "Finish Editing Room" : "Edit Current Room"}
                </DropdownMenuItem>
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

            {/* Unseated Tray */}
            <button
              type="button"
              onClick={() => setUnseatedDrawerOpen(!unseatedDrawerOpen)}
              className="relative inline-flex items-center gap-1 rounded border border-gray-300 bg-white hover:bg-gray-50 px-2.5 py-1.5 text-xs font-bold text-gray-700 shadow-2xs"
              title="Unseated Pupils Tray"
            >
              <Users className="h-3.5 w-3.5 text-gray-600" />
              <span>Unseated</span>
              {unseatedPupils.length > 0 && (
                <span className="rounded-full bg-red-600 px-1.5 text-[10px] font-extrabold text-white">
                  {unseatedPupils.length}
                </span>
              )}
            </button>

            {/* Detention */}
            <button
              type="button"
              onClick={() => setDetentionDialogOpen(true)}
              className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white hover:bg-gray-50 px-2.5 py-1.5 text-xs font-bold text-gray-700 shadow-2xs"
            >
              <Gavel className="h-3.5 w-3.5 text-amber-600" />
              <span>Detention</span>
            </button>

            {/* Eye Icon (Projector mode from PDF Seating Guide Pg 3) */}
            <button
              type="button"
              onClick={() => {
                setProjectorMode(!projectorMode);
                toast.info(
                  projectorMode
                    ? "Projector view off (all data visible)"
                    : "Projector view on (sensitive data hidden for whiteboard display)"
                );
              }}
              className={`p-1.5 rounded border shadow-2xs transition-colors ${
                projectorMode
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "border-gray-300 bg-white hover:bg-gray-50 text-gray-600"
              }`}
              title="Toggle Projector Display (Eye Icon)"
            >
              {projectorMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>

            {/* Printer Icon (PDF Seating Guide Pg 3) */}
            <button
              type="button"
              onClick={() => {
                window.print();
              }}
              className="p-1.5 rounded border border-gray-300 bg-white hover:bg-gray-50 text-gray-600 shadow-2xs"
              title="Print Seating Plan"
            >
              <Printer className="h-4 w-4" />
            </button>

            {/* End Class Button (PDF Behaviour Guide Pg 3) */}
            <button
              type="button"
              onClick={() => setEndClassReportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded bg-[#28a745] hover:bg-[#218838] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span>End Class</span>
            </button>
          </div>
        </div>
      </header>

      {/* MULTI-SELECT ACTIVE BANNER */}
      {multiSelectMode && (
        <div className="sticky top-[51px] z-20 bg-slate-900 text-white px-4 py-2 shadow-md border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="w-5 h-5 rounded-full bg-red-600 flex items-center justify-center text-white text-[11px]">
              {selectedDeskIndices.size}
            </span>
            <span>Select pupils on desks to award together</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAll}
              className="rounded bg-slate-800 hover:bg-slate-700 px-2 py-1 text-xs font-semibold"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={handleSelectNone}
              className="rounded bg-slate-800 hover:bg-slate-700 px-2 py-1 text-xs font-semibold"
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
              className="rounded bg-[#28a745] hover:bg-[#218838] disabled:opacity-50 px-3 py-1 text-xs font-bold text-white shadow-xs"
            >
              Choose Award ({selectedDeskIndices.size})
            </button>
          </div>
        </div>
      )}

      {/* EDIT ROOM BAR (WHEN ACTIVE) */}
      {editLayoutMode && (
        <div className="sticky top-[51px] z-20 bg-blue-900 text-white px-4 py-2 shadow-md flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold">
            <LayoutGrid className="h-4 w-4 text-blue-300" />
            <span>Click any slot to place desks or clear aisles:</span>
          </div>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "single", label: "Single" },
                { id: "double", label: "Pair" },
                { id: "pod4", label: "4-Pod" },
                { id: "aisle", label: "Aisle" },
                { id: "clear", label: "Clear" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setLayoutTool(t.id)}
                className={`rounded px-2.5 py-1 text-xs font-bold transition-all ${
                  layoutTool === t.id ? "bg-white text-blue-950 font-extrabold" : "bg-blue-800 text-blue-100 hover:bg-blue-700"
                }`}
              >
                {t.label}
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

      {/* FRONT OF CLASSBOARD */}
      <div className="mx-auto max-w-xl py-2.5 w-full px-4">
        <div className="rounded border-2 border-dashed border-gray-300 bg-white/60 py-1 text-center text-[11px] font-bold tracking-widest text-gray-500 uppercase">
          Whiteboard / Front of Class
        </div>
      </div>

      {/* MAIN DESK GRID */}
      <main className="flex-1 overflow-auto p-4 sm:p-6">
        <div className="mx-auto max-w-7xl grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
          {slots.map((slot, index) => {
            if (slot.kind === "aisle") {
              return (
                <div
                  key={index}
                  onClick={() => handleDeskClick(index)}
                  className={`min-h-[105px] rounded border border-dashed transition-all flex items-center justify-center ${
                    editLayoutMode
                      ? "border-blue-400 bg-blue-50/20 hover:bg-blue-100/40 cursor-pointer"
                      : "border-transparent bg-transparent"
                  }`}
                >
                  {editLayoutMode && <span className="text-[10px] text-blue-400 font-bold">Aisle</span>}
                </div>
              );
            }

            if (slot.kind === "empty") {
              return (
                <div
                  key={index}
                  onClick={() => handleDeskClick(index)}
                  className={`min-h-[105px] rounded-lg border-2 border-dashed transition-all flex flex-col items-center justify-center p-2 text-center ${
                    editLayoutMode
                      ? "border-blue-400 bg-blue-50/30 hover:bg-blue-100/50 cursor-pointer"
                      : "border-gray-300 bg-white/40 hover:bg-white cursor-pointer"
                  }`}
                >
                  <span className="text-xs font-bold text-gray-400">Empty</span>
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
                className={`relative min-h-[105px] rounded-lg border p-2.5 shadow-2xs transition-all flex flex-col justify-between cursor-pointer select-none bg-white hover:shadow-sm ${
                  isSelected
                    ? "border-red-600 ring-2 ring-red-600 bg-red-50/10"
                    : isRandomPick
                    ? "border-amber-500 ring-2 ring-amber-500 bg-amber-50/20"
                    : isSwapFirst
                    ? "border-blue-500 ring-2 ring-blue-500 bg-blue-50/10"
                    : "border-gray-200 hover:border-gray-400"
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <PupilAvatar pupil={p} size="sm" />
                  <div className="text-right">
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                        p.behaviourScore >= 0
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {p.behaviourScore >= 0 ? `+${p.behaviourScore}` : p.behaviourScore}
                    </span>
                  </div>
                </div>

                <div className="my-1">
                  <div className="text-xs font-bold text-gray-900 leading-tight truncate">
                    {p.firstName} {p.lastName}
                  </div>
                  <div className="text-[10px] text-gray-500 mt-0.5 truncate">
                    {p.formGroup}
                  </div>
                </div>

                {/* Hide flags in projectorMode (Page 3 Seating Guide) */}
                {!projectorMode && (
                  <div className="flex flex-wrap items-center gap-1 text-[9px] font-bold">
                    {p.sen && <span className="rounded bg-amber-100 text-amber-800 px-1">SEN</span>}
                    {p.fsm && <span className="rounded bg-blue-100 text-blue-800 px-1">PP</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* MULTI-AWARD MODAL (CENTERED) */}
      {multiAwardPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-2xl rounded-xl bg-white border border-gray-300 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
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
                      className="flex items-center gap-2.5 p-2.5 rounded-lg border border-gray-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 transition-all text-left group"
                    >
                      <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-emerald-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-gray-900 group-hover:text-emerald-700 truncate">
                          {beh.label}
                        </div>
                        <div className="text-[10px] text-gray-500 font-semibold">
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
                      className="flex items-center gap-2.5 p-2.5 rounded-lg border border-gray-200 bg-white hover:bg-rose-50 hover:border-rose-300 transition-all text-left group"
                    >
                      <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-rose-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-gray-900 group-hover:text-rose-700 truncate">
                          {beh.label}
                        </div>
                        <div className="text-[10px] text-gray-500 font-semibold">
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
          <div className="w-full max-w-lg rounded-xl bg-white border border-gray-300 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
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
              <div className="text-xs font-semibold text-gray-800 bg-gray-50 p-3 rounded border border-gray-200">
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
                <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-1.5">
                  Note:
                </label>
                <textarea
                  rows={3}
                  value={incidentNote}
                  onChange={(e) => setIncidentNote(e.target.value)}
                  placeholder="Excellent work in lesson"
                  className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:ring-2 focus:ring-[#007bff] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-1.5">
                  Outcome:
                </label>
                <select
                  value={incidentOutcome}
                  onChange={(e) => setIncidentOutcome(e.target.value)}
                  className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:ring-2 focus:ring-[#007bff] focus:outline-hidden"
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
                <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-1.5">
                  Date & time:
                </label>
                <input
                  type="text"
                  value={incidentDateTime}
                  onChange={(e) => setIncidentDateTime(e.target.value)}
                  className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:ring-2 focus:ring-[#007bff] focus:outline-hidden"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-gray-200">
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
                  className="rounded bg-[#28a745] hover:bg-[#218838] px-4 py-2 text-xs font-bold text-white transition-colors shadow-xs"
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
        <div className="border-t border-gray-300 bg-white p-4 shadow-inner">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 mb-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
              <Users className="h-4 w-4 text-blue-600" />
              <span>Unseated Pupils ({unseatedPupils.length})</span>
            </div>
            <div className="flex items-center gap-2">
              {unseatedPupils.length > 0 && (
                <button
                  type="button"
                  onClick={handleAutoSeatAll}
                  className="rounded bg-blue-600 hover:bg-blue-700 px-3 py-1 text-xs font-bold text-white"
                >
                  Auto-Seat All
                </button>
              )}
              <button
                type="button"
                onClick={() => setUnseatedDrawerOpen(false)}
                className="rounded border border-gray-300 p-1 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {unseatedPupils.length === 0 ? (
            <div className="text-center py-3 text-xs text-gray-500 font-medium">
              All enrolled pupils are seated in this room.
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
                      toast.success(`Seated ${pupil.firstName}`);
                    } else {
                      toast.error("No empty desks. Click Room -> Edit Current Room to add desks.");
                    }
                  }}
                  className="flex items-center gap-2 rounded border border-gray-300 bg-gray-50 p-2 text-xs font-bold text-gray-800 hover:border-blue-500 transition-all"
                >
                  <PupilAvatar pupil={pupil} size="xs" />
                  <span>{pupil.firstName} {pupil.lastName}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* QUICK PUPIL SIDEBAR (AUTOMATICALLY DISMISSED WHEN NOTE MODAL OPENS) */}
      {quickPupil && !incidentDetailsOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[500px] md:w-[560px] bg-white border-l border-gray-300 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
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

          <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <PupilAvatar pupil={quickPupil} size="md" />
              <div>
                <div className="font-bold text-base text-gray-900">
                  {quickPupil.firstName} {quickPupil.lastName}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500 mt-0.5">
                  <span>Year {quickPupil.year}</span>
                  <span>·</span>
                  <span>{quickPupil.formGroup}</span>
                  <span>·</span>
                  <span className="font-semibold text-gray-700">
                    {quickPupil.attendancePercent}% attendance
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex flex-col items-center justify-center w-11 h-11 rounded-full border-2 border-emerald-500 bg-emerald-50 text-emerald-700 font-extrabold text-sm shadow-2xs">
                +{quickPupil.positivePoints}
              </div>
              <div className="flex flex-col items-center justify-center w-11 h-11 rounded-full border-2 border-rose-500 bg-rose-50 text-rose-700 font-extrabold text-sm shadow-2xs">
                -{quickPupil.negativePoints}
              </div>
            </div>
          </div>

          <div className="flex border-b border-gray-200 bg-gray-100 px-2 overflow-x-auto text-xs font-bold">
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
                    ? "border-blue-600 text-blue-600 font-extrabold"
                    : "border-transparent text-gray-500 hover:text-gray-900"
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
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-gray-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 transition-all text-left"
                  >
                    <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-gray-900 truncate">{beh.label}</div>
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
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-gray-200 bg-white hover:bg-rose-50 hover:border-rose-300 transition-all text-left"
                  >
                    <BehaviourIcon icon={beh.icon} className="h-5 w-5 text-rose-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-gray-900 truncate">{beh.label}</div>
                      <div className="text-[10px] text-rose-600 font-bold">{beh.points} point</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {sidebarTab === "other" && (
              <div className="space-y-3">
                <div className="rounded-lg border border-gray-200 bg-white p-3">
                  <div className="text-xs font-bold text-gray-800 mb-2">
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
                          className={`flex flex-col items-center gap-1 rounded p-2 text-center transition-all ${
                            wellbeingMood === m.val
                              ? "bg-blue-50 border border-blue-500 ring-1 ring-blue-500"
                              : "hover:bg-gray-100"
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
                  className="w-full rounded bg-orange-500 py-2 text-xs font-bold text-white hover:bg-orange-600 shadow-2xs"
                >
                  Save Wellbeing Check
                </button>
              </div>
            )}

            {sidebarTab === "safeguarding" && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-1">
                    Staff Member Logging:
                  </label>
                  <input
                    type="text"
                    value={safeguardingStaff}
                    onChange={(e) => setSafeguardingStaff(e.target.value)}
                    placeholder="e.g. Mr M White"
                    className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-1">
                    Concern Details:
                  </label>
                  <textarea
                    rows={3}
                    value={safeguardingReason}
                    onChange={(e) => setSafeguardingReason(e.target.value)}
                    placeholder="Describe pastoral or safeguarding observation..."
                    className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveSafeguarding}
                  className="w-full rounded bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-700 shadow-2xs"
                >
                  Log Safeguarding Incident
                </button>
              </div>
            )}

            {sidebarTab === "report" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-700">On-Report Targets</span>
                  <button
                    type="button"
                    onClick={() => setFullReportModalPupil(quickPupil)}
                    className="text-[11px] font-bold text-blue-600 underline"
                  >
                    View 5-Day Card
                  </button>
                </div>

                <div className="rounded border border-amber-200 bg-amber-50 p-3 space-y-1 text-xs">
                  <div className="font-bold text-gray-800">Target 1: Arrive equipped & on time</div>
                  <div className="font-bold text-gray-800">Target 2: Complete class tasks without disruption</div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-1">
                    Period Sign-Off:
                  </label>
                  <select
                    value={reportPeriod}
                    onChange={(e) => setReportPeriod(e.target.value as any)}
                    className="w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-xs"
                  >
                    <option value="Period 1">Period 1</option>
                    <option value="Period 2">Period 2</option>
                    <option value="Period 3">Period 3</option>
                    <option value="Period 4">Period 4</option>
                    <option value="Period 5">Period 5</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-1">
                    Lesson Comment:
                  </label>
                  <input
                    type="text"
                    value={reportFeedback}
                    onChange={(e) => setReportFeedback(e.target.value)}
                    className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSignOffReport}
                  className="w-full rounded bg-[#28a745] hover:bg-[#218838] py-2 text-xs font-bold text-white shadow-2xs"
                >
                  Sign Off Lesson On Report
                </button>
              </div>
            )}

            {sidebarTab === "notes" && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                  Recent Activity in {cls.name}
                </div>
                {pupilEventsInClass.length === 0 ? (
                  <div className="text-xs text-gray-500 text-center py-6">
                    No behaviour events logged for this pupil in {cls.name} yet.
                  </div>
                ) : (
                  pupilEventsInClass.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded border border-gray-200 bg-white p-2.5 text-xs flex items-start justify-between gap-2"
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
                          <span className="font-semibold text-gray-800">{ev.behaviourName}</span>
                        </div>
                        {ev.comment && (
                          <div className="text-gray-500 mt-0.5 text-[11px] italic">
                            "{ev.comment}"
                          </div>
                        )}
                        <div className="text-[10px] text-gray-400 mt-1">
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
                        className="text-gray-400 hover:text-rose-600 p-1"
                        title="Delete event"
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

      {/* MODALS */}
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
