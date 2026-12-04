import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  BarChart2,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Flag,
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
  XCircle,
  ZoomIn,
} from "lucide-react";
import { useClassCharts } from "@/context/ClassChartsContext";
import { ClassChartsEmblem } from "@/components/classcharts/ClassChartsLogo";
import { PupilAvatar } from "@/components/classcharts/PupilAvatar";
import { BehaviourAwardModal } from "@/components/classcharts/BehaviourAwardModal";
import { PupilDataDialog, RearrangePupilsDialog } from "@/components/classcharts/SeatingPanels";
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
import type { DataFieldKey } from "@/types/classcharts";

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
    notes,
    dataFields,
    getSeatingGrid,
    setSeatingGrid,
  } = useClassCharts();

  const cls = classById.get(classId);
  const slots = getSeatingGrid(classId);

  const [modalPupilIds, setModalPupilIds] = useState<string[]>([]);
  const [multiMode, setMultiMode] = useState(false);
  const [selectedMulti, setSelectedMulti] = useState<Set<string>>(new Set());
  const [influenceMode, setInfluenceMode] = useState(false);
  const [focusPupilId, setFocusPupilId] = useState<string | null>(null);
  const [randomHighlightId, setRandomHighlightId] = useState<string | null>(null);
  const [rearrangeOpen, setRearrangeOpen] = useState(false);
  const [pupilDataOpen, setPupilDataOpen] = useState(false);
  const [showPhotos, setShowPhotos] = useState(true);
  const [showDataBadges, setShowDataBadges] = useState(true);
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
    toast("Seating plan rearranged by pupil data");
  };

  const handleOptimiseInfluences = () => {
    const res = optimiseSeatingForBehaviour(slots, cls.cols, pupilById);
    setSeatingGrid(cls.id, res.slots);
    toast(
      `Seating optimised for behaviour (${res.positivePairsCreated} positive pairs, ${res.negativePairsRemaining} conflict pairs remaining)`
    );
  };

  const handlePreset = (preset: "pairs" | "rows" | "horseshoe" | "groups") => {
    setSeatingGrid(cls.id, applyRoomPreset(cls.pupilIds, cls.rows, cls.cols, preset));
    toast(`Applied ${preset} room layout`);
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
    setModalPupilIds([pupilId]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Exact ClassCharts Class Header (Frames 02, 11, 17, 18) */}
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

          <div className="flex items-center gap-1.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded border border-border bg-cc-surface px-3.5 py-1.5 text-sm text-foreground hover:bg-muted"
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

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded border border-border bg-cc-surface px-3.5 py-1.5 text-sm text-foreground hover:bg-muted"
                >
                  Report <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="center">
                <DropdownMenuItem asChild>
                  <Link to="/analytics">Class &amp; Whole-School Analytics</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/activity">Live Activity Feed</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Link
              to="/classes"
              className="rounded border border-border bg-cc-surface px-3.5 py-1.5 text-sm text-foreground hover:bg-muted"
            >
              End class
            </Link>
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
              title="Show or hide pupil data badges"
              aria-label="Show or hide pupil data badges"
            >
              {showDataBadges ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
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
              title="Flip pupil cards"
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

        {/* Sub-toolbar matching Frames 02 & 17 */}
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
                }}
                className={`inline-flex items-center gap-1.5 hover:text-foreground ${
                  multiMode ? "font-semibold text-cc-blue" : "text-muted-foreground"
                }`}
              >
                <Check className="h-3.5 w-3.5" /> Award multiple pupils
              </button>

              {multiMode && selectedMulti.size > 0 && (
                <button
                  type="button"
                  onClick={() => setModalPupilIds(Array.from(selectedMulti))}
                  className="cc-btn-green rounded px-2.5 py-1 text-xs"
                >
                  Award ({selectedMulti.size}) selected
                </button>
              )}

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

      {/* Seating Plan Grid (Paired desks like Frames 02, 17, 18) */}
      <main className="flex-1 overflow-x-auto p-4 sm:p-6">
        <div className="mx-auto max-w-[1360px]">
          <div className="mb-3 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Drag and drop any pupil card onto another seat or orange desk to rearrange.</span>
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
                        : "bg-cc-orange-desk/85 border border-cc-orange/40"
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

              // AI Influence card background tint (Frames 17 & 18)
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
                  className={`cc-desk-card relative flex flex-col justify-between cursor-pointer select-none overflow-hidden ${pairMargin} ${
                    compactZoom ? "p-1.5 min-h-24" : "p-2 min-h-32"
                  } ${influenceBg} ${
                    isMultiSelected ? "ring-2 ring-cc-blue border-cc-blue" : ""
                  } ${isRandom ? "ring-2 ring-cc-orange border-cc-orange" : ""}`}
                >
                  <div className="flex items-start justify-between gap-1">
                    {showPhotos ? (
                      <PupilAvatar pupil={pupil} size={compactZoom ? "sm" : "md"} />
                    ) : (
                      <div className="h-7" />
                    )}
                    <span
                      className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-xs font-bold text-primary-foreground shadow-xs ${
                        score >= 0 ? "bg-cc-green" : "bg-cc-red"
                      }`}
                    >
                      {score}
                    </span>
                  </div>

                  <div className="mt-1.5 leading-tight">
                    <div className="flex items-center gap-1">
                      <p className="text-xs font-semibold text-foreground truncate">{pupil.firstName}</p>
                      {pupil.pinned && <Pin className="h-2.5 w-2.5 shrink-0 text-cc-orange" />}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{pupil.lastName}</p>
                  </div>

                  {/* Pupil data badges matching frames 02, 06, 17, 18 */}
                  {showDataBadges && (
                    <div className="mt-2 pt-1 border-t border-border/50 flex flex-wrap items-center justify-between gap-1">
                      <div className="flex items-center gap-1 min-h-4">
                        {visibleSet.has("fsm") && pupil.fsm && (
                          <span className="text-[9px] font-bold text-cc-green-deep" title="Free School Meals">
                            FSM
                          </span>
                        )}
                        {visibleSet.has("sen") && pupil.sen && (
                          <span className="text-[9px] font-bold text-cc-blue" title="SEN">
                            SEN
                          </span>
                        )}
                        {visibleSet.has("eal") && pupil.eal && (
                          <Flag className="h-3 w-3 fill-cc-blue text-cc-blue" aria-label="EAL" />
                        )}
                        {visibleSet.has("gifted") && pupil.gifted && (
                          <Star className="h-3 w-3 fill-cc-gold text-cc-gold" aria-label="Gifted" />
                        )}
                        {visibleSet.has("notes") && hasNotes && (
                          <StickyNote className="h-3 w-3 text-cc-blue" aria-label="Has pastoral notes" />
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

          {/* Bottom-right Legend floating strip like Frames 02 & 18 */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded border border-border bg-card/95 px-4 py-2.5 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1"><strong className="text-cc-green-deep">FSM</strong> Free school meals</span>
              <span className="inline-flex items-center gap-1"><strong className="text-cc-blue">SEN</strong> SEN</span>
              <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-cc-gold text-cc-gold" /> Gifted</span>
              <span className="inline-flex items-center gap-1"><Flag className="h-3.5 w-3.5 fill-cc-blue text-cc-blue" /> EAL</span>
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
                Choose different fields
              </button>
            </div>
          </div>
        </div>
      </main>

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

      <RearrangePupilsDialog
        open={rearrangeOpen}
        onOpenChange={setRearrangeOpen}
        onOptimise={handleRearrange}
      />

      <PupilDataDialog open={pupilDataOpen} onOpenChange={setPupilDataOpen} />
    </div>
  );
}