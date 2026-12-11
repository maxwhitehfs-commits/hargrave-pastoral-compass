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
import type { DeskSlot, RoomPreset } from "@/types/classcharts";

export const Route = createFileRoute("/_authenticated/classes/$classId")({
  head: () => ({
    meta: [
      { title: "Seating Plan · Hargrave Secondary School ClassCharts" },
      {
        name: "description",
        content:
          "Interactive ClassCharts seating plan with drag-and-drop desks, pupil data, behaviour recording, and AI influences.",
      },
      { property: "og:title", content: "Seating Plan · Hargrave Secondary School ClassCharts" },
      {
        property: "og:description",
        content:
          "Interactive ClassCharts seating plan with drag-and-drop desks, pupil data, behaviour recording, and AI influences.",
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

  // Authentic ClassCharts Pupil Sidebar State (from 17e12.jpg & i1XzqzkMRmAKlR28Z5ft-m62xB_ayX6gAw.png)
  const [sidebarTab, setSidebarTab] = useState<
    "positive" | "negative" | "wellbeing" | "sen" | "safeguarding" | "notes" | "qa"
  >("positive");
  const [sidebarSelectedBehaviourId, setSidebarSelectedBehaviourId] = useState<string | null>(null);
  const [sidebarComment, setSidebarComment] = useState("");
  const [sidebarOutcome, setSidebarOutcome] = useState("Discussed with Pupil");
  const [sidebarReferOpen, setSidebarReferOpen] = useState(false);
  const [sidebarReferColleague, setSidebarReferColleague] = useState("Pastoral Lead");
  const [sidebarReferPriority, setSidebarReferPriority] = useState("Standard");
  const [sidebarDateOpen, setSidebarDateOpen] = useState(false);
  const [sidebarCustomDate, setSidebarCustomDate] = useState(() => new Date().toISOString().slice(0, 16));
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
  const [sidebarReporter, setSidebarReporter] = useState("Pastoral Lead");
  const [sidebarIncidentDate, setSidebarIncidentDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [sidebarConcerns, setSidebarConcerns] = useState<string[]>(["Antisocial behaviour"]);
  const [sidebarReason, setSidebarReason] = useState("");
  const [sidebarStaffAllegation, setSidebarStaffAllegation] = useState(false);
  const [sidebarNoteText, setSidebarNoteText] = useState("");
  const [sidebarNoteCategory, setSidebarNoteCategory] = useState<
    "Pastoral" | "Safeguarding" | "SEN" | "Academic" | "Parent Contact"
  >("Pastoral");
  const [sidebarQaQ, setSidebarQaQ] = useState("");
  const [sidebarQaA, setSidebarQaA] = useState("");
  const [sidebarSaving, setSidebarSaving] = useState(false);

  const [detentionOpen, setDetentionOpen] = useState(false);
  const [detentionPupilIds, setDetentionPupilIds] = useState<string[]>([]);
  const [endClassReportOpen, setEndClassReportOpen] = useState(false);
  const [unseatedDrawerOpen, setUnseatedDrawerOpen] = useState(false);
  const [rearrangeOpen, setRearrangeOpen] = useState(false);
  const [pupilDataOpen, setPupilDataOpen] = useState(false);

  // Classroom Multi-award & Influence Modes
  const [multiMode, setMultiMode] = useState(false);
  const [selectedMulti, setSelectedMulti] = useState<Set<string>>(new Set());
  const [influenceMode, setInfluenceMode] = useState(false);
  const [focusPupilId, setFocusPupilId] = useState<string | null>(null);
  const [randomHighlightId, setRandomHighlightId] = useState<string | null>(null);

  // Visual Overlays & Display Toggles
  const [showPhotos, setShowPhotos] = useState(true);
  const [showDataBadges, setShowDataBadges] = useState(true);
  const [showScoreBadges, setShowScoreBadges] = useState(true);
  const [showOnReportBadges, setShowOnReportBadges] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [compactZoom, setCompactZoom] = useState(false);
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);
  const [editRoomMode, setEditRoomMode] = useState(false);

  const noteCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of notes) map.set(n.pupilId, (map.get(n.pupilId) ?? 0) + 1);
    return map;
  }, [notes]);

  const visibleSet = useMemo(() => {
    const s = new Set<string>();
    for (const f of dataFields) {
      if (flipped ? f.flip || f.visible : f.visible) s.add(f.key);
    }
    return s;
  }, [dataFields, flipped]);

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
    if (seated.length === 0) return;
    const chosen = seated[Math.floor(Math.random() * seated.length)]!;
    if (chosen.kind === "pupil") {
      setRandomHighlightId(chosen.pupilId);
      const p = pupilById.get(chosen.pupilId);
      toast(`Random pupil: ${p ? `${p.firstName} ${p.lastName}` : chosen.pupilId}`);
    }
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
              title="Issue a detention directly to selected or single pupil"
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

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded border border-border bg-cc-surface px-3 py-1.5 text-xs sm:text-sm font-medium text-foreground hover:bg-muted"
                >
                  Report <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="center">
                <DropdownMenuItem onClick={() => setEndClassReportOpen(true)}>
                  Class Behaviour Summary Chart
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/analytics">Class &amp; Whole-School Analytics</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/activity">Live Activity Feed</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={() => setEndClassReportOpen(true)}
              className="rounded border border-border bg-cc-surface px-3 py-1.5 text-xs sm:text-sm font-semibold text-foreground hover:bg-muted shadow-xs"
              title="End class and review pupil behaviour summary"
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
              aria-label="Toggle pupil photos"
            >
              <ImageIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowDataBadges((v) => !v)}
              className={`rounded p-1.5 hover:bg-muted ${showDataBadges ? "text-foreground" : ""}`}
              title="Show or hide pupil data badges (SEN, FSM, EAL)"
              aria-label="Show or hide pupil data badges"
            >
              {showDataBadges ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setShowScoreBadges((v) => !v)}
              className={`rounded p-1.5 hover:bg-muted ${showScoreBadges ? "text-cc-green font-bold" : ""}`}
              title="Toggle behaviour net score pills"
              aria-label="Toggle behaviour score pills"
            >
              <Award className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded p-1.5 hover:bg-muted"
              title="Print seating plan"
              aria-label="Print seating plan"
            >
              <Printer className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setFlipped((v) => !v)}
              className={`rounded p-1.5 hover:bg-muted ${flipped ? "text-cc-blue bg-cc-blue-soft" : ""}`}
              title="Flip pupil cards to show secondary data"
              aria-label="Flip pupil cards"
            >
              <RotateCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCompactZoom((v) => !v)}
              className={`rounded p-1.5 hover:bg-muted ${compactZoom ? "text-cc-blue" : ""}`}
              title="Toggle zoom"
              aria-label="Toggle zoom"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sub-toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-2 text-xs">
          {influenceMode ? (
            <>
              <span className="text-muted-foreground">
                Click on a pupil to see how well they interact with others.
                {focusPupilId && (
                  <strong className="ml-2 text-foreground">
                    Showing influences for {pupilById.get(focusPupilId)?.firstName}{" "}
                    {pupilById.get(focusPupilId)?.lastName}
                  </strong>
                )}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleOptimiseInfluences}
                  className="inline-flex items-center gap-1.5 font-semibold text-cc-blue hover:underline"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Optimise seating
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInfluenceMode(false);
                    setFocusPupilId(null);
                  }}
                  className="inline-flex items-center gap-1 font-medium text-cc-red hover:underline"
                >
                  <XCircle className="h-3.5 w-3.5" /> Cancel
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setMultiMode((v) => !v);
                  setSelectedMulti(new Set());
                  setQuickPupilId(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 transition-all ${
                  multiMode
                    ? "bg-red-600 text-white font-bold shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                <span>Award multiple pupils</span>
              </button>
              <button
                type="button"
                onClick={handlePickRandom}
                className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <UserCheck className="h-3.5 w-3.5" /> Random pupil
              </button>
              <button
                type="button"
                onClick={() => setRearrangeOpen(true)}
                className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <Shuffle className="h-3.5 w-3.5" /> Rearrange pupils
              </button>
              <button
                type="button"
                onClick={() => setPupilDataOpen(true)}
                className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <BarChart2 className="h-3.5 w-3.5" /> Pupil data
              </button>
              <button
                type="button"
                onClick={() => {
                  setInfluenceMode(true);
                  setMultiMode(false);
                  const firstPupil = slots.find((s) => s.kind === "pupil");
                  if (firstPupil?.kind === "pupil") setFocusPupilId(firstPupil.pupilId);
                }}
                className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" /> Influences
                <sup className="text-[9px] font-bold text-cc-blue">AI</sup>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Seating Plan Canvas */}
      <main className="flex-1 overflow-x-auto p-4 sm:p-6">
        <div className="mx-auto max-w-[1360px]">
          <div className="mb-3 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>
              {multiMode
                ? "Click desks to select multiple pupils, then press Choose Award."
                : "Click any pupil card for ClassCharts panel, or drag & drop to swap seats."}
            </span>
            {editRoomMode && (
              <span className="font-semibold text-cc-orange">
                Room Edit Mode: click any empty desk to toggle aisle/desk
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-y-3 gap-x-2">
            {slots.map((slot, idx) => {
              const isPairEnd = idx % 2 === 1 && idx % 8 !== 7;
              const pairMargin = isPairEnd ? "lg:mr-2.5" : "";

              if (slot.kind !== "pupil") {
                const isAisle = slot.kind === "aisle";
                return (
                  <div
                    key={`empty-${idx}`}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragFromIdx !== null) swapSlots(dragFromIdx, idx);
                      setDragFromIdx(null);
                    }}
                    onClick={() => {
                      if (!editRoomMode) return;
                      const next = slots.map((s) => ({ ...s }));
                      next[idx] = isAisle ? { kind: "empty" } : { kind: "aisle" };
                      setSeatingGrid(cls.id, next);
                    }}
                    className={`rounded-md min-h-28 transition-colors ${pairMargin} ${
                      isAisle
                        ? "border border-dashed border-border/50 bg-transparent"
                        : "bg-amber-100/70 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-800"
                    } ${editRoomMode ? "cursor-pointer hover:opacity-80" : ""}`}
                    title={isAisle ? "Aisle" : "Empty desk (drop a pupil here)"}
                  />
                );
              }

              const pupil = pupilById.get(slot.pupilId);
              if (!pupil) return null;

              const score = pupil.positivePoints - pupil.negativePoints;
              const isMultiSelected = selectedMulti.has(pupil.id);
              const isRandom = randomHighlightId === pupil.id;
              const hasNotes = (noteCounts.get(pupil.id) ?? 0) > 0;
              const isQuickActive = quickPupilId === pupil.id;

              let influenceBg = "";
              if (influenceMode && focusPupilId) {
                if (focusPupilId === pupil.id) {
                  influenceBg = "bg-cc-blue-soft border-cc-blue ring-2 ring-cc-blue";
                } else {
                  const rel = getPairInfluence(focusPupilId, pupil.id);
                  if (rel === "positive") influenceBg = "bg-cc-green-soft border-cc-green";
                  else if (rel === "negative") influenceBg = "bg-cc-red-soft/85 border-cc-red";
                  else influenceBg = "bg-cc-yellow-soft border-cc-gold";
                }
              }

              const multiBorderClass = isMultiSelected
                ? "ring-4 ring-red-600 border-red-600 bg-red-50/40 dark:bg-red-950/40 shadow-md scale-[1.02]"
                : "";

              return (
                <div
                  key={pupil.id}
                  draggable={!influenceMode && !multiMode}
                  onDragStart={() => setDragFromIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragFromIdx !== null) swapSlots(dragFromIdx, idx);
                    setDragFromIdx(null);
                  }}
                  onClick={() => handlePupilCardClick(pupil.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handlePupilCardClick(pupil.id);
                    }
                  }}
                  className={`cc-desk-card relative flex flex-col justify-between cursor-pointer select-none overflow-hidden transition-all duration-150 ${pairMargin} ${
                    compactZoom ? "p-1.5 min-h-24" : "p-2 min-h-32"
                  } ${influenceBg} ${multiBorderClass} ${
                    isQuickActive && !multiMode ? "ring-2 ring-cc-blue border-cc-blue shadow-lg" : ""
                  } ${isRandom ? "ring-2 ring-cc-orange border-cc-orange" : ""}`}
                >
                  {multiMode && (
                    <div
                      className={`absolute top-1.5 right-1.5 h-4 w-4 rounded-full flex items-center justify-center text-[10px] z-10 font-bold transition-all ${
                        isMultiSelected
                          ? "bg-red-600 text-white shadow-xs"
                          : "border-2 border-muted-foreground/50 bg-background"
                      }`}
                    >
                      {isMultiSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-1">
                    {showPhotos ? (
                      <PupilAvatar pupil={pupil} size={compactZoom ? "sm" : "md"} />
                    ) : (
                      <div className="h-7" />
                    )}
                    {showScoreBadges && (
                      <span
                        className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-xs font-bold text-primary-foreground shadow-xs ${
                          score >= 0 ? "bg-cc-green" : "bg-cc-red"
                        }`}
                        title={`Net behaviour score: ${score}`}
                      >
                        {score}
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 leading-tight">
                    <div className="flex items-center gap-1">
                      <p className="text-xs font-semibold text-foreground truncate">{pupil.firstName}</p>
                      {pupil.pinned && <Pin className="h-2.5 w-2.5 shrink-0 text-cc-orange" />}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{pupil.lastName}</p>
                  </div>

                  {showDataBadges && (
                    <div className="mt-2 pt-1 border-t border-border/50 flex flex-wrap items-center justify-between gap-1">
                      <div className="flex items-center gap-1 min-h-4">
                        {visibleSet.has("fsm") && pupil.fsm && (
                          <span
                            className="text-[9px] font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1 rounded-xs"
                            title="Pupil Premium / Free School Meals"
                          >
                            FSM
                          </span>
                        )}
                        {visibleSet.has("sen") && pupil.sen && (
                          <span
                            className="text-[9px] font-extrabold text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-1 rounded-xs"
                            title="Special Educational Needs (SEN)"
                          >
                            SEN
                          </span>
                        )}
                        {visibleSet.has("eal") && pupil.eal && (
                          <Flag className="h-3 w-3 fill-sky-500 text-sky-600" aria-label="EAL" />
                        )}
                        {visibleSet.has("gifted") && pupil.gifted && (
                          <Star className="h-3 w-3 fill-amber-400 text-amber-500" aria-label="Gifted" />
                        )}
                        {visibleSet.has("notes") && hasNotes && (
                          <StickyNote className="h-3 w-3 text-sky-600" aria-label="Pastoral Notes" />
                        )}
                        {showOnReportBadges && (pupil.negativePoints >= 4 || pupil.sen) && (
                          <span
                            className="text-[9px] font-extrabold text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-950/70 px-1 rounded-xs"
                            title="On-Report Card Active"
                          >
                            OR
                          </span>
                        )}
                      </div>
                      {visibleSet.has("targetLevel") && (
                        <span className="rounded-xs bg-cc-orange px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground leading-none">
                          {flipped ? `KS2 ${pupil.ks2Reading}` : pupil.targetLevel}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend Toolbar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded border border-border bg-card/95 px-4 py-2.5 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1">
                <strong className="text-emerald-600 font-bold">FSM</strong> Free school meals / Pupil Premium
              </span>
              <span className="inline-flex items-center gap-1">
                <strong className="text-sky-600 font-bold">SEN</strong> Special Educational Needs
              </span>
              <span className="inline-flex items-center gap-1">
                <strong className="text-purple-600 font-bold">OR</strong> On-Report
              </span>
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" /> Gifted
              </span>
              <span className="inline-flex items-center gap-1">
                <Flag className="h-3.5 w-3.5 fill-sky-500 text-sky-500" /> EAL
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="rounded-xs bg-cc-orange px-1 text-[10px] font-bold text-primary-foreground">
                  5B
                </span>{" "}
                Target Level
              </span>
              {influenceMode && (
                <span className="inline-flex items-center gap-2 border-l border-border pl-3">
                  <Sparkles className="h-3.5 w-3.5 text-cc-blue" />
                  <span className="rounded bg-cc-green-soft px-1.5 py-0.5 text-foreground">Positive</span>
                  <span className="rounded bg-cc-yellow-soft px-1.5 py-0.5 text-foreground">Neutral</span>
                  <span className="rounded bg-cc-red-soft px-1.5 py-0.5 text-foreground">Negative</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFlipped((v) => !v)}
                className="cc-btn-green rounded px-2.5 py-1 text-[11px]"
              >
                {flipped ? "Unflip cards" : "Flip cards"}
              </button>
              <button
                type="button"
                onClick={() => setPupilDataOpen(true)}
                className="cc-btn-green rounded px-2.5 py-1 text-[11px]"
              >
                Choose fields
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Floating Action Bar for Award Multiple Mode */}
      {multiMode && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-card border-2 border-red-600 rounded-xl shadow-2xl px-5 py-3 flex flex-wrap items-center gap-4 animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-red-600">
              Award Multiple Pupils
            </span>
            <span className="rounded-full bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 px-2 py-0.5 text-xs font-black">
              {selectedMulti.size} selected
            </span>
          </div>

          <div className="flex items-center gap-2 border-l border-border pl-3">
            <button
              type="button"
              onClick={() => setSelectedMulti(new Set(seatedPupilIds))}
              className="text-xs font-semibold text-foreground hover:underline"
            >
              Select All
            </button>
            <span className="text-muted-foreground">•</span>
            <button
              type="button"
              onClick={() => setSelectedMulti(new Set())}
              className="text-xs font-semibold text-foreground hover:underline"
            >
              Select None
            </button>
          </div>

          <div className="flex items-center gap-2 border-l border-border pl-3">
            <button
              type="button"
              disabled={selectedMulti.size === 0}
              onClick={() => {
                setModalPupilIds(Array.from(selectedMulti));
              }}
              className="cc-btn-green rounded-lg px-4 py-1.5 text-xs font-bold shadow-xs disabled:opacity-50"
            >
              Choose Award ({selectedMulti.size})
            </button>

            <button
              type="button"
              onClick={() => {
                setMultiMode(false);
                setSelectedMulti(new Set());
              }}
              className="text-xs text-muted-foreground hover:text-foreground px-2 py-1"
            >
              Exit
            </button>
          </div>
        </div>
      )}

      {/* AUTHENTIC CLASSSCHARTS PUPIL SIDEBAR (MATCHING 17e12.jpg, i1XzqzkMRmAKlR28Z5ft-m62xB_ayX6gAw.png & SU0HNyW2X15A9qJKY5aBOffdid6xwxEn5g.png) */}
      {quickPupil && !multiMode && (
        <aside className="fixed top-0 right-0 bottom-0 w-full sm:w-[480px] md:w-[540px] lg:w-[600px] bg-card border-l border-border shadow-2xl z-50 flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
          {/* Top Blue Header from ClassCharts */}
          <div className="bg-[#17a2b8] px-4 py-2 flex items-center justify-between text-white text-xs font-bold">
            <div className="flex items-center gap-2">
              <span className="uppercase tracking-wider">ClassCharts Pupil Panel</span>
              <span className="text-white/70">•</span>
              <span>{cls ? cls.code : "Class"}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuickPupilId(null);
                setSidebarSelectedBehaviourId(null);
              }}
              className="text-white/80 hover:text-white p-1 rounded"
              title="Close panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Pupil Header Matching 17e12.jpg */}
          <div className="p-4 border-b border-border bg-card flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <PupilAvatar pupil={quickPupil} size="md" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#28a745] px-2 py-0.5 text-xs font-black text-white shadow-xs">
                    +{quickPupil.positivePoints}
                  </span>
                  <span className="rounded-full bg-[#dc3545] px-2 py-0.5 text-xs font-black text-white shadow-xs">
                    -{quickPupil.negativePoints}
                  </span>
                  <h3 className="text-base font-bold text-foreground">
                    {quickPupil.firstName} {quickPupil.lastName}
                  </h3>
                </div>

                {/* Sub-row metadata chips matching 17e12.jpg */}
                <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-muted-foreground">
                  <span className="rounded bg-muted px-1.5 py-0.2 font-medium">Year {quickPupil.year}</span>
                  <span>•</span>
                  <span className="rounded bg-muted px-1.5 py-0.2 font-medium">{quickPupil.formGroup}</span>
                  <span>•</span>
                  {quickPupil.sen && (
                    <span className="rounded bg-amber-100 text-amber-800 px-1.5 py-0.2 font-bold">SEN</span>
                  )}
                  {quickPupil.fsm && (
                    <span className="rounded bg-sky-100 text-sky-800 px-1.5 py-0.2 font-bold">FSM</span>
                  )}
                  <span className="rounded bg-muted px-1.5 py-0.2 font-medium">
                    Target {quickPupil.targetLevel || "6"}
                  </span>
                  <span className="rounded bg-muted px-1.5 py-0.2 font-medium">
                    {new Date().toLocaleDateString("en-GB")}
                  </span>
                </div>
              </div>
            </div>

            {/* Top-right quick actions: Pin, Group, Close */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const isPinned = quickPupil.pinned;
                  updatePupilSeatMeta(quickPupil.id, { pinned: !isPinned });
                  toast.success(isPinned ? "Pupil unpinned" : "Pupil pinned to seat");
                }}
                className={`flex flex-col items-center text-[10px] font-semibold transition-colors ${
                  quickPupil.pinned ? "text-amber-600" : "text-emerald-600 hover:text-emerald-700"
                }`}
                title="Pin pupil to seat"
              >
                <Pin className="h-4 w-4" />
                <span>{quickPupil.pinned ? "Pinned" : "Not pinned"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setModalPupilIds([quickPupil.id]);
                  setQuickPupilId(null);
                }}
                className="flex flex-col items-center text-[10px] font-semibold text-emerald-600 hover:text-emerald-700"
                title="Open award modal"
              >
                <Users className="h-4 w-4" />
                <span>Group</span>
              </button>
            </div>
          </div>

          {/* Sub-tab Navigation Matching 17e12.jpg & i1XzqzkMRmAKlR28Z5ft-m62xB_ayX6gAw.png */}
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2 overflow-x-auto">
            {/* Primary Action Tabs */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("positive");
                  setSidebarSelectedBehaviourId(null);
                }}
                className={`rounded px-3.5 py-1.5 text-xs font-bold transition-all ${
                  sidebarTab === "positive"
                    ? "bg-[#28a745] text-white shadow-sm"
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
                className={`rounded px-3.5 py-1.5 text-xs font-bold transition-all ${
                  sidebarTab === "negative"
                    ? "bg-[#e83e8c] text-white shadow-sm"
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
                className={`rounded px-3.5 py-1.5 text-xs font-bold transition-all ${
                  sidebarTab === "wellbeing"
                    ? "bg-[#17a2b8] text-white shadow-sm"
                    : "bg-background text-sky-700 hover:bg-sky-50"
                }`}
              >
                Wellbeing
              </button>
            </div>

            {/* Secondary Sub-tabs (SEN, Safeguarding, Notes, Q+A) */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("sen");
                  setSidebarSelectedBehaviourId(null);
                }}
                className={`text-xs font-bold transition-colors ${
                  sidebarTab === "sen" ? "text-amber-700 underline" : "text-amber-600 hover:text-amber-800"
                }`}
              >
                SEN
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("safeguarding");
                  setSidebarSelectedBehaviourId(null);
                }}
                className={`text-xs font-bold transition-colors ${
                  sidebarTab === "safeguarding" ? "text-amber-700 underline" : "text-amber-600 hover:text-amber-800"
                }`}
              >
                Safeguarding
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("notes");
                  setSidebarSelectedBehaviourId(null);
                }}
                className={`text-xs font-bold transition-colors ${
                  sidebarTab === "notes" ? "text-amber-700 underline" : "text-amber-600 hover:text-amber-800"
                }`}
              >
                Notes
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("qa");
                  setSidebarSelectedBehaviourId(null);
                }}
                className={`text-xs font-bold transition-colors ${
                  sidebarTab === "qa" ? "text-amber-700 underline" : "text-amber-600 hover:text-amber-800"
                }`}
              >
                Q+A
              </button>
            </div>
          </div>

          {/* TAB 1 & 2: POSITIVE & NEGATIVE AWARDING WITH INCIDENT OUTCOME (SU0HNyW2X15A9qJKY5aBOffdid6xwxEn5g.png) */}
          {(sidebarTab === "positive" || sidebarTab === "negative") && (
            <div className="p-4 flex-1 overflow-y-auto space-y-4">
              {sidebarSelectedBehaviourId ? (
                /* Selected Incident Outcome & Referral Panel */
                (() => {
                  const b = behaviourTypes.find((item) => item.id === sidebarSelectedBehaviourId);
                  if (!b) return null;
                  return (
                    <div className="space-y-3 animate-in fade-in duration-150">
                      {/* Blue banner from ClassCharts */}
                      <div className="rounded-lg bg-cc-navy p-3 text-white shadow-md">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-black ${
                                b.polarity === "positive" ? "bg-[#28a745] text-white" : "bg-[#dc3545] text-white"
                              }`}
                            >
                              {b.polarity === "positive" ? `+${b.points}` : `-${b.points}`}
                            </span>
                            <div>
                              <p className="text-xs font-bold">
                                {quickPupil.firstName} {quickPupil.lastName}
                              </p>
                              <p className="text-[11px] text-white/80">
                                {b.label} in {cls ? cls.code : "Class"}
                              </p>
                            </div>
                          </div>
                          <Star className="h-4 w-4 text-cc-gold cursor-pointer" />
                        </div>
                      </div>

                      {/* Add a note */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-muted-foreground">Add a note</label>
                        <textarea
                          placeholder="Enter incident context or comments..."
                          value={sidebarComment}
                          onChange={(e) => setSidebarComment(e.target.value)}
                          rows={2}
                          className="w-full rounded border border-input bg-background p-2 text-xs resize-none"
                          autoFocus
                        />
                      </div>

                      {/* Outcome dropdown */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-foreground">Outcome:</label>
                        <select
                          value={sidebarOutcome}
                          onChange={(e) => setSidebarOutcome(e.target.value)}
                          className="w-full h-8 rounded border border-input bg-background px-2 text-xs font-medium"
                        >
                          <option value="Discussed with Pupil">Discussed with Pupil</option>
                          <option value="Teacher Verbal Warning">Teacher Verbal Warning</option>
                          <option value="Restorative Chat">Restorative Chat</option>
                          <option value="Parent / Carer Contacted">Parent / Carer Contacted</option>
                          <option value="Detention Issued">Detention Issued</option>
                          <option value="Isolation / Internal Exclusion">Isolation / Internal Exclusion</option>
                          <option value="Placed On-Report">Placed On-Report</option>
                        </select>
                      </div>

                      {/* Refer Incident Toggle */}
                      {sidebarReferOpen && (
                        <div className="rounded border border-amber-300 bg-amber-50 p-2.5 space-y-2 text-xs">
                          <span className="font-bold text-amber-900 flex items-center gap-1">
                            <Flag className="h-3.5 w-3.5 text-amber-600" /> Refer Incident to Colleague
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] font-semibold text-amber-800">Refer To</label>
                              <select
                                value={sidebarReferColleague}
                                onChange={(e) => setSidebarReferColleague(e.target.value)}
                                className="w-full h-7 rounded border border-amber-300 bg-white px-1 text-[11px]"
                              >
                                <option value="Pastoral Lead">Pastoral Lead</option>
                                <option value="Head of Year 7">Head of Year 7</option>
                                <option value="Head of Year 8">Head of Year 8</option>
                                <option value="Head of Year 9">Head of Year 9</option>
                                <option value="SENCo">SENCo</option>
                                <option value="Form Tutor">Form Tutor</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-[10px] font-semibold text-amber-800">Priority</label>
                              <select
                                value={sidebarReferPriority}
                                onChange={(e) => setSidebarReferPriority(e.target.value)}
                                className="w-full h-7 rounded border border-amber-300 bg-white px-1 text-[11px]"
                              >
                                <option value="Standard">Standard</option>
                                <option value="Urgent">Urgent (Today)</option>
                                <option value="Immediate">Immediate / Red Flag</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Actions matching SU0HNyW2X15A9qJKY5aBOffdid6xwxEn5g.png */}
                      <div className="flex items-center justify-between pt-2 border-t border-border">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSidebarDateOpen((v) => !v)}
                            className="inline-flex items-center gap-1 rounded border border-input px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:bg-muted"
                          >
                            <Calendar className="h-3 w-3" /> CHANGE DATE
                          </button>
                          <button
                            type="button"
                            onClick={() => setSidebarReferOpen((v) => !v)}
                            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-bold ${
                              sidebarReferOpen
                                ? "border-amber-600 bg-amber-50 text-amber-900"
                                : "border-red-600 text-red-600 hover:bg-red-50"
                            }`}
                          >
                            <Flag className="h-3 w-3 text-red-600" /> REFER INCIDENT
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSidebarSelectedBehaviourId(null)}
                            className="rounded px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted"
                          >
                            Back
                          </button>
                          <button
                            type="button"
                            disabled={sidebarSaving}
                            onClick={async () => {
                              setSidebarSaving(true);
                              try {
                                const parts: string[] = [];
                                if (sidebarComment.trim()) parts.push(sidebarComment.trim());
                                if (sidebarOutcome && sidebarOutcome !== "Discussed with Pupil") {
                                  parts.push(`[Outcome: ${sidebarOutcome}]`);
                                }
                                if (sidebarReferOpen) {
                                  parts.push(`[Referred to: ${sidebarReferColleague} (${sidebarReferPriority})]`);
                                }
                                await awardBehaviour({
                                  pupilIds: [quickPupil.id],
                                  behaviourId: b.id,
                                  classId: cls ? cls.id : undefined,
                                  comment: parts.join(" "),
                                });
                                toast.success(`${b.label} awarded to ${quickPupil.firstName}`);
                                setSidebarSelectedBehaviourId(null);
                                setSidebarComment("");
                                setQuickPupilId(null);
                              } finally {
                                setSidebarSaving(false);
                              }
                            }}
                            className={
                              b.polarity === "positive"
                                ? "cc-btn-green rounded px-3 py-1 text-xs font-bold"
                                : "cc-btn-red rounded px-3 py-1 text-xs font-bold"
                            }
                          >
                            {sidebarSaving ? "Saving..." : "Save Award"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                /* Behaviour Types Grid */
                <div className="space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(sidebarTab === "positive" ? posBehaviours : negBehaviours).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setSidebarSelectedBehaviourId(b.id);
                          setSidebarComment("");
                        }}
                        className={`flex flex-col items-center justify-between p-2.5 rounded-lg border text-center transition-all hover:scale-[1.02] hover:shadow-xs ${
                          b.polarity === "positive"
                            ? "border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100"
                            : "border-rose-200 bg-rose-50/60 hover:bg-rose-100"
                        }`}
                      >
                        <div className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-xs">
                          <BehaviourIcon
                            icon={b.icon}
                            className={`h-4 w-4 ${b.polarity === "positive" ? "text-cc-green" : "text-cc-red"}`}
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-foreground line-clamp-2">{b.label}</span>
                        <span
                          className={`mt-1 rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                            b.polarity === "positive" ? "bg-cc-green text-white" : "bg-cc-red text-white"
                          }`}
                        >
                          {b.polarity === "positive" ? `+${b.points}` : `-${b.points}`}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="pt-2 flex justify-between gap-2 border-t border-border">
                    <button
                      type="button"
                      onClick={() => {
                        setDetentionPupilIds([quickPupil.id]);
                        setDetentionOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:underline"
                    >
                      <Gavel className="h-3.5 w-3.5" /> Direct Detention
                    </button>
                    <Link
                      to="/pupils/$pupilId"
                      params={{ pupilId: quickPupil.id }}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Open Full Profile →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WELLBEING (EXACT MATCH TO 17e12.jpg) */}
          {sidebarTab === "wellbeing" && (
            <div className="p-4 flex-1 overflow-y-auto space-y-5">
              <div>
                <h4 className="text-xs font-bold text-center text-foreground mb-3">
                  How is this pupil feeling?
                </h4>

                {/* 5 Mood Faces (-2 to +2) Matching 17e12.jpg */}
                <div className="grid grid-cols-5 gap-2 text-center">
                  {/* Dismayed -2 */}
                  <button
                    type="button"
                    onClick={() => setSidebarMood(-2)}
                    className={`flex flex-col items-center p-2 rounded-lg border transition-all ${
                      sidebarMood === -2
                        ? "border-indigo-600 bg-indigo-50 shadow-xs ring-2 ring-indigo-500"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white mb-1 shadow-xs">
                      <Frown className="h-6 w-6" />
                    </div>
                    <span className="text-[11px] font-bold text-indigo-900">-2</span>
                    <span className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">
                      {sidebarMoodDescriptions.dismayed}
                    </span>
                  </button>

                  {/* Overwhelmed -1 */}
                  <button
                    type="button"
                    onClick={() => setSidebarMood(-1)}
                    className={`flex flex-col items-center p-2 rounded-lg border transition-all ${
                      sidebarMood === -1
                        ? "border-sky-500 bg-sky-50 shadow-xs ring-2 ring-sky-400"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-500 text-white mb-1 shadow-xs">
                      <Meh className="h-6 w-6 rotate-180" />
                    </div>
                    <span className="text-[11px] font-bold text-sky-900">-1</span>
                    <span className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">
                      {sidebarMoodDescriptions.overwhelmed}
                    </span>
                  </button>

                  {/* Balanced 0 */}
                  <button
                    type="button"
                    onClick={() => setSidebarMood(0)}
                    className={`flex flex-col items-center p-2 rounded-lg border transition-all ${
                      sidebarMood === 0
                        ? "border-slate-500 bg-slate-50 shadow-xs ring-2 ring-slate-400"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-400 text-white mb-1 shadow-xs">
                      <Meh className="h-6 w-6" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-800">0</span>
                    <span className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">
                      {sidebarMoodDescriptions.balanced}
                    </span>
                  </button>

                  {/* Good +1 */}
                  <button
                    type="button"
                    onClick={() => setSidebarMood(1)}
                    className={`flex flex-col items-center p-2 rounded-lg border transition-all ${
                      sidebarMood === 1
                        ? "border-emerald-500 bg-emerald-50 shadow-xs ring-2 ring-emerald-400"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-white mb-1 shadow-xs">
                      <Smile className="h-6 w-6" />
                    </div>
                    <span className="text-[11px] font-bold text-emerald-800">+1</span>
                    <span className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">
                      {sidebarMoodDescriptions.good}
                    </span>
                  </button>

                  {/* Amazing +2 */}
                  <button
                    type="button"
                    onClick={() => setSidebarMood(2)}
                    className={`flex flex-col items-center p-2 rounded-lg border transition-all ${
                      sidebarMood === 2
                        ? "border-green-600 bg-green-50 shadow-xs ring-2 ring-green-500"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-600 text-white mb-1 shadow-xs">
                      <Smile className="h-6 w-6" />
                    </div>
                    <span className="text-[11px] font-bold text-green-900">+2</span>
                    <span className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">
                      {sidebarMoodDescriptions.amazing}
                    </span>
                  </button>
                </div>
              </div>

              {/* Wellbeing Trackers Checklist from 17e12.jpg */}
              <div className="space-y-2 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <h5 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Wellbeing Trackers
                  </h5>
                  <div className="grid grid-cols-4 gap-3 text-[10px] font-semibold text-muted-foreground pr-2">
                    <span>Teacher</span>
                    <span>Parent</span>
                    <span>Pupil</span>
                    <span>Alerts</span>
                  </div>
                </div>

                <div className="space-y-1 divide-y divide-border/60 max-h-40 overflow-y-auto pr-1">
                  {sidebarTrackers.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setSidebarSelectedTracker(t.id)}
                      className={`flex items-center justify-between py-1.5 px-2 rounded cursor-pointer ${
                        sidebarSelectedTracker === t.id ? "bg-sky-50 border border-sky-300" : "hover:bg-muted/30"
                      }`}
                    >
                      <span className="text-xs font-medium text-foreground">{t.name}</span>
                      <div className="grid grid-cols-4 gap-4 items-center pr-1" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={t.teacher}
                          onChange={() =>
                            setSidebarTrackers((prev) =>
                              prev.map((x) => (x.id === t.id ? { ...x, teacher: !x.teacher } : x))
                            )
                          }
                          className="rounded border-input text-sky-600 focus:ring-sky-500"
                        />
                        <input
                          type="checkbox"
                          checked={t.parent}
                          onChange={() =>
                            setSidebarTrackers((prev) =>
                              prev.map((x) => (x.id === t.id ? { ...x, parent: !x.parent } : x))
                            )
                          }
                          className="rounded border-input text-sky-600 focus:ring-sky-500"
                        />
                        <input
                          type="checkbox"
                          checked={t.pupil}
                          onChange={() =>
                            setSidebarTrackers((prev) =>
                              prev.map((x) => (x.id === t.id ? { ...x, pupil: !x.pupil } : x))
                            )
                          }
                          className="rounded border-input text-sky-600 focus:ring-sky-500"
                        />
                        <input
                          type="checkbox"
                          checked={t.alerts}
                          onChange={() =>
                            setSidebarTrackers((prev) =>
                              prev.map((x) => (x.id === t.id ? { ...x, alerts: !x.alerts } : x))
                            )
                          }
                          className="rounded border-input text-sky-600 focus:ring-sky-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Note & Orange Save Button from 17e12.jpg */}
              <div className="space-y-2 pt-2 border-t border-border">
                <textarea
                  placeholder="Optional wellbeing check-in notes..."
                  value={sidebarWellbeingNote}
                  onChange={(e) => setSidebarWellbeingNote(e.target.value)}
                  rows={2}
                  className="w-full rounded border border-input bg-background p-2 text-xs resize-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickPupilId(null)}
                    className="rounded px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={sidebarMood === null}
                    onClick={async () => {
                      const moodNames = {
                        [-2]: "Dismayed",
                        [-1]: "Overwhelmed",
                        [0]: "Balanced",
                        [1]: "Good",
                        [2]: "Amazing",
                      };
                      const moodText =
                        sidebarMood !== null ? moodNames[sidebarMood as -2 | -1 | 0 | 1 | 2] : "Balanced";
                      const note = `[Wellbeing Check-in] Mood: ${moodText} (${sidebarMood}). Tracker: ${sidebarSelectedTracker}.${
                        sidebarWellbeingNote ? " Note: " + sidebarWellbeingNote : ""
                      }`;
                      await addNote(quickPupil.id, note, "Pastoral");
                      toast.success(`Wellbeing check-in saved: ${moodText}`);
                      setQuickPupilId(null);
                    }}
                    className="rounded bg-[#ff9800] hover:bg-[#f57c00] text-white px-5 py-1.5 text-xs font-bold shadow-xs"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DEDICATED SAFEGUARDING FORM (i1XzqzkMRmAKlR28Z5ft-m62xB_ayX6gAw.png) */}
          {sidebarTab === "safeguarding" && (
            <div className="p-4 flex-1 overflow-y-auto space-y-3">
              <div>
                <h4 className="text-base font-black uppercase text-foreground">SAFEGUARDING</h4>
                <p className="text-xs text-muted-foreground">
                  Report any concerns you have about any pupils at Hargrave Secondary School
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-foreground">
                  <span className="text-red-500 mr-0.5">*</span> Choose who you are
                </label>
                <select
                  value={sidebarReporter}
                  onChange={(e) => setSidebarReporter(e.target.value)}
                  className="w-full h-8 rounded border border-input bg-background px-2 text-xs"
                >
                  <option value="Pastoral Lead">Pastoral Lead (You)</option>
                  <option value="Form Tutor">Form Tutor</option>
                  <option value="Head of Year">Head of Year</option>
                  <option value="SENCo">SENCo</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-foreground">Incident date</label>
                <input
                  type="datetime-local"
                  value={sidebarIncidentDate}
                  onChange={(e) => setSidebarIncidentDate(e.target.value)}
                  className="w-full h-8 rounded border border-input bg-background px-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-foreground">
                  <span className="text-red-500 mr-0.5">*</span> Concerns
                </label>
                <div className="flex flex-wrap gap-1 p-1.5 rounded border border-input bg-background">
                  {["Antisocial behaviour", "Neglect", "Bullying", "Emotional harm", "Self-harm", "Online safety"].map(
                    (c) => {
                      const active = sidebarConcerns.includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() =>
                            setSidebarConcerns((prev) =>
                              active ? prev.filter((x) => x !== c) : [...prev, c]
                            )
                          }
                          className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                            active ? "bg-amber-600 text-white font-bold" : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {c} {active && "×"}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-foreground">
                  <span className="text-red-500 mr-0.5">*</span> Reason for concern
                </label>
                <textarea
                  placeholder="Here is an example safeguarding incident..."
                  value={sidebarReason}
                  onChange={(e) => setSidebarReason(e.target.value)}
                  rows={3}
                  className="w-full rounded border border-input bg-background p-2 text-xs resize-none"
                />
              </div>

              <label className="flex items-center gap-1.5 text-xs text-foreground cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={sidebarStaffAllegation}
                  onChange={(e) => setSidebarStaffAllegation(e.target.checked)}
                  className="rounded border-input text-red-600 focus:ring-red-500"
                />
                <span className={sidebarStaffAllegation ? "font-bold text-red-600" : ""}>
                  Is there an allegation against a member of staff in this incident?
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setQuickPupilId(null)}
                  className="rounded px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!sidebarReason.trim()) {
                      toast.error("Please provide a reason for concern");
                      return;
                    }
                    const note = `[SAFEGUARDING CONCERN] Reported by: ${sidebarReporter} | Concerns: ${sidebarConcerns.join(
                      ", "
                    )}${sidebarStaffAllegation ? " [STAFF ALLEGATION]" : ""} | Detail: ${sidebarReason.trim()}`;
                    await addNote(quickPupil.id, note, "Safeguarding");
                    toast.warning("Safeguarding concern logged to confidential register");
                    setSidebarReason("");
                    setQuickPupilId(null);
                  }}
                  className="rounded bg-amber-600 hover:bg-amber-700 text-white px-4 py-1.5 text-xs font-bold"
                >
                  Submit Safeguarding Concern
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: SEN PROFILE */}
          {sidebarTab === "sen" && (
            <div className="p-4 flex-1 overflow-y-auto space-y-3 text-xs">
              <div className="rounded border border-border bg-muted/20 p-3 space-y-1.5">
                <p className="font-bold text-foreground">SEN Provisions for {quickPupil.firstName}</p>
                <p className="text-muted-foreground">
                  Status: {quickPupil.sen ? "SEN Active (K)" : "No SEN Registered"}
                </p>
                <p className="text-muted-foreground">Pupil Premium: {quickPupil.fsm ? "Eligible" : "No"}</p>
                <p className="text-muted-foreground">Reading Age: {quickPupil.ks2Reading || "Age Appropriate"}</p>
                <p className="text-muted-foreground">Target Grade: {quickPupil.targetLevel || "6"}</p>
              </div>
            </div>
          )}

          {/* TAB 6: NOTES */}
          {sidebarTab === "notes" && (
            <div className="p-4 flex-1 overflow-y-auto space-y-3 text-xs">
              <textarea
                placeholder="Add pastoral note..."
                value={sidebarNoteText}
                onChange={(e) => setSidebarNoteText(e.target.value)}
                rows={2}
                className="w-full rounded border border-input bg-background p-2 text-xs resize-none"
              />
              <div className="flex justify-between items-center">
                <select
                  value={sidebarNoteCategory}
                  onChange={(e) => setSidebarNoteCategory(e.target.value as any)}
                  className="h-7 rounded border border-input bg-background px-2 text-xs"
                >
                  <option value="Pastoral">Pastoral</option>
                  <option value="Academic">Academic</option>
                  <option value="SEN">SEN</option>
                  <option value="Parent Contact">Parent Contact</option>
                </select>
                <button
                  type="button"
                  disabled={!sidebarNoteText.trim()}
                  onClick={async () => {
                    await addNote(quickPupil.id, sidebarNoteText.trim(), sidebarNoteCategory);
                    toast.success("Note added");
                    setSidebarNoteText("");
                  }}
                  className="cc-btn-green rounded px-3 py-1 text-xs font-bold"
                >
                  Save Note
                </button>
              </div>
            </div>
          )}

          {/* TAB 7: Q+A */}
          {sidebarTab === "qa" && (
            <div className="p-4 flex-1 overflow-y-auto space-y-3 text-xs">
              <input
                placeholder="Lesson question..."
                value={sidebarQaQ}
                onChange={(e) => setSidebarQaQ(e.target.value)}
                className="w-full h-8 rounded border border-input bg-background px-2 text-xs"
              />
              <textarea
                placeholder="Student answer / key points..."
                value={sidebarQaA}
                onChange={(e) => setSidebarQaA(e.target.value)}
                rows={2}
                className="w-full rounded border border-input bg-background p-2 text-xs resize-none"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!sidebarQaQ.trim()}
                  onClick={async () => {
                    await addNote(quickPupil.id, `[Q&A] Q: ${sidebarQaQ} | A: ${sidebarQaA}`, "Academic");
                    toast.success("Q&A recorded");
                    setSidebarQaQ("");
                    setSidebarQaA("");
                  }}
                  className="cc-btn-green rounded px-3 py-1 text-xs font-bold"
                >
                  Log Q&A
                </button>
              </div>
            </div>
          )}
        </aside>
      )}

      {/* UNSEATED PUPILS DRAWER (Seating Plan Guide) */}
      {unseatedDrawerOpen && (
        <aside className="fixed top-0 right-0 bottom-0 w-80 sm:w-96 bg-card border-l border-border shadow-2xl z-50 flex flex-col p-4 overflow-y-auto animate-in slide-in-from-right duration-200">
          <div className="flex items-start justify-between pb-3 border-b border-border">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-amber-500" />
                Unseated Pupils ({unseatedPupilIds.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Pupils enrolled in this class who are not assigned to a desk
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUnseatedDrawerOpen(false)}
              className="rounded-md p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="py-2.5">
            <button
              type="button"
              disabled={unseatedPupilIds.length === 0}
              onClick={handleSeatAllUnseated}
              className="w-full cc-btn-green rounded-lg py-2 text-xs font-bold shadow-xs disabled:opacity-50"
            >
              Seat All into Empty Desks
            </button>
          </div>

          <div className="mt-2 space-y-2 flex-1 overflow-y-auto">
            {unseatedPupilIds.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                All pupils in this class are seated on desks!
              </p>
            ) : (
              unseatedPupilIds.map((pupilId) => {
                const p = pupilById.get(pupilId);
                if (!p) return null;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-card hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <PupilAvatar pupil={p} size="sm" />
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          {p.firstName} {p.lastName}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {p.formGroup} · Net: {p.positivePoints - p.negativePoints}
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
        onOpenChange={(open) => {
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
