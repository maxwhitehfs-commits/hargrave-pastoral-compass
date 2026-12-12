import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  BarChart2,
  Check,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Gavel,
  Image as ImageIcon,
  Pin,
  Printer,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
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
  type RearrangeWeights,
} from "@/lib/seatingAlgorithms";
import type { DataFieldKey, DeskSlot } from "@/types/classcharts";

export const Route = createFileRoute("/_authenticated/classes/$classId")({
  head: () => ({
    meta: [
      { title: "Seating Plan · Hargrave Secondary School ClassCharts" },
      {
        name: "description",
        content: "Interactive ClassCharts seating plan with drag-and-drop desks, pupil data, behaviour recording, and AI influences.",
      },
      { property: "og:title", content: "Seating Plan · Hargrave Secondary School ClassCharts" },
      {
        property: "og:description",
        content: "Interactive ClassCharts seating plan with drag-and-drop desks, pupil data, behaviour recording, and AI influences.",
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
  } = useClassCharts();

  const cls = classById.get(classId);
  const slots = getSeatingGrid(classId);

  // Modals & Panels
  const [modalPupilIds, setModalPupilIds] = useState<string[]>([]);
  const [quickPupilId, setQuickPupilId] = useState<string | null>(null);
  const [detentionOpen, setDetentionOpen] = useState(false);
  const [detentionPupilIds, setDetentionPupilIds] = useState<string[]>([]);
  const [endClassReportOpen, setEndClassReportOpen] = useState(false);
  const [unseatedDrawerOpen, setUnseatedDrawerOpen] = useState(false);
  const [rearrangeOpen, setRearrangeOpen] = useState(false);
  const [pupilDataOpen, setPupilDataOpen] = useState(false);

  // Toolbar & Mode states
  const [multiMode, setMultiMode] = useState(false);
  const [selectedMulti, setSelectedMulti] = useState<Set<string>>(new Set());
  const [influenceMode, setInfluenceMode] = useState(false);
  const [focusPupilId, setFocusPupilId] = useState<string | null>(null);
  const [randomHighlightId, setRandomHighlightId] = useState<string | null>(null);

  // Visual display toggles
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
    const s = new Set<DataFieldKey>();
    for (const f of dataFields) {
      if (flipped ? f.flip || f.visible : f.visible) s.add(f.key);
    }
    return s;
  }, [dataFields, flipped]);

  // Determine unseated pupils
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

  const handleRearrange = (weights: RearrangeWeights) => {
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

  const handlePreset = (preset: "pairs" | "rows" | "horseshoe" | "groups") => {
    setSeatingGrid(cls.id, applyRoomPreset(cls.pupilIds, cls.rows, cls.cols, preset));
    toast.success(`Applied ${preset} room layout`);
  };

  // Clicking a pupil card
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
    // Open Quick-Award Side Drawer
    setQuickPupilId(pupilId);
  };

  // Quick award single point directly
  const handleQuickAward = async (pupilId: string, behaviourId: string) => {
    const b = behaviourTypes.find((item) => item.id === behaviourId);
    if (!b) return;
    await awardBehaviour({
      pupilIds: [pupilId],
      behaviourId: b.id,
      classId: cls.id,
    });
    const p = pupilById.get(pupilId);
    if (b.polarity === "positive") {
      toast.success(`+${b.points} ${b.label} awarded to ${p?.firstName ?? "Pupil"}`);
    } else {
      toast.error(`-${b.points} ${b.label} given to ${p?.firstName ?? "Pupil"}`);
    }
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
            {/* Room Layouts Dropdown */}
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
                <DropdownMenuItem onClick={() => handlePreset("pairs")}>Layout: Standard Pairs</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handlePreset("rows")}>Layout: Exam Rows</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handlePreset("horseshoe")}>Layout: Horseshoe</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handlePreset("groups")}>Layout: Group Tables</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Standalone Give Detention Button */}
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

            {/* Unseated Pupils Drawer Trigger */}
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

            {/* Reports Dropdown */}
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

            {/* End Class button: opens dual-axis summary modal directly! */}
            <button
              type="button"
              onClick={() => setEndClassReportOpen(true)}
              className="rounded border border-border bg-cc-surface px-3 py-1.5 text-xs sm:text-sm font-semibold text-foreground hover:bg-muted shadow-xs"
              title="End class and review pupil behaviour summary"
            >
              End class
            </button>
          </div>

          {/* Quick Display & Print Icons */}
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
              {/* Award multiple toggle */}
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

      {/* Main Seating Plan Desk Grid */}
      <main className="flex-1 overflow-x-auto p-4 sm:p-6">
        <div className="mx-auto max-w-[1360px]">
          <div className="mb-3 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>
              {multiMode
                ? "Click desks to select multiple pupils, then press Choose Award."
                : "Click any pupil card for Quick Award drawer, or drag & drop to swap seats."}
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

              // AI Influence card background tint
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

              // Multi-select bold red border styling matching ClassCharts guide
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
                  {/* Multi-mode selection indicator */}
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

                  {/* Pupil data badges */}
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
                          <Flag className="h-3 w-3 fill-sky-500 text-sky-600" aria-label="EAL (English as Additional Language)" />
                        )}
                        {visibleSet.has("gifted") && pupil.gifted && (
                          <Star className="h-3 w-3 fill-amber-400 text-amber-500" aria-label="Gifted & Talented" />
                        )}
                        {visibleSet.has("notes") && hasNotes && (
                          <StickyNote className="h-3 w-3 text-sky-600" aria-label="Pastoral Notes" />
                        )}
                        {/* On-Report Indicator from uploaded guides */}
                        {showOnReportBadges && (pupil.negativePoints >= 4 || pupil.sen) && (
                          <span
                            className="text-[9px] font-extrabold text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-950/70 px-1 rounded-xs"
                            title="On-Report Card Active (Period Targets Monitored)"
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

          {/* Bottom Legend */}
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
                <span className="rounded-xs bg-cc-orange px-1 text-[10px] font-bold text-primary-foreground">5B</span> Target Level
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

      {/* FLOATING ACTION BAR: Award Multiple Pupils Mode */}
      {multiMode && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-card border-2 border-red-600 rounded-xl shadow-2xl px-5 py-3 flex flex-wrap items-center gap-4 animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-red-600">
              Award Multiple Pupils
            </span>
            <span className="rounded-full bg-red-100 dark:bg-red-950 px-2 py-0.5 text-xs font-extrabold text-red-700 dark:text-red-300">
              {selectedMulti.size} selected
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedMulti(new Set(seatedPupilIds))}
              className="rounded border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              Select All ({seatedPupilIds.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedMulti(new Set())}
              className="rounded border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              Select None
            </button>
          </div>

          <div className="flex items-center gap-2 pl-2 border-l border-border">
            <button
              type="button"
              disabled={selectedMulti.size === 0}
              onClick={() => setModalPupilIds(Array.from(selectedMulti))}
              className="cc-btn-green rounded-lg px-4 py-1.5 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed shadow-md flex items-center gap-1.5"
            >
              <Award className="h-3.5 w-3.5" />
              <span>Choose Award ({selectedMulti.size})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMultiMode(false);
                setSelectedMulti(new Set());
              }}
              className="text-xs font-semibold text-muted-foreground hover:text-red-600 px-2 py-1"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* QUICK-AWARD SIDE DRAWER (Vimeo Video & Behaviour Guide) */}
      {quickPupil && !multiMode && (
        <aside className="fixed top-0 right-0 bottom-0 w-80 sm:w-96 bg-card border-l border-border shadow-2xl z-50 flex flex-col p-4 overflow-y-auto animate-in slide-in-from-right duration-200">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-border">
            <div className="flex items-center gap-3">
              <PupilAvatar pupil={quickPupil} size="md" />
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  {quickPupil.firstName} {quickPupil.lastName}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {quickPupil.formGroup} · KS2 {quickPupil.ks2Reading} · Target {quickPupil.targetLevel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setQuickPupilId(null)}
              className="rounded-md p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="py-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Current Behaviour Score:</span>
            <span
              className={`inline-flex px-2.5 py-1 rounded-full text-xs font-extrabold text-white shadow-xs ${
                quickPupil.positivePoints - quickPupil.negativePoints >= 0 ? "bg-cc-green" : "bg-cc-red"
              }`}
            >
              {quickPupil.positivePoints - quickPupil.negativePoints >= 0 ? "+" : ""}
              {quickPupil.positivePoints - quickPupil.negativePoints} points
            </span>
          </div>

          {/* Quick Positive Behaviours */}
          <div className="mt-2 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Quick Positive (+ Points)
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {posBehaviours.slice(0, 6).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleQuickAward(quickPupil.id, b.id)}
                  className="flex flex-col items-start justify-between p-2 rounded-lg border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-100 hover:border-emerald-500 transition-all text-left group"
                >
                  <span className="text-xs font-semibold text-foreground group-hover:text-emerald-700 line-clamp-1">
                    {b.label}
                  </span>
                  <span className="mt-1 text-[11px] font-bold text-emerald-600 bg-emerald-100 dark:bg-emerald-900 px-1.5 py-0.2 rounded">
                    +{b.points}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Negative Behaviours */}
          <div className="mt-4 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-red-600 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              Quick Negative (- Points)
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {negBehaviours.slice(0, 6).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleQuickAward(quickPupil.id, b.id)}
                  className="flex flex-col items-start justify-between p-2 rounded-lg border border-red-500/30 bg-red-50/50 dark:bg-red-950/20 hover:bg-red-100 hover:border-red-500 transition-all text-left group"
                >
                  <span className="text-xs font-semibold text-foreground group-hover:text-red-700 line-clamp-1">
                    {b.label}
                  </span>
                  <span className="mt-1 text-[11px] font-bold text-red-600 bg-red-100 dark:bg-red-900 px-1.5 py-0.2 rounded">
                    -{b.points}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Actions & Dialog Links */}
          <div className="mt-auto pt-4 border-t border-border space-y-2">
            <button
              type="button"
              onClick={() => {
                setModalPupilIds([quickPupil.id]);
                setQuickPupilId(null);
              }}
              className="w-full cc-btn-green rounded-lg py-2 text-xs font-bold shadow-xs text-center"
            >
              More Options / Add Incident Note
            </button>
            <button
              type="button"
              onClick={() => {
                setDetentionPupilIds([quickPupil.id]);
                setDetentionOpen(true);
                setQuickPupilId(null);
              }}
              className="w-full rounded-lg border border-red-500/40 bg-red-50 dark:bg-red-950/40 py-2 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-100 text-center flex items-center justify-center gap-1.5"
            >
              <Gavel className="h-3.5 w-3.5" /> Book Detention
            </button>
          </div>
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
                Pupils enrolled in this class who do not have a desk yet.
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

          {unseatedPupilIds.length > 0 && (
            <div className="py-3 border-b border-border">
              <button
                type="button"
                onClick={handleSeatAllUnseated}
                className="w-full cc-btn-green rounded-lg py-2 text-xs font-bold shadow-xs flex items-center justify-center gap-1.5"
              >
                Auto-Seat All ({unseatedPupilIds.length})
              </button>
            </div>
          )}

          <div className="mt-3 flex-1 overflow-y-auto space-y-2">
            {unseatedPupilIds.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                All pupils in this class are currently seated on desks!
              </div>
            ) : (
              unseatedPupilIds.map((pId) => {
                const pupil = pupilById.get(pId);
                if (!pupil) return null;
                return (
                  <div
                    key={pupil.id}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-muted/40 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <PupilAvatar pupil={pupil} size="sm" />
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          {pupil.firstName} {pupil.lastName}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {pupil.formGroup} · Target {pupil.targetLevel}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePlaceUnseated(pupil.id)}
                      className="rounded bg-cc-blue text-white hover:bg-cc-blue/90 px-2.5 py-1 text-xs font-semibold shadow-xs"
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
