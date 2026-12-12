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

type RoomPreset = "pairs" | "rows" | "horseshoe" | "groups";

export const Route = createFileRoute("/_authenticated/classes/$classId")({
  head: () => ({
    meta: [
      { title: "Seating Plan · Hargrave Secondary School ClassCharts" },
      {
        name: "description",
        content:
          "Interactive ClassCharts seating plan with drag-and-drop desks, pupil data, behaviour recording, and On-Report tracking.",
      },
      { property: "og:title", content: "Seating Plan · Hargrave Secondary School ClassCharts" },
      {
        property: "og:description",
        content:
          "Interactive ClassCharts seating plan with drag-and-drop desks, pupil data, behaviour recording, and On-Report tracking.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClassSeatingPlanPage,
});

function ClassSeatingPlanPage() {
  const { classId } = Route.useParams();
  const {
    classById,
    pupilById,
    behaviourTypes,
    notes,
    dataFields,
    getSeatingGrid,
    setSeatingGrid,
    awardBehaviour,
    addNote,
    updatePupilSeatMeta,
  } = useClassCharts();

  const cls = classById.get(classId);
  const slots = getSeatingGrid(classId);

  // Modals & Panels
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
  
  // Wellbeing state (17e12.jpg)
  const [sidebarMood, setSidebarMood] = useState<number | null>(null);
  const [sidebarMoodDescriptions, setSidebarMoodDescriptions] = useState({
    dismayed: "Dismayed",
    overwhelmed: "Overwhelmed",
    balanced: "Balanced",
    good: "Good",
    amazing: "Amazing",
  });
  const [sidebarTrackers, setSidebarTrackers] = useState([
    { id: "none", name: "No Tracker", teacher: true, parent: true, pupil: true, alerts: false },
    { id: "exam", name: "Exam pressure", teacher: true, parent: true, pupil: true, alerts: true },
    { id: "anxiety", name: "Anxiety", teacher: true, parent: true, pupil: true, alerts: true },
    { id: "anger", name: "Anger", teacher: true, parent: true, pupil: true, alerts: true },
    { id: "abuse", name: "Abuse", teacher: true, parent: true, pupil: true, alerts: true },
    { id: "tiredness", name: "Tiredness", teacher: true, parent: true, pupil: true, alerts: false },
    { id: "fitness", name: "Physical fitness", teacher: true, parent: true, pupil: true, alerts: false },
    { id: "appearance", name: "Physical appearance", teacher: true, parent: true, pupil: true, alerts: false },
  ]);
  const [sidebarSelectedTracker, setSidebarSelectedTracker] = useState("none");
  const [sidebarWellbeingNote, setSidebarWellbeingNote] = useState("");

  // Digital On-Report Card state
  const [reportPeriod, setReportPeriod] = useState("Period 4");
  const [reportRating, setReportRating] = useState<"achieved" | "partial" | "not_achieved">("achieved");
  const [reportFeedback, setReportFeedback] = useState("");
  const [reportPeriodsList, setReportPeriodsList] = useState([
    { period: "AM", status: "achieved", comment: "Arrived punctually with planner." },
    { period: "Period 1 (Maths)", status: "achieved", comment: "Great independent work." },
    { period: "Period 2 (English)", status: "partial", comment: "Needed two reminders to focus." },
    { period: "Period 3 (Science)", status: "achieved", comment: "Safe lab work." },
    { period: "Period 4 (Current)", status: "pending", comment: "In progress..." },
    { period: "Period 5", status: "pending", comment: "Not started" },
  ]);

  // Safeguarding state (Sean Abbey form)
  const [sidebarReporter, setSidebarReporter] = useState("Pastoral Lead");
  const [sidebarIncidentDate, setSidebarIncidentDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [sidebarConcerns, setSidebarConcerns] = useState<string[]>(["Antisocial behaviour"]);
  const [sidebarReason, setSidebarReason] = useState("");
  const [sidebarStaffAllegation, setSidebarStaffAllegation] = useState(false);

  // Notes & Q+A
  const [sidebarNoteText, setSidebarNoteText] = useState("");
  const [sidebarNoteCategory, setSidebarNoteCategory] = useState<
    "Pastoral" | "Safeguarding" | "SEN" | "Academic" | "Parent Contact"
  >("Pastoral");
  const [sidebarQaQ, setSidebarQaQ] = useState("");
  const [sidebarQaA, setSidebarQaA] = useState("");
  const [sidebarSaving, setSidebarSaving] = useState(false);

  // Modals
  const [detentionOpen, setDetentionOpen] = useState(false);
  const [detentionPupilIds, setDetentionPupilIds] = useState<string[]>([]);
  const [endClassReportOpen, setEndClassReportOpen] = useState(false);
  const [unseatedDrawerOpen, setUnseatedDrawerOpen] = useState(false);
  const [rearrangeOpen, setRearrangeOpen] = useState(false);
  const [pupilDataOpen, setPupilDataOpen] = useState(false);
  const [fullReportModalPupil, setFullReportModalPupil] = useState<any>(null);

  // Multi-award & Influence Modes
  const [multiMode, setMultiMode] = useState(false);
  const [selectedMulti, setSelectedMulti] = useState<Set<string>>(new Set());
  const [influenceMode, setInfluenceMode] = useState(false);
  const [focusPupilId, setFocusPupilId] = useState<string | null>(null);
  const [randomHighlightId, setRandomHighlightId] = useState<string | null>(null);

  // Visual Overlays & Display Toggles
  const [showPhotos, setShowPhotos] = useState(true);
  const [showDataBadges, setShowDataBadges] = useState(true);
  const [showScoreBadges, setShowScoreBadges] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [compactZoom, setCompactZoom] = useState(false);
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);
  const [editRoomMode, setEditRoomMode] = useState(false);

  const noteCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of notes) map.set(n.pupilId, (map.get(n.pupilId) ?? 0) + 1);
    return map;
  }, [notes]);

  const unseatedPupilIds = useMemo(() => {
    if (!cls) return [];
    const seated = new Set<string>();
    for (const slot of slots) {
      if (slot.kind === "pupil") seated.add(slot.pupilId);
    }
    return cls.pupilIds.filter((id) => !seated.has(id));
  }, [cls, slots]);

  if (!cls) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="cc-heading text-3xl">Class not found</h1>
        <Link to="/classes" className="cc-btn-green inline-block rounded px-4 py-2 text-sm">
          Back to Classes
        </Link>
      </div>
    );
  }

  const swapSlots = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    const next = slots.map((s) => ({ ...s }));
    const a = next[fromIdx];
    const b = next[toIdx];
    if (!a || !b) return;
    next[fromIdx] = b;
    next[toIdx] = a;
    setSeatingGrid(cls.id, next);
  };

  const handlePlaceUnseated = (pupilId: string) => {
    const emptyIdx = slots.findIndex((s) => s.kind === "empty");
    if (emptyIdx === -1) {
      toast.error("No empty desks available in this room!");
      return;
    }
    const next = slots.map((s) => ({ ...s }));
    next[emptyIdx] = { kind: "pupil", pupilId };
    setSeatingGrid(cls.id, next);
    const p = pupilById.get(pupilId);
    toast.success(`Seated ${p ? `${p.firstName} ${p.lastName}` : "pupil"} at desk #${emptyIdx + 1}`);
  };

  const handleSeatAllUnseated = () => {
    let emptyIdx = 0;
    const next = slots.map((s) => ({ ...s }));
    let placed = 0;
    for (const pId of unseatedPupilIds) {
      while (emptyIdx < next.length && next[emptyIdx]?.kind !== "empty") {
        emptyIdx++;
      }
      if (emptyIdx < next.length) {
        next[emptyIdx] = { kind: "pupil", pupilId: pId };
        placed++;
        emptyIdx++;
      } else {
        break;
      }
    }
    setSeatingGrid(cls.id, next);
    toast.success(`Placed ${placed} unseated pupil(s)`);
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
    const next = rearrangeSeatingByData(slots, pupilById, noteCounts, weights);
    setSeatingGrid(cls.id, next);
    toast.success("Seating plan rearranged by pupil data");
  };

  const handleOptimiseInfluences = () => {
    const res = optimiseSeatingForBehaviour(slots, cls.cols, pupilById);
    setSeatingGrid(cls.id, res.slots);
    toast.success(
      `Seating optimised for behaviour (${res.positivePairsCreated} positive pairs, ${res.negativePairsRemaining} conflict pairs remaining)`
    );
  };

  const handlePreset = (preset: RoomPreset) => {
    setSeatingGrid(cls.id, applyRoomPreset(cls.pupilIds, cls.rows, cls.cols, preset));
    toast.success(`Applied ${preset} room layout`);
  };

  const handlePupilCardClick = (pupilId: string) => {
    if (influenceMode) {
      setFocusPupilId((prev) => (prev === pupilId ? null : pupilId));
      return;
    }
    if (multiMode) {
      setSelectedMulti((prev) => {
        const next = new Set(prev);
        if (next.has(pupilId)) next.delete(pupilId);
        else next.add(pupilId);
        return next;
      });
      return;
    }
    setQuickPupilId(pupilId);
  };

  const seatedPupilIds = slots
    .filter((s): s is DeskSlot & { kind: "pupil" } => s.kind === "pupil")
    .map((s) => s.pupilId);

  const posBehaviours = behaviourTypes.filter((b) => b.polarity === "positive");
  const negBehaviours = behaviourTypes.filter((b) => b.polarity === "negative");
  const quickPupil = quickPupilId ? pupilById.get(quickPupilId) : null;

  return (
    <div className="min-h-screen flex flex-col bg-background relative pb-20">
      {/* Top ClassCharts Toolbar */}
      <header className="cc-topbar sticky top-0 z-30">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <Link to="/classes" title="Back to Classes">
              <ClassChartsEmblem size={30} />
            </Link>
            <h1 className="cc-heading text-2xl sm:text-3xl leading-none">{cls.code}</h1>
            <span className="hidden md:inline text-xs text-muted-foreground">
              {cls.teacher} · Room {cls.room}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded border border-border bg-cc-surface px-3 py-1.5 text-xs sm:text-sm font-medium text-foreground hover:bg-muted"
                >
                  Room <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="center">
                <DropdownMenuItem onClick={() => setEditRoomMode((v) => !v)}>
                  {editRoomMode ? "Done editing empty desks" : "Edit empty desks"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handlePreset("pairs")}>
                  Layout: Standard Pairs
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handlePreset("rows")}>
                  Layout: Exam Rows
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handlePreset("horseshoe")}>
                  Layout: Horseshoe
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handlePreset("groups")}>
                  Layout: Group Tables
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={() => {
                if (selectedMulti.size > 0) {
                  setDetentionPupilIds(Array.from(selectedMulti));
                } else if (quickPupilId) {
                  setDetentionPupilIds([quickPupilId]);
                } else {
                  setDetentionPupilIds(seatedPupilIds.slice(0, 1));
                }
                setDetentionOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-50 dark:bg-red-950/40 px-3 py-1.5 text-xs sm:text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-100"
            >
              <Gavel className="h-3.5 w-3.5" />
              <span>Detention</span>
            </button>

            <button
              type="button"
              onClick={() => setUnseatedDrawerOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded border border-border px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                unseatedPupilIds.length > 0
                  ? "bg-amber-100 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border-amber-400/50"
                  : "bg-cc-surface text-foreground hover:bg-muted"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Unseated ({unseatedPupilIds.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setEndClassReportOpen(true)}
              className="rounded border border-border bg-cc-surface px-3 py-1.5 text-xs sm:text-sm font-semibold text-foreground hover:bg-muted shadow-xs"
            >
              End class
            </button>
          </div>

          <div className="flex items-center gap-1 text-muted-foreground">
            <button
              type="button"
              onClick={() => setShowPhotos((v) => !v)}
              className={`rounded p-1.5 hover:bg-muted ${showPhotos ? "text-foreground" : ""}`}
              title="Toggle pupil photos"
            >
              <ImageIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowDataBadges((v) => !v)}
              className={`rounded p-1.5 hover:bg-muted ${showDataBadges ? "text-foreground" : ""}`}
              title="Toggle pupil badges (SEN, FSM, OR)"
            >
              {showDataBadges ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setShowScoreBadges((v) => !v)}
              className={`rounded p-1.5 hover:bg-muted ${showScoreBadges ? "text-cc-green font-bold" : ""}`}
              title="Toggle net behaviour score pill"
            >
              <Award className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded p-1.5 hover:bg-muted"
              title="Print seating plan"
            >
              <Printer className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setFlipped((v) => !v)}
              className={`rounded p-1.5 hover:bg-muted ${flipped ? "text-cc-blue bg-cc-blue-soft" : ""}`}
              title="Flip cards"
            >
              <RotateCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCompactZoom((v) => !v)}
              className={`rounded p-1.5 hover:bg-muted ${compactZoom ? "text-cc-blue" : ""}`}
              title="Toggle zoom"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sub-toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-2 text-xs">
          {influenceMode ? (
            <span className="text-muted-foreground">
              Click on a pupil to see how well they interact with others.
              {focusPupilId && (
                <strong className="ml-2 text-foreground">
                  Showing influences for {pupilById.get(focusPupilId)?.firstName}{" "}
                  {pupilById.get(focusPupilId)?.lastName}
                </strong>
              )}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMultiMode((v) => !v);
                  setSelectedMulti(new Set());
                }}
                className={`rounded px-3 py-1 font-bold transition-all ${
                  multiMode
                    ? "bg-red-600 text-white shadow-xs ring-2 ring-red-400"
                    : "border border-border bg-background text-foreground hover:bg-muted"
                }`}
              >
                {multiMode ? "Award multiple (Active)" : "Award multiple pupils"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setInfluenceMode((v) => !v);
                  setFocusPupilId(null);
                }}
                className={`rounded border border-border px-2.5 py-1 font-medium transition-colors ${
                  influenceMode
                    ? "bg-cc-navy text-primary-foreground font-bold"
                    : "bg-background text-foreground hover:bg-muted"
                }`}
              >
                Influences
              </button>

              <button
                type="button"
                onClick={handlePickRandom}
                className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1 text-foreground hover:bg-muted"
              >
                <Shuffle className="h-3 w-3" />
                Pick random
              </button>

              <button
                type="button"
                onClick={handleOptimiseInfluences}
                className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1 text-foreground hover:bg-muted"
              >
                <Sparkles className="h-3 w-3 text-cc-gold" />
                Optimise
              </button>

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
                onClick={() => setPupilDataOpen(true)}
                className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1 text-foreground hover:bg-muted"
              >
                <SlidersHorizontal className="h-3 w-3" />
                Pupil Data
              </button>
              >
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
              return (
                <div
                  key={idx}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragFromIdx !== null) {
                      swapSlots(dragFromIdx, idx);
                      setDragFromIdx(null);
                    }
                  }}
                  className="rounded-lg border-2 border-dashed border-border/40 bg-muted/20 min-h-[110px] flex items-center justify-center text-xs text-muted-foreground/50 transition-colors"
                >
                  Desk #{idx + 1}
                </div>
              );
            }

            const p = pupilById.get(slot.pupilId);
            if (!p) return null;

            const isMultiSelected = selectedMulti.has(p.id);
            const isRandomHighlighted = randomHighlightId === p.id;
            const netPoints = p.positivePoints - p.negativePoints;
            const isOnReport = p.fsm || p.sen || netPoints < 0;

            let influenceBorder = "";
            if (influenceMode && focusPupilId) {
              if (focusPupilId === p.id) {
                influenceBorder = "ring-4 ring-sky-500 shadow-lg scale-105";
              } else {
                const inf = getPairInfluence(focusPupilId, p.id);
                if (inf === "positive") influenceBorder = "border-2 border-emerald-500 bg-emerald-50/60";
                else if (inf === "negative") influenceBorder = "border-2 border-rose-500 bg-rose-50/60";
              }
            }

            return (
              <div
                key={idx}
                draggable
                onDragStart={() => setDragFromIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragFromIdx !== null) {
                    swapSlots(dragFromIdx, idx);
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
v>
                    )}

                    )}

                      <div className="w-6 h-6 rounded-full bg-amber-200 dark:bg-amber-800 flex items-center justify-center font-bold text-[10px]">
                        {p.firstName[0]}
                      </div>
                    )}

                      <div className="w-6 h-6 rounded-full bg-amber-200 dark:bg-amber-800 flex items-center justify-center font-bold text-[10px]">
                        {p.firstName[0]}
                      </div>
                    )}
                   ) : (
                      <div className="w-6 h-6 rounded-full bg-amber-200 dark:bg-amber-800 flex items-center justify-center font-bold text-[10px]">
                        {p.firstName[0]}
                      </div>
                    )}

                      <div className="w-6 h-6 rounded-full bg-amber-200 dark:bg-amber-800 flex items-center justify-center font-bold text-[10px]">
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

                  {showScoreBadges && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-black leading-none ${
                        netPoints >= 0
                          ? "bg-cc-green text-primary-foreground"
                          : "bg-cc-red text-primary-foreground"
                      }`}
                    >
                      {netPoints >= 0 ? `+${netPoints}` : netPoints}
                    </span>
                  )}
                </div>

                {/* Pupil Name */}
                <div className="font-bold text-xs text-foreground truncate">
                  {p.firstName} {p.lastName}
                </div>

                {/* Bottom badges: SEN, FSM, Target, OR (On-Report) */}
                {showDataBadges && (
                  <div className="flex flex-wrap items-center gap-1 mt-1 text-[9px] font-bold">
                    {p.sen && (
                      <span className="rounded bg-sky-200 dark:bg-sky-900 text-sky-800 dark:text-sky-200 px-1 py-0.2">
                        SEN
                      </span>
                    )}
                    {p.fsm && (
                      <span className="rounded bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 px-1 py-0.2">
                        FSM
                      </span>
                    )}
                    {isOnReport && (
                      <span className="rounded bg-amber-500 text-white px-1 py-0.2" title="On Report Card Active">
                        OR
                      </span>
                    )}
                    <span className="rounded bg-black/10 dark:bg-white/10 px-1 py-0.2 text-muted-foreground">
                      T{p.targetLevel || "6"}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* Floating Action Bar when Award Multiple is active */}
      {multiMode && (
        <aside className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-card border-2 border-red-600 rounded-full shadow-2xl px-5 py-2.5 flex items-center gap-3 animate-in slide-in-from-bottom duration-200">
          <span className="text-xs font-bold text-red-600">
            {selectedMulti.size} pupil{selectedMulti.size === 1 ? "" : "s"} selected
          </span>
          <button
            type="button"
            onClick={() => setSelectedMulti(new Set(seatedPupilIds))}
            className="text-xs font-semibold text-muted-foreground hover:text-foreground underline"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={() => setSelectedMulti(new Set())}
            className="text-xs font-semibold text-muted-foreground hover:text-foreground underline"
          >
            Select None
          </button>
          <button
            type="button"
            disabled={selectedMulti.size === 0}
            onClick={() => {
              if (selectedMulti.size === 0) return;
              setModalPupilIds(Array.from(selectedMulti));
            }}
            className="rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-4 py-1.5 transition-colors disabled:opacity-50"
          >
            Choose Award
          </button>
          <button
            type="button"
            onClick={() => {
              setMultiMode(false);
              setSelectedMulti(new Set());
            }}
            className="rounded-full bg-muted p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </aside>
      )}

      {/* SLIDE-OUT PUPIL PANEL (Exact ClassCharts Layout) */}
      {quickPupil && (
        <aside className="fixed top-0 right-0 h-full w-full sm:w-[500px] md:w-[560px] lg:w-[620px] bg-card border-l border-border shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-200">
          {/* Cyan ClassCharts Panel Top Bar */}
          <div className="bg-[#17a2b8] text-white px-4 py-2.5 flex items-center justify-between shadow-xs">
            <span className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Award className="h-4 w-4" /> ClassCharts Pupil Panel
            </span>
            <button
              type="button"
              onClick={() => {
                setQuickPupilId(null);
                setSidebarSelectedBehaviourId(null);
              }}
              className="text-white/80 hover:text-white rounded p-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Pupil Header Card */}
          <div className="border-b border-border bg-muted/20 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <PupilAvatar pupil={quickPupil} size="md" />
                <div>
                  <h3 className="font-bold text-base text-foreground leading-tight">
                    {quickPupil.firstName} {quickPupil.lastName}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                    <span className="rounded bg-cc-green text-white font-bold px-1.5 py-0.2 text-[11px]">
                      +{quickPupil.positivePoints}
                    </span>
                    <span className="rounded bg-cc-red text-white font-bold px-1.5 py-0.2 text-[11px]">
                      -{quickPupil.negativePoints}
                    </span>
                    <span>Year {quickPupil.year}</span>
                    <span>•</span>
                    <span>{quickPupil.form}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const order = ["none", "front", "back"] as const;
                    const next = order[(order.indexOf(quickPupil.seatingPref) + 1) % order.length]!;
                    updatePupilSeatMeta(quickPupil.id, { seatingPref: next });
                  }}
                  className="rounded border border-border bg-background px-2 py-1 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  <Pin className="h-3 w-3 inline mr-1 text-cc-gold" />
                  {quickPupil.seatingPref === "front" ? "Front" : quickPupil.seatingPref === "back" ? "Back" : "Pin"}
                </button>
                <Link
                  to="/pupils/$pupilId"
                  params={{ pupilId: quickPupil.id }}
                  className="rounded border border-border bg-background px-2.5 py-1 text-xs font-semibold text-primary hover:bg-muted"
                >
                  Profile
                </Link>
              </div>
            </div>

            {/* Badges metadata row */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px]">
              {quickPupil.sen && <span className="rounded bg-sky-100 text-sky-800 font-bold px-1.5 py-0.2">SEN</span>}
              {quickPupil.fsm && <span className="rounded bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2">FSM</span>}
              <span className="rounded bg-amber-100 text-amber-800 font-bold px-1.5 py-0.2">On-Report</span>
              <span className="rounded bg-muted px-1.5 py-0.2 font-medium">Target {quickPupil.targetLevel || "6"}</span>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2 overflow-x-auto text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("positive");
                  setSidebarSelectedBehaviourId(null);
                }}
                className={`rounded px-3 py-1 font-bold transition-all ${
                  sidebarTab === "positive"
                    ? "bg-[#28a745] text-white shadow-xs"
                    : "bg-background text-foreground hover:bg-muted"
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
                    : "bg-background text-foreground hover:bg-muted"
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
                    : "bg-background text-sky-700 hover:bg-sky-50"
                }`}
              >
                Wellbeing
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
                onClick={() => setSidebarTab("sen")}
                className={`px-2 py-0.5 rounded ${sidebarTab === "sen" ? "bg-primary text-primary-foreground" : "hover:text-foreground"}`}
              >
                SEN
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab("safeguarding")}
                className={`px-2 py-0.5 rounded ${sidebarTab === "safeguarding" ? "bg-amber-600 text-white font-bold" : "text-amber-700 hover:bg-amber-50"}`}
              >
                Safeguarding
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab("notes")}
                className={`px-2 py-0.5 rounded ${sidebarTab === "notes" ? "bg-primary text-primary-foreground" : "hover:text-foreground"}`}
              >
                Notes
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab("qa")}
                className={`px-2 py-0.5 rounded ${sidebarTab === "qa" ? "bg-primary text-primary-foreground" : "hover:text-foreground"}`}
              >
                Q+A
              </button>
            </div>
          </div>

          {/* Drawer Body Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* 1. POSITIVE / NEGATIVE BEHAVIOUR AWARDS */}
            {(sidebarTab === "positive" || sidebarTab === "negative") && (
              <div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(sidebarTab === "positive" ? posBehaviours : negBehaviours).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      disabled={sidebarSaving}
                      onClick={async () => {
                        setSidebarSaving(true);
                        try {
                          await awardBehaviour({
                            pupilIds: [quickPupil.id],
                            behaviourId: b.id,
                            classId: cls.id,
                          });
                          toast.success(`${b.label} awarded to ${quickPupil.firstName}`);
                          setQuickPupilId(null);
                        } finally {
                          setSidebarSaving(false);
                        }
                      }}
                      className={`flex flex-col items-center justify-between rounded-lg border p-2.5 text-center transition-all hover:scale-[1.02] ${
                        b.polarity === "positive"
                          ? "border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100"
                          : "border-rose-200 bg-rose-50/50 hover:bg-rose-100"
                      }`}
                    >
                      <BehaviourIcon
                        icon={b.icon}
                        className={`h-5 w-5 mb-1 ${b.polarity === "positive" ? "text-cc-green" : "text-cc-red"}`}
                      />
                      <span className="text-xs font-semibold text-foreground line-clamp-2">{b.label}</span>
                      <span
                        className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-black text-white ${
                          b.polarity === "positive" ? "bg-cc-green" : "bg-cc-red"
                        }`}
                      >
                        {b.polarity === "positive" ? `+${b.points}` : `-${b.points}`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 2. ON-REPORT CARD TAB (From Guidance PDF) */}
            {sidebarTab === "report" && (
              <div className="space-y-4 animate-in fade-in">
                <div className="rounded-lg border border-amber-300 bg-amber-50/80 p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-900 uppercase flex items-center gap-1.5">
                      <ClipboardList className="h-4 w-4 text-amber-600" /> Active On-Report Card
                    </span>
                    <button
                      type="button"
                      onClick={() => setFullReportModalPupil(quickPupil)}
                      className="text-[11px] font-bold text-amber-800 underline hover:text-amber-950"
                    >
                      Open 5-Day Card
                    </button>
                  </div>
                  <div className="text-xs font-medium text-amber-950 bg-white/70 p-2 rounded border border-amber-200">
                    <p className="font-bold">Target Focus:</p>
                    <p>1. Settle to starter task in silence within 2 minutes.</p>
                    <p>2. Full equipment out at the start of every lesson.</p>
                    <p>3. Follow teacher instructions without arguing.</p>
                  </div>
                </div>

                <div className="rounded-lg border border-border p-3 space-y-3 bg-card">
                  <h4 className="text-xs font-bold text-foreground">Sign Off Current Lesson</h4>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Period</label>
                      <select
                        value={reportPeriod}
                        onChange={(e) => setReportPeriod(e.target.value)}
                        className="mt-1 w-full h-8 rounded border border-input bg-background px-2 text-xs"
                      >
                        <option value="Period 1">Period 1</option>
                        <option value="Period 2">Period 2</option>
                        <option value="Period 3">Period 3</option>
                        <option value="Period 4">Period 4 ({cls.code})</option>
                        <option value="Period 5">Period 5</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">Target Met?</label>
                      <div className="mt-1 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setReportRating("achieved")}
                          className={`flex-1 py-1 rounded text-[11px] font-bold ${
                            reportRating === "achieved"
                              ? "bg-cc-green text-white"
                              : "bg-muted text-foreground hover:bg-muted/80"
                          }`}
                        >
                          ✓ Met
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportRating("partial")}
                          className={`flex-1 py-1 rounded text-[11px] font-bold ${
                            reportRating === "partial"
                              ? "bg-cc-gold text-white"
                              : "bg-muted text-foreground hover:bg-muted/80"
                          }`}
                        >
                          ~ Part
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportRating("not_achieved")}
                          className={`flex-1 py-1 rounded text-[11px] font-bold ${
                            reportRating === "not_achieved"
                              ? "bg-cc-red text-white"
                              : "bg-muted text-foreground hover:bg-muted/80"
                          }`}
                        >
                          ✕ Not
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-muted-foreground">Teacher Comment</label>
                    <input
                      type="text"
                      placeholder="e.g. Excellent focus during group exercise..."
                      value={reportFeedback}
                      onChange={(e) => setReportFeedback(e.target.value)}
                      className="mt-1 w-full h-8 rounded border border-input bg-background px-2.5 text-xs"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      const ratingText =
                        reportRating === "achieved"
                          ? "✓ Achieved"
                          : reportRating === "partial"
                          ? "~ Partially Achieved"
                          : "✕ Not Achieved";
                      const content = `[On-Report Sign-off] ${reportPeriod} (${cls.code}): ${ratingText}. Feedback: ${
                        reportFeedback.trim() || "Target reviewed in lesson."
                      }`;
                      await addNote(quickPupil.id, content, "Pastoral");
                      toast.success(`On-Report signed off for ${quickPupil.firstName}`, {
                        description: `${reportPeriod}: ${ratingText}`,
                      });
                      setReportFeedback("");
                    }}
                    className="w-full h-8 rounded bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition-colors"
                  >
                    Save Lesson Target Sign-off
                  </button>
                </div>

                {/* Today's period schedule */}
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">Today's Periods</span>
                  <div className="overflow-hidden rounded border border-border">
                    <table className="w-full text-xs">
                      <thead className="bg-muted text-[10px] uppercase text-muted-foreground">
                        <tr>
                          <th className="p-2 text-left">Period</th>
                          <th className="p-2 text-center">Status</th>
                          <th className="p-2 text-left">Feedback</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {reportPeriodsList.map((row, idx) => (
                          <tr key={idx} className="hover:bg-muted/30">
                            <td className="p-2 font-bold">{row.period}</td>
                            <td className="p-2 text-center">
                              {row.status === "achieved" && (
                                <span className="rounded-full bg-cc-green text-white px-2 py-0.5 text-[10px] font-bold">
                                  ✓ Achieved
                                </span>
                              )}
                              {row.status === "partial" && (
                                <span className="rounded-full bg-cc-gold text-white px-2 py-0.5 text-[10px] font-bold">
                                  ~ Partial
                                </span>
                              )}
                              {row.status === "pending" && (
                                <span className="text-muted-foreground text-[10px]">Pending</span>
                              )}
                            </td>
                            <td className="p-2 text-muted-foreground truncate max-w-[150px]">{row.comment}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 3. WELLBEING TAB */}
            {sidebarTab === "wellbeing" && (
              <div className="space-y-5 animate-in fade-in">
                <div>
                  <h4 className="text-xs font-bold text-center text-foreground mb-3">
                    How is this pupil feeling?
                  </h4>
                  <div className="grid grid-cols-5 gap-2 text-center">
                    <button
                      type="button"
                      onClick={() => setSidebarMood(-2)}
                      className={`flex flex-col items-center p-2 rounded-xl border ${
                        sidebarMood === -2 ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500" : "border-border"
                      }`}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white mb-1 shadow">
                        <Frown className="h-6 w-6" />
                      </div>
                      <span className="text-xs font-bold text-indigo-900">-2</span>
                      <span className="text-[10px] text-muted-foreground truncate w-full">Dismayed</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSidebarMood(-1)}
                      className={`flex flex-col items-center p-2 rounded-xl border ${
                        sidebarMood === -1 ? "border-sky-500 bg-sky-50 ring-2 ring-sky-400" : "border-border"
                      }`}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-500 text-white mb-1 shadow">
                        <Meh className="h-6 w-6 rotate-180" />
                      </div>
                      <span className="text-xs font-bold text-sky-900">-1</span>
                      <span className="text-[10px] text-muted-foreground truncate w-full">Overwhelmed</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSidebarMood(0)}
                      className={`flex flex-col items-center p-2 rounded-xl border ${
                        sidebarMood === 0 ? "border-slate-500 bg-slate-50 ring-2 ring-slate-400" : "border-border"
                      }`}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-400 text-white mb-1 shadow">
                        <Meh className="h-6 w-6" />
                      </div>
                      <span className="text-xs font-bold text-slate-800">0</span>
                      <span className="text-[10px] text-muted-foreground truncate w-full">Balanced</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSidebarMood(1)}
                      className={`flex flex-col items-center p-2 rounded-xl border ${
                        sidebarMood === 1 ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-400" : "border-border"
                      }`}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-white mb-1 shadow">
                        <Smile className="h-6 w-6" />
                      </div>
                      <span className="text-xs font-bold text-emerald-900">+1</span>
                      <span className="text-[10px] text-muted-foreground truncate w-full">Good</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSidebarMood(2)}
                      className={`flex flex-col items-center p-2 rounded-xl border ${
                        sidebarMood === 2 ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400" : "border-border"
                      }`}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500 text-white mb-1 shadow">
                        <Smile className="h-6 w-6" />
                      </div>
                      <span className="text-xs font-bold text-amber-900">+2</span>
                      <span className="text-[10px] text-muted-foreground truncate w-full">Amazing</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Wellbeing Note</label>
                  <input
                    type="text"
                    placeholder="Enter discussion context or observations..."
                    value={sidebarWellbeingNote}
                    onChange={(e) => setSidebarWellbeingNote(e.target.value)}
                    className="w-full h-8 rounded border border-input bg-background px-3 text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const moodLabel =
                      sidebarMood === -2
                        ? "Dismayed (-2)"
                        : sidebarMood === -1
                        ? "Overwhelmed (-1)"
                        : sidebarMood === 0
                        ? "Balanced (0)"
                        : sidebarMood === 1
                        ? "Good (+1)"
                        : sidebarMood === 2
                        ? "Amazing (+2)"
                        : "Unspecified";
                    const note = `[Wellbeing Check-in] Mood: ${moodLabel}.${
                      sidebarWellbeingNote.trim() ? " Note: " + sidebarWellbeingNote.trim() : ""
                    }`;
                    await addNote(quickPupil.id, note, "Pastoral");
                    toast.success(`Wellbeing logged for ${quickPupil.firstName}: ${moodLabel}`);
                    setSidebarWellbeingNote("");
                    setSidebarMood(null);
                  }}
                  className="w-full h-8 rounded bg-[#ff9800] hover:bg-[#e68900] text-white font-bold text-xs transition-colors"
                >
                  Save Wellbeing Check-in
                </button>
              </div>
            )}

            {/* 4. SAFEGUARDING TAB */}
            {sidebarTab === "safeguarding" && (
              <div className="space-y-3 animate-in fade-in">
                <div className="rounded border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
                  <strong>Confidential Concern Log</strong>: Entries are visible exclusively to Pastoral Leads &amp; DSLs.
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground">Reason for Concern *</label>
                  <textarea
                    rows={4}
                    value={sidebarReason}
                    onChange={(e) => setSidebarReason(e.target.value)}
                    placeholder="Provide factual, objective details of your concern..."
                    className="mt-1 w-full rounded border border-input bg-background p-2 text-xs resize-none"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sidebarStaffAllegation}
                    onChange={(e) => setSidebarStaffAllegation(e.target.checked)}
                    className="rounded border-input text-red-600 focus:ring-red-500"
                  />
                  <span>Is there an allegation against a member of staff?</span>
                </label>

                <button
                  type="button"
                  disabled={!sidebarReason.trim()}
                  onClick={async () => {
                    const content = `[SAFEGUARDING CONCERN] Reported by Pastoral Staff | Concern: ${sidebarReason.trim()}${
                      sidebarStaffAllegation ? " [STAFF ALLEGATION INVOLVED]" : ""
                    }`;
                    await addNote(quickPupil.id, content, "Safeguarding");
                    toast.warning("Safeguarding concern logged securely to confidential register");
                    setSidebarReason("");
                    setSidebarStaffAllegation(false);
                  }}
                  className="w-full h-8 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-colors disabled:opacity-50"
                >
                  Log Safeguarding Concern
                </button>
              </div>
            )}

            {/* 5. NOTES TAB */}
            {sidebarTab === "notes" && (
              <div className="space-y-3 animate-in fade-in">
                <div>
                  <label className="text-xs font-semibold text-foreground">Add Pastoral Note</label>
                  <textarea
                    rows={3}
                    value={sidebarNoteText}
                    onChange={(e) => setSidebarNoteText(e.target.value)}
                    placeholder="Enter pastoral observations or parent contact notes..."
                    className="mt-1 w-full rounded border border-input bg-background p-2 text-xs resize-none"
                  />
                  <div className="flex justify-end mt-1">
                    <button
                      type="button"
                      disabled={!sidebarNoteText.trim()}
                      onClick={async () => {
                        await addNote(quickPupil.id, sidebarNoteText.trim(), "Pastoral");
                        setSidebarNoteText("");
                        toast.success("Note saved to pupil profile");
                      }}
                      className="rounded bg-primary text-primary-foreground px-3 py-1 text-xs font-bold disabled:opacity-50"
                    >
                      Save Note
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-border">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">Recent Pupil Notes</span>
                  {notes
                    .filter((n) => n.pupilId === quickPupil.id)
                    .slice(0, 4)
                    .map((n) => (
                      <div key={n.id} className="rounded border bg-card p-2 text-xs space-y-0.5">
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                          <span className="font-bold text-foreground">{n.author}</span>
                          <span>{new Date(n.timestamp).toLocaleDateString("en-GB")}</span>
                        </div>
                        <p className="text-foreground">{n.text}</p>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* 6. SEN TAB */}
            {sidebarTab === "sen" && (
              <div className="space-y-3 text-xs animate-in fade-in">
                <div className="rounded border bg-muted/20 p-3 space-y-1">
                  <span className="font-bold text-foreground">SEN Status:</span>
                  <p className="text-muted-foreground">{quickPupil.sen ? "SEN Support Plan Active" : "No active SEN plan"}</p>
                </div>
                <div className="rounded border bg-card p-3 space-y-1">
                  <span className="font-bold text-foreground">Recommended Classroom Strategies:</span>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>Chunk multi-step instructions into clear bullet points.</li>
                    <li>Provide visual prompts and visual timetable on desk.</li>
                    <li>Allow 5 seconds processing time before expecting answers.</li>
                  </ul>
                </div>
              </div>
            )}

            {/* 7. Q+A TAB */}
            {sidebarTab === "qa" && (
              <div className="space-y-3 animate-in fade-in text-xs">
                <div>
                  <label className="font-semibold text-foreground">Question Asked</label>
                  <input
                    type="text"
                    value={sidebarQaQ}
                    onChange={(e) => setSidebarQaQ(e.target.value)}
                    placeholder="e.g. Can you explain photosynthesis?"
                    className="mt-1 w-full h-8 rounded border border-input bg-background px-2.5"
                  />
                </div>
                <div>
                  <label className="font-semibold text-foreground">Pupil's Response</label>
                  <input
                    type="text"
                    value={sidebarQaA}
                    onChange={(e) => setSidebarQaA(e.target.value)}
                    placeholder="e.g. Demonstrated secure recall of chemical equation."
                    className="mt-1 w-full h-8 rounded border border-input bg-background px-2.5"
                  />
                </div>
                <button
                  type="button"
                  disabled={!sidebarQaQ.trim()}
                  onClick={async () => {
                    await addNote(
                      quickPupil.id,
                      `[Classroom Q&A] Q: ${sidebarQaQ.trim()} | A: ${sidebarQaA.trim() || "No response recorded"}`,
                      "Academic"
                    );
                    setSidebarQaQ("");
                    setSidebarQaA("");
                    toast.success("Q&A response logged");
                  }}
                  className="w-full h-8 rounded bg-primary text-primary-foreground font-bold disabled:opacity-50"
                >
                  Log Q&amp;A
                </button>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* UNSEATED PUPILS DRAWER */}
      {unseatedDrawerOpen && (
        <aside className="fixed top-0 right-0 h-full w-80 bg-card border-l border-border shadow-2xl z-50 flex flex-col p-4 animate-in slide-in-from-right duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <div>
              <h3 className="text-sm font-bold text-foreground">Unseated Pupils ({unseatedPupilIds.length})</h3>
              <p className="text-[11px] text-muted-foreground">Click Place to assign to the first available desk</p>
            </div>
            <button
              type="button"
              onClick={() => setUnseatedDrawerOpen(false)}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="pt-3 pb-2">
            <button
              type="button"
              disabled={unseatedPupilIds.length === 0}
              onClick={handleSeatAllUnseated}
              className="w-full rounded bg-cc-green hover:bg-cc-green/90 text-white font-bold text-xs py-2 disabled:opacity-50"
            >
              Auto-Seat All Remaining Pupils
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pt-2">
            {unseatedPupilIds.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">All pupils in this class are seated.</p>
            ) : (
              unseatedPupilIds.map((id) => {
                const p = pupilById.get(id);
                if (!p) return null;
                return (
                  <div key={id} className="flex items-center justify-between rounded border border-border p-2 bg-muted/20">
                    <div className="flex items-center gap-2">
                      <PupilAvatar pupil={p} size="sm" />
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          {p.firstName} {p.lastName}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {p.form} · Net: {p.positivePoints - p.negativePoints}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePlaceUnseated(p.id)}
                      className="rounded bg-cc-blue px-2.5 py-1 text-[11px] font-bold text-primary-foreground hover:bg-cc-blue/90"
                    >
                      Place
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* FULL BEHAVIOUR AWARD MODAL */}
      <BehaviourAwardModal
        open={modalPupilIds.length > 0}
        onOpenChange={(open: boolean) => {
          if (!open) {
            setModalPupilIds([]);
            setSelectedMulti(new Set());
            setMultiMode(false);
          }
        }}
        pupilIds={modalPupilIds}
        classId={cls.id}
      />

      {/* DEDICATED DETENTION MODAL */}
      <DetentionDialog
        open={detentionOpen}
        onOpenChange={setDetentionOpen}
        pupilIds={detentionPupilIds}
      />

      {/* END CLASS DUAL-AXIS SUMMARY REPORT MODAL */}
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
