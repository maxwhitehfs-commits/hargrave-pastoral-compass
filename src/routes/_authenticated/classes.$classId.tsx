import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowLeft,
  Award,
  BarChart2,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  Gavel,
  Grid,
  HelpCircle,
  LayoutGrid,
  MessageSquare,
  Pin,
  Printer,
  RotateCw,
  Share2,
  ShieldAlert,
  Shuffle,
  Smile,
  Frown,
  Meh,
  Star,
  Trash2,
  User,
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
    behaviourTypes,
    events,
    recordBehaviourEvent,
    deleteBehaviourEvent,
    getSeatingGrid,
    saveSeatingGrid,
    rooms,
    notes,
    addPupilNote,
    staffName,
  } = useClassCharts();

  const cls = classes.find((c) => c.id === classId) ?? classes[0];
  const classPupils = useMemo(() => {
    if (!cls) return [];
    return pupils.filter((p) => cls.pupilIds.includes(p.id));
  }, [cls, pupils]);

  const pupilById = useMemo(() => {
    const map = new Map<string, Pupil>();
    classPupils.forEach((p) => map.set(p.id, p));
    return map;
  }, [classPupils]);

  const savedSlots = cls ? getSeatingGrid(cls.id) : null;
  const [localSlots, setLocalSlots] = useState<DeskSlot[] | null>(null);

  const slots: DeskSlot[] = useMemo(() => {
    if (localSlots) return localSlots;
    if (savedSlots && savedSlots.length > 0) return savedSlots;
    const initial: DeskSlot[] = [];
    for (let i = 0; i < 32; i++) {
      if (i < classPupils.length) {
        initial.push({ kind: "pupil", pupilId: classPupils[i]!.id });
      } else {
        initial.push({ kind: "empty" });
      }
    }
    return initial;
  }, [localSlots, savedSlots, classPupils]);

  const updateSlots = (newSlots: DeskSlot[]) => {
    setLocalSlots(newSlots);
    if (cls) saveSeatingGrid(cls.id, newSlots);
  };

  const seatedPupilIds = useMemo(() => {
    const ids = new Set<string>();
    slots.forEach((s) => {
      if (s.kind === "pupil") ids.add(s.pupilId);
    });
    return ids;
  }, [slots]);

  const unseatedPupils = useMemo(() => {
    return classPupils.filter((p) => !seatedPupilIds.has(p.id));
  }, [classPupils, seatedPupilIds]);

  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedDeskIndices, setSelectedDeskIndices] = useState<Set<number>>(new Set());
  const [multiAwardPickerOpen, setMultiAwardPickerOpen] = useState(false);
  const [singlePupilForIncident, setSinglePupilForIncident] = useState<Pupil | null>(null);

  const [incidentDetailsOpen, setIncidentDetailsOpen] = useState(false);
  const [incidentBehaviour, setIncidentBehaviour] = useState<BehaviourType | null>(null);
  const [incidentNote, setIncidentNote] = useState("");
  const [incidentOutcome, setIncidentOutcome] = useState("None");
  const [incidentDateTime, setIncidentDateTime] = useState(() => new Date().toISOString().slice(0, 16));

  const [selectedPupilForDrawer, setSelectedPupilForDrawer] = useState<Pupil | null>(null);
  const [drawerTab, setDrawerTab] = useState<"positive" | "negative" | "sen" | "safeguarding" | "notes" | "qa">("positive");
  const [isPinned, setIsPinned] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [safeguardLevel, setSafeguardLevel] = useState("Medium");
  const [safeguardNote, setSafeguardNote] = useState("");

  const [rearrangeOpen, setRearrangeOpen] = useState(false);
  const [rearrangeDropdownOpen, setRearrangeDropdownOpen] = useState(false);
  const [pupilDataOpen, setPupilDataOpen] = useState(false);
  const [onReportOpen, setOnReportOpen] = useState(false);
  const [endClassReportOpen, setEndClassReportOpen] = useState(false);
  const [detentionDialogOpen, setDetentionDialogOpen] = useState(false);
  const [unseatedDrawerOpen, setUnseatedDrawerOpen] = useState(false);
  const [showInfluences, setShowInfluences] = useState(false);
  const [projectorMode, setProjectorMode] = useState(false);

  const [editLayoutMode, setEditLayoutMode] = useState(false);
  const [layoutTool, setLayoutTool] = useState<"single" | "double" | "pod4" | "aisle" | "clear">("single");

  const [swapFirstIndex, setSwapFirstIndex] = useState<number | null>(null);
  const [randomHighlightedPupilId, setRandomHighlightedPupilId] = useState<string | null>(null);

  const positiveBehaviours = useMemo(() => behaviourTypes.filter((b) => b.polarity === "positive"), [behaviourTypes]);
  const negativeBehaviours = useMemo(() => behaviourTypes.filter((b) => b.polarity === "negative"), [behaviourTypes]);

  const activeIncidentPupils: Pupil[] = useMemo(() => {
    if (singlePupilForIncident) return [singlePupilForIncident];
    const result: Pupil[] = [];
    selectedDeskIndices.forEach((idx) => {
      const slot = slots[idx];
      if (slot?.kind === "pupil") {
        const p = pupilById.get(slot.pupilId);
        if (p) result.push(p);
      }
    });
    return result;
  }, [singlePupilForIncident, selectedDeskIndices, slots, pupilById]);

  const handleDeskClick = (index: number) => {
    if (editLayoutMode) {
      const copy = [...slots];
      if (layoutTool === "aisle") copy[index] = { kind: "aisle" };
      else if (layoutTool === "clear") copy[index] = { kind: "empty" };
      else copy[index] = { kind: "empty" };
      updateSlots(copy);
      return;
    }

    if (swapFirstIndex !== null) {
      const copy = [...slots];
      const temp = copy[swapFirstIndex]!;
      copy[swapFirstIndex] = copy[index]!;
      copy[index] = temp;
      updateSlots(copy);
      setSwapFirstIndex(null);
      toast.success("Seats swapped");
      return;
    }

    if (multiSelectMode) {
      const slot = slots[index];
      if (slot?.kind !== "pupil") return;
      const next = new Set(selectedDeskIndices);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      setSelectedDeskIndices(next);
      return;
    }

    const slot = slots[index];
    if (slot?.kind === "pupil") {
      const p = pupilById.get(slot.pupilId);
      if (p) {
        setSelectedPupilForDrawer(p);
        setDrawerTab("positive");
      }
    }
  };

  const handleToggleSelectAll = () => {
    if (selectedDeskIndices.size > 0) {
      setSelectedDeskIndices(new Set());
    } else {
      const all = new Set<number>();
      slots.forEach((s, idx) => {
        if (s.kind === "pupil") all.add(idx);
      });
      setSelectedDeskIndices(all);
    }
  };

  const handleSelectBehaviourForIncident = (behaviour: BehaviourType) => {
    setIncidentBehaviour(behaviour);
    setIncidentNote("");
    setIncidentOutcome("None");
    setIncidentDateTime(new Date().toISOString().slice(0, 16));
    setMultiAwardPickerOpen(false);
    setSelectedPupilForDrawer(null);
    setIncidentDetailsOpen(true);
  };

  const handleDirectAward = (pupil: Pupil, behaviour: BehaviourType) => {
    recordBehaviourEvent({
      pupilId: pupil.id,
      behaviourTypeId: behaviour.id,
      classId: cls.id,
      note: "",
    });
    toast.success(`${behaviour.name} awarded to ${pupil.firstName}`);
  };

  const handleSaveAndCloseIncident = () => {
    if (!incidentBehaviour) return;
    activeIncidentPupils.forEach((pupil) => {
      recordBehaviourEvent({
        pupilId: pupil.id,
        behaviourTypeId: incidentBehaviour.id,
        classId: cls.id,
        note: incidentNote ? `[Outcome: ${incidentOutcome}] ${incidentNote}` : incidentOutcome !== "None" ? `[Outcome: ${incidentOutcome}]` : "",
      });
    });
    toast.success(`Awarded ${incidentBehaviour.name} to ${activeIncidentPupils.length} pupil(s)`);
    setIncidentDetailsOpen(false);
    setSinglePupilForIncident(null);
    setIncidentBehaviour(null);
    if (multiSelectMode) setSelectedDeskIndices(new Set());
  };

  const handleSaveAndContinueIncident = () => {
    if (!incidentBehaviour) return;
    activeIncidentPupils.forEach((pupil) => {
      recordBehaviourEvent({
        pupilId: pupil.id,
        behaviourTypeId: incidentBehaviour.id,
        classId: cls.id,
        note: incidentNote ? `[Outcome: ${incidentOutcome}] ${incidentNote}` : incidentOutcome !== "None" ? `[Outcome: ${incidentOutcome}]` : "",
      });
    });
    toast.success(`Awarded ${incidentBehaviour.name}`);
    setIncidentDetailsOpen(false);
    setIncidentNote("");
    setIncidentOutcome("None");
    setMultiAwardPickerOpen(true);
  };

  const handlePickRandom = () => {
    if (classPupils.length === 0) return;
    const pick = classPupils[Math.floor(Math.random() * classPupils.length)]!;
    setRandomHighlightedPupilId(pick.id);
    setSelectedPupilForDrawer(pick);
    setDrawerTab("positive");
    toast.info(`Random pupil selected: ${pick.firstName} ${pick.lastName}`);
  };

  const handleUnseatAll = () => {
    const cleared = slots.map((s) => (s.kind === "pupil" ? ({ kind: "empty" } as DeskSlot) : s));
    updateSlots(cleared);
    toast.info("All pupils unseated");
  };

  const handleAutoSeatAll = () => {
    const copy = [...slots];
    let pupilIdx = 0;
    for (let i = 0; i < copy.length; i++) {
      if (copy[i]?.kind === "empty" && pupilIdx < unseatedPupils.length) {
        copy[i] = { kind: "pupil", pupilId: unseatedPupils[pupilIdx]!.id };
        pupilIdx++;
      }
    }
    updateSlots(copy);
    toast.success(`Auto-seated ${pupilIdx} pupils`);
  };

  const handleApplyPreset = (preset: "rows" | "pairs" | "groups" | "horseshoe") => {
    const newSlots = applyRoomPreset(preset, classPupils);
    updateSlots(newSlots);
    toast.success(`Layout changed to ${preset}`);
  };

  if (!cls) {
    return <div className="p-8 text-center text-gray-500">Loading class...</div>;
  }

  return (
    <div className="flex h-[calc(100vh-48px)] flex-col bg-[#f0f2f5] select-none">
      {/* CLASSCHARTS SUB-HEADER ROW 1 */}
      <div className="border-b border-gray-200 bg-white px-4 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
        <div className="flex items-center gap-3">
          <span className="text-sm font-black text-gray-900">
            Class: {cls.name}
          </span>

          {/* Room Dropdown Button */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded border border-gray-300 bg-gray-50 hover:bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-700 shadow-2xs"
              >
                <span>Room: {cls.room}</span>
                <ChevronDown className="h-3 w-3 text-gray-500" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="text-xs w-48 bg-white border border-gray-200">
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

          {/* Award Multiple Toggle */}
          <button
            type="button"
            onClick={() => {
              setMultiSelectMode(!multiSelectMode);
              if (multiSelectMode) setSelectedDeskIndices(new Set());
            }}
            className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-bold shadow-2xs transition-all ${
              multiSelectMode
                ? "bg-[#d32f2f] border-[#c62828] text-white"
                : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
            }`}
          >
            <Check className="h-3 w-3" />
            <span>Award multiple</span>
          </button>

          {/* Attendance */}
          <button
            type="button"
            onClick={() => toast.info("Attendance register")}
            className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white hover:bg-gray-50 px-2.5 py-1 text-xs font-bold text-gray-700 shadow-2xs"
          >
            <Calendar className="h-3 w-3 text-gray-500" />
            <span>Attendance</span>
          </button>

          {/* Random Pupil */}
          <button
            type="button"
            onClick={handlePickRandom}
            className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white hover:bg-gray-50 px-2.5 py-1 text-xs font-bold text-gray-700 shadow-2xs"
          >
            <User className="h-3 w-3 text-gray-500" />
            <span>Random</span>
          </button>
        </div>

        {/* Right side: Eye Projector, Print, End Class */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setProjectorMode(!projectorMode);
              toast.info(projectorMode ? "Projector view off" : "Projector view on (tags hidden)");
            }}
            className={`p-1.5 rounded border shadow-2xs ${
              projectorMode ? "bg-blue-600 border-blue-600 text-white" : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
            }`}
            title="Toggle Projector Display"
          >
            {projectorMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="p-1.5 rounded border border-gray-300 bg-white hover:bg-gray-50 text-gray-600 shadow-2xs"
            title="Print Seating Plan"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setEndClassReportOpen(true)}
            className="inline-flex items-center gap-1 rounded bg-[#f57c00] hover:bg-[#ef6c00] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition-all"
          >
            <span>End class</span>
          </button>
        </div>
      </div>

      {/* CLASSCHARTS SUB-HEADER ROW 2 */}
      <div className="border-b border-gray-200 bg-[#fbfbfb] px-4 py-1.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          {/* Rearrange Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white hover:bg-gray-50 px-2 py-1 font-bold text-gray-700 shadow-2xs"
              >
                <Shuffle className="h-3 w-3 text-gray-500" />
                <span>Rearrange</span>
                <ChevronDown className="h-3 w-3 text-gray-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="text-xs w-48 bg-white border border-gray-200">
              <DropdownMenuItem onClick={() => setRearrangeOpen(true)}>
                Rearrange by Criteria...
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleAutoSeatAll}>
                Auto-seat Unseated Pupils
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleUnseatAll} className="text-red-600 font-bold">
                Unseat All Pupils
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Influences Toggle */}
          <button
            type="button"
            onClick={() => {
              setShowInfluences(!showInfluences);
              toast.info(showInfluences ? "Influences hidden" : "Showing pupil interaction influences");
            }}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-bold shadow-2xs ${
              showInfluences ? "bg-purple-100 border-purple-400 text-purple-900" : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
            }`}
          >
            <Share2 className="h-3 w-3" />
            <span>Influences</span>
          </button>

          {/* Detentions Quick Action */}
          <button
            type="button"
            onClick={() => setDetentionDialogOpen(true)}
            className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white hover:bg-gray-50 px-2 py-1 font-bold text-gray-700 shadow-2xs"
          >
            <Gavel className="h-3 w-3 text-amber-600" />
            <span>Detention</span>
          </button>
        </div>

        {/* Pink show unseated pupils tab */}
        <button
          type="button"
          onClick={() => setUnseatedDrawerOpen(!unseatedDrawerOpen)}
          className="rounded border border-pink-400 bg-pink-100 hover:bg-pink-200 px-2.5 py-1 font-bold text-pink-900 text-[11px] shadow-2xs"
        >
          {unseatedDrawerOpen ? "hide unseated pupils" : "show unseated pupils"}
          {unseatedPupils.length > 0 && (
            <span className="ml-1 rounded-full bg-pink-600 px-1.5 text-[9px] text-white">
              {unseatedPupils.length}
            </span>
          )}
        </button>
      </div>

      {/* MULTI-SELECT FLOATING ACTION BAR */}
      {multiSelectMode && (
        <div className="bg-[#f2dede] border-b border-[#ebccd1] text-[#a94442] px-4 py-2 flex items-center justify-between text-xs font-bold animate-in fade-in duration-150">
          <div className="flex items-center gap-3">
            <span>{selectedDeskIndices.size} pupil(s) selected</span>
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="underline hover:text-black"
            >
              {selectedDeskIndices.size > 0 ? "Select None" : "Select All"}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (selectedDeskIndices.size === 0) {
                  toast.error("Please click pupils on the seating plan first");
                  return;
                }
                setSinglePupilForIncident(null);
                setMultiAwardPickerOpen(true);
              }}
              className="rounded bg-[#d32f2f] hover:bg-[#c62828] text-white px-3 py-1 text-xs font-bold shadow-2xs"
            >
              Choose award
            </button>
            <button
              type="button"
              onClick={() => {
                setMultiSelectMode(false);
                setSelectedDeskIndices(new Set());
              }}
              className="text-gray-600 hover:text-gray-900 px-2 py-1"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* FRONT OF CLASS */}
      <div className="mx-auto max-w-xl py-2 w-full px-4">
        <div className="rounded border border-gray-300 bg-white/70 py-1 text-center text-[10px] font-extrabold tracking-widest text-gray-500 uppercase">
          Front of Class / Whiteboard
        </div>
      </div>

      {/* MAIN SEATING GRID (NO POSITIVE/NEGATIVE POINT CIRCLES ON DESKS) */}
      <main className="flex-1 overflow-auto p-4">
        <div className="mx-auto max-w-7xl grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
          {slots.map((slot, index) => {
            if (slot.kind === "aisle") {
              return (
                <div
                  key={index}
                  onClick={() => handleDeskClick(index)}
                  className={`min-h-[105px] rounded border border-dashed flex items-center justify-center ${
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
                  className={`min-h-[105px] rounded-md border-2 border-dashed flex flex-col items-center justify-center p-2 text-center transition-colors ${
                    editLayoutMode
                      ? "border-blue-400 bg-blue-50/30 hover:bg-blue-100/50 cursor-pointer"
                      : "border-gray-300 bg-white/50 hover:bg-white cursor-pointer"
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
                className={`relative min-h-[105px] rounded-md border p-2 shadow-2xs transition-all flex flex-col justify-between cursor-pointer select-none bg-white hover:shadow-sm ${
                  isSelected
                    ? "border-red-600 ring-2 ring-red-600 bg-red-50/10"
                    : isRandomPick
                    ? "border-amber-500 ring-2 ring-amber-500 bg-amber-50/20"
                    : isSwapFirst
                    ? "border-blue-500 ring-2 ring-blue-500 bg-blue-50/10"
                    : "border-gray-300 hover:border-gray-400"
                }`}
              >
                {/* Top: Avatar only (positive and negative circles removed from desks as requested) */}
                <div className="flex items-start justify-between">
                  <PupilAvatar pupil={p} size="sm" />
                </div>

                {/* Middle: Stacked First & Last Name */}
                <div className="my-1">
                  <div className="text-xs font-extrabold text-gray-900 leading-tight truncate">
                    {p.firstName}
                  </div>
                  <div className="text-xs font-bold text-gray-700 leading-tight truncate">
                    {p.lastName}
                  </div>
                </div>

                {/* Bottom row: Indicators */}
                {!projectorMode && (
                  <div className="flex items-center gap-1 text-[9px] font-bold">
                    {p.fsm && (
                      <span className="inline-flex items-center justify-center h-4 px-1 rounded bg-[#fff9c4] text-[#f57f17] border border-[#fbc02d]/40 text-[9px]">
                        😊 PP
                      </span>
                    )}
                    {p.sen && (
                      <span className="inline-flex items-center justify-center h-4 px-1 rounded bg-[#3f51b5] text-white text-[9px]">
                        13.2
                      </span>
                    )}
                    <span className="inline-flex items-center justify-center h-4 px-1 rounded bg-gray-100 text-gray-600 text-[8px]">
                      {p.formGroup}
                    </span>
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

            <div className="overflow-y-auto p-5 space-y-5">
              <div>
                <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-600 inline-block" />
                  Positive Behaviours
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {positiveBehaviours.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleSelectBehaviourForIncident(b)}
                      className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70 p-2.5 text-left transition-all"
                    >
                      <BehaviourIcon name={b.icon} className="h-5 w-5 text-emerald-700 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">{b.name}</p>
                        <p className="text-[10px] text-emerald-700 font-extrabold">+{b.points} pt</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-rose-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-600 inline-block" />
                  Negative Behaviours
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {negativeBehaviours.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleSelectBehaviourForIncident(b)}
                      className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50/50 hover:bg-rose-100/70 p-2.5 text-left transition-all"
                    >
                      <BehaviourIcon name={b.icon} className="h-5 w-5 text-rose-700 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">{b.name}</p>
                        <p className="text-[10px] text-rose-700 font-extrabold">{b.points} pt</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INCIDENT DETAILS MODAL (CENTERED) */}
      {incidentDetailsOpen && incidentBehaviour && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-xl bg-white border border-gray-300 shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#1e88e5] text-white px-5 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">
                Add details to the incident ({activeIncidentPupils.length} Pupil{activeIncidentPupils.length === 1 ? "" : "s"})
              </span>
              <button
                type="button"
                onClick={() => setIncidentDetailsOpen(false)}
                className="rounded p-1 hover:bg-white/20 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="rounded-lg bg-gray-50 border border-gray-200 p-3 flex items-center gap-2.5">
                <BehaviourIcon name={incidentBehaviour.icon} className="h-5 w-5 text-blue-600 shrink-0" />
                <div>
                  <p className="font-bold text-gray-900">{incidentBehaviour.name}</p>
                  <p className="text-[11px] text-gray-500">
                    Awarding {incidentBehaviour.polarity === "positive" ? `+${incidentBehaviour.points}` : incidentBehaviour.points} point(s)
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  Incident Note / Comment
                </label>
                <textarea
                  rows={3}
                  value={incidentNote}
                  onChange={(e) => setIncidentNote(e.target.value)}
                  placeholder="Enter details about this incident..."
                  className="w-full rounded-md border border-gray-300 p-2 text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    Outcome
                  </label>
                  <select
                    value={incidentOutcome}
                    onChange={(e) => setIncidentOutcome(e.target.value)}
                    className="w-full rounded-md border border-gray-300 p-2 text-xs focus:border-blue-500 focus:outline-none bg-white"
                  >
                    <option value="None">None</option>
                    <option value="Verbal Warning">Verbal Warning</option>
                    <option value="Moved Seat">Moved Seat</option>
                    <option value="Detention Issued">Detention Issued</option>
                    <option value="Parent Contacted">Parent Contacted</option>
                    <option value="Referred to Pastoral">Referred to Pastoral</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={incidentDateTime}
                    onChange={(e) => setIncidentDateTime(e.target.value)}
                    className="w-full rounded-md border border-gray-300 p-2 text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    toast.info(`Incident referred to Pastoral Lead`);
                    handleSaveAndCloseIncident();
                  }}
                  className="text-amber-700 hover:text-amber-800 font-bold text-[11px] underline"
                >
                  Refer Incident
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveAndContinueIncident}
                    className="rounded border border-gray-300 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 font-bold text-gray-700 transition-colors"
                  >
                    Save & continue
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAndCloseIncident}
                    className="rounded bg-[#1e88e5] hover:bg-[#1565c0] text-white px-4 py-1.5 font-bold shadow-2xs transition-colors"
                  >
                    Save & close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AUTHENTIC CLASSCHARTS PUPIL MODAL / SIDEBAR (MATCHES IMAGE-6.PNG) */}
      {selectedPupilForDrawer && !incidentDetailsOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[500px] bg-white border-l border-gray-300 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
          {/* 1. Solid Blue Header with Close Button */}
          <div className="bg-[#1e88e5] px-4 py-2.5 flex items-center justify-end">
            <button
              type="button"
              onClick={() => setSelectedPupilForDrawer(null)}
              className="text-white hover:text-gray-200 transition-colors"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* 2. Pupil Profile Row: Avatar, Points Badges, Name with Line, Pinned & Group Icons */}
          <div className="p-4 bg-white flex items-center justify-between gap-3 border-b border-gray-100">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <PupilAvatar pupil={selectedPupilForDrawer} size="md" />

              {/* Stacked Green and Red Points Circles (From Image) */}
              <div className="flex flex-col gap-1 shrink-0">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#2e7d32] text-[10px] font-extrabold text-white shadow-2xs">
                  {selectedPupilForDrawer.positiveScore ?? Math.max(0, selectedPupilForDrawer.behaviourScore)}
                </span>
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#e91e63] text-[10px] font-extrabold text-white shadow-2xs">
                  {selectedPupilForDrawer.negativeScore ?? (selectedPupilForDrawer.behaviourScore < 0 ? selectedPupilForDrawer.behaviourScore : 0)}
                </span>
              </div>

              {/* Pupil Name with Horizontal Line */}
              <div className="flex-1 flex items-center gap-2 min-w-0">
                <span className="text-base font-semibold text-gray-800 truncate">
                  {selectedPupilForDrawer.firstName} {selectedPupilForDrawer.lastName}
                </span>
                <div className="flex-1 h-px bg-gray-200 min-w-4" />
              </div>
            </div>

            {/* Far Right Action Icons: Pinned and Group */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsPinned(!isPinned);
                  toast.success(isPinned ? "Unpinned pupil" : "Pupil pinned to quick awards");
                }}
                className="flex flex-col items-center text-[#2e7d32] hover:opacity-80 transition-opacity"
              >
                <div className="relative">
                  <User className="h-6 w-6" />
                  <Pin className="h-3 w-3 absolute -top-1 -right-1 text-amber-500 fill-amber-500" />
                </div>
                <span className="text-[9px] font-bold mt-0.5">Pinned</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMultiSelectMode(true);
                  setSelectedPupilForDrawer(null);
                  toast.info("Switched to group award mode");
                }}
                className="flex flex-col items-center text-[#2e7d32] hover:opacity-80 transition-opacity"
              >
                <Users className="h-6 w-6" />
              </button>
            </div>
          </div>

          {/* 3. Behaviour Policy Tabs: Positive, Negative, SEN, Safeguarding, Notes, Q+A */}
          <div className="px-4 pt-2 border-b border-gray-200 bg-white flex items-center justify-between gap-1 overflow-x-auto text-xs">
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerTab("positive")}
                className={`px-4 py-2 font-bold rounded-t transition-colors ${
                  drawerTab === "positive"
                    ? "bg-[#2e7d32] text-white shadow-2xs"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Positive
              </button>

              <button
                type="button"
                onClick={() => setDrawerTab("negative")}
                className={`px-4 py-2 font-bold rounded-t transition-colors ${
                  drawerTab === "negative"
                    ? "bg-[#e91e63] text-white shadow-2xs"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Negative
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerTab("sen")}
                className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
                  drawerTab === "sen"
                    ? "bg-orange-50 border-orange-400 text-[#e65100]"
                    : "border-gray-200 text-[#e65100] hover:bg-orange-50/50"
                }`}
              >
                SEN
              </button>

              <button
                type="button"
                onClick={() => setDrawerTab("safeguarding")}
                className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
                  drawerTab === "safeguarding"
                    ? "bg-orange-50 border-orange-400 text-[#e65100]"
                    : "border-gray-200 text-[#e65100] hover:bg-orange-50/50"
                }`}
              >
                Safeguarding
              </button>

              <button
                type="button"
                onClick={() => setDrawerTab("notes")}
                className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
                  drawerTab === "notes"
                    ? "bg-orange-50 border-orange-400 text-[#e65100]"
                    : "border-gray-200 text-[#e65100] hover:bg-orange-50/50"
                }`}
              >
                Notes
              </button>

              <button
                type="button"
                onClick={() => setDrawerTab("qa")}
                className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors ${
                  drawerTab === "qa"
                    ? "bg-orange-50 border-orange-400 text-[#e65100]"
                    : "border-gray-200 text-[#e65100] hover:bg-orange-50/50"
                }`}
              >
                Q+A
              </button>
            </div>
          </div>

          {/* 4. Main Drawer Body (Policy Buttons & Activity Feed) */}
          <div className="flex-1 overflow-y-auto">
            {/* POSITIVE OR NEGATIVE BEHAVIOUR POLICY AWARDS */}
            {(drawerTab === "positive" || drawerTab === "negative") && (
              <div className="p-4 bg-white">
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                  {(drawerTab === "positive" ? positiveBehaviours : negativeBehaviours).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSinglePupilForIncident(selectedPupilForDrawer);
                        handleSelectBehaviourForIncident(b);
                      }}
                      className="group flex flex-col items-center justify-center p-2 rounded border border-gray-200 bg-white hover:shadow-md transition-all text-center aspect-square"
                    >
                      <div className="relative mb-1">
                        <span
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-white font-extrabold text-sm shadow-2xs ${
                            drawerTab === "positive" ? "bg-[#4caf50]" : "bg-[#f44336]"
                          }`}
                        >
                          {b.points > 0 ? b.points : Math.abs(b.points)}
                        </span>
                        <Briefcase className="h-3 w-3 absolute -top-1 -right-1 text-gray-500" />
                      </div>
                      <span className="text-[10px] font-bold text-gray-700 leading-tight line-clamp-1">
                        {b.name}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Coloured border dividing awards from activity feed */}
                <div
                  className={`mt-4 border-b-2 ${
                    drawerTab === "positive" ? "border-[#4caf50]" : "border-[#f44336]"
                  }`}
                />
              </div>
            )}

            {/* SEN TAB VIEW */}
            {drawerTab === "sen" && (
              <div className="p-5 space-y-4 text-xs">
                <div className="rounded-lg bg-orange-50 border border-orange-200 p-3">
                  <h4 className="font-bold text-orange-900 mb-1">Special Educational Needs (SEN) Profile</h4>
                  <p className="text-orange-800">
                    Category: {selectedPupilForDrawer.sen ? "SEN Support (Code 13.2)" : "No identified SEN requirements"}
                  </p>
                </div>
                <div className="rounded-md border border-gray-200 p-3 bg-white space-y-2">
                  <p className="font-bold text-gray-800">Classroom Strategies:</p>
                  <ul className="list-disc list-inside text-gray-600 space-y-1">
                    <li>Allow extra processing time for written prompts.</li>
                    <li>Provide visual step-by-step checklists.</li>
                    <li>Regular check-ins during independent task time.</li>
                  </ul>
                </div>
              </div>
            )}

            {/* SAFEGUARDING TAB VIEW */}
            {drawerTab === "safeguarding" && (
              <div className="p-5 space-y-4 text-xs">
                <div className="rounded-lg bg-red-50 border border-red-200 p-3">
                  <h4 className="font-bold text-red-900 mb-1 flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 text-red-600" />
                    Log Safeguarding Concern
                  </h4>
                  <p className="text-red-800 text-[11px]">
                    This entry will notify the Designated Safeguarding Lead (DSL) immediately.
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Severity Level</label>
                  <select
                    value={safeguardLevel}
                    onChange={(e) => setSafeguardLevel(e.target.value)}
                    className="w-full rounded border border-gray-300 p-2 text-xs bg-white"
                  >
                    <option value="Low">Low (General Observation / Note)</option>
                    <option value="Medium">Medium (Concerning Change / Wellbeing)</option>
                    <option value="High">High (Immediate Safeguarding Incident)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Details of Concern</label>
                  <textarea
                    rows={4}
                    value={safeguardNote}
                    onChange={(e) => setSafeguardNote(e.target.value)}
                    placeholder="Describe facts, observations, or student disclosures..."
                    className="w-full rounded border border-gray-300 p-2 text-xs focus:outline-none focus:border-red-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!safeguardNote.trim()) {
                      toast.error("Please enter concern details");
                      return;
                    }
                    addPupilNote(selectedPupilForDrawer.id, `[SAFEGUARDING - ${safeguardLevel}] ${safeguardNote}`);
                    toast.success("Safeguarding concern logged and forwarded to DSL");
                    setSafeguardNote("");
                    setDrawerTab("positive");
                  }}
                  className="w-full rounded bg-red-600 hover:bg-red-700 text-white font-bold py-2 shadow-2xs"
                >
                  Submit Safeguarding Record
                </button>
              </div>
            )}

            {/* NOTES TAB VIEW */}
            {drawerTab === "notes" && (
              <div className="p-5 space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Add Teacher / Pastoral Note</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newNoteContent}
                      onChange={(e) => setNewNoteContent(e.target.value)}
                      placeholder="Type a note about this lesson..."
                      className="flex-1 rounded border border-gray-300 px-3 py-1.5 text-xs focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newNoteContent.trim()) return;
                        addPupilNote(selectedPupilForDrawer.id, newNoteContent);
                        toast.success("Note saved");
                        setNewNoteContent("");
                      }}
                      className="rounded bg-[#1e88e5] hover:bg-[#1565c0] text-white px-3 py-1.5 font-bold"
                    >
                      Add Note
                    </button>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <h4 className="font-bold text-gray-800">Pupil Note History:</h4>
                  {notes
                    .filter((n) => n.pupilId === selectedPupilForDrawer.id)
                    .map((n) => (
                      <div key={n.id} className="p-2.5 rounded border border-gray-200 bg-gray-50 text-gray-700">
                        <p className="text-xs">{n.content}</p>
                        <p className="text-[10px] text-gray-400 mt-1">{new Date(n.createdAt).toLocaleDateString()}</p>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Q+A TAB VIEW */}
            {drawerTab === "qa" && (
              <div className="p-5 space-y-4 text-xs">
                <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
                  <h4 className="font-bold text-blue-900 mb-1">Lesson Question & Answer Tracker</h4>
                  <p className="text-blue-800">Track class contributions and questions asked.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      recordBehaviourEvent({
                        pupilId: selectedPupilForDrawer.id,
                        behaviourTypeId: positiveBehaviours[0]?.id ?? "positive-1",
                        classId: cls.id,
                        note: `${selectedPupilForDrawer.firstName} answered a question correctly in ${cls.name} asked by ${staffName}`,
                      });
                      toast.success("Correct answer recorded");
                    }}
                    className="p-3 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold text-center"
                  >
                    + Correct Answer
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      recordBehaviourEvent({
                        pupilId: selectedPupilForDrawer.id,
                        behaviourTypeId: positiveBehaviours[1]?.id ?? "positive-2",
                        classId: cls.id,
                        note: `${selectedPupilForDrawer.firstName} volunteered an answer in ${cls.name}`,
                      });
                      toast.success("Participation recorded");
                    }}
                    className="p-3 rounded-lg border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold text-center"
                  >
                    + Participation / Attempt
                  </button>
                </div>
              </div>
            )}

            {/* 5. ACTIVITY FEED (MATCHES IMAGE-6.PNG LIST) */}
            <div className="p-4 bg-white space-y-3">
              {/* Blue Centered Date Header */}
              <div className="text-center">
                <span className="text-xs font-bold text-[#1e88e5]">
                  {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
                </span>
              </div>

              {/* Event rows */}
              <div className="divide-y divide-gray-100">
                {events
                  .filter((e) => e.pupilId === selectedPupilForDrawer.id)
                  .map((e) => {
                    const b = behaviourTypes.find((bt) => bt.id === e.behaviourTypeId);
                    const isPositive = b?.polarity === "positive";

                    return (
                      <div key={e.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {/* Pupil Avatar with Badge */}
                          <div className="relative shrink-0">
                            <PupilAvatar pupil={selectedPupilForDrawer} size="sm" />
                            <span
                              className={`absolute -top-1 -right-1 inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-extrabold text-white shadow-2xs ${
                                isPositive ? "bg-[#4caf50]" : "bg-[#f44336]"
                              }`}
                            >
                              {isPositive ? `+${b?.points ?? 1}` : `${b?.points ?? -1}`}
                            </span>
                          </div>

                          {/* Event Text */}
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-gray-900">
                              {selectedPupilForDrawer.firstName} {selectedPupilForDrawer.lastName}
                            </p>
                            <p className="text-[11px] text-gray-600 truncate">
                              <span className="font-semibold text-gray-800">{b?.name ?? "Award"}</span>{" "}
                              awarded in {cls.name} by {staffName} in Room {cls.room}
                            </p>
                          </div>
                        </div>

                        {/* Timestamp, Star & Trash Can */}
                        <div className="flex items-center gap-2 shrink-0 text-gray-400">
                          <span className="text-[11px] text-gray-500 font-medium">
                            {new Date(e.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                          <button type="button" className="hover:text-amber-500">
                            <Star className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteBehaviourEvent(e.id);
                              toast.success("Event removed from activity feed");
                            }}
                            className="hover:text-red-600"
                            title="Delete event"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UNSEATED PUPILS DRAWER */}
      {unseatedDrawerOpen && (
        <div className="fixed top-12 right-0 bottom-0 z-40 w-72 bg-white border-l border-gray-300 shadow-2xl p-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-gray-200">
            <h3 className="font-bold text-xs text-gray-900 uppercase">Unseated Pupils</h3>
            <button
              type="button"
              onClick={() => setUnseatedDrawerOpen(false)}
              className="text-gray-400 hover:text-gray-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto py-3 space-y-2">
            {unseatedPupils.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-6">All pupils are seated.</p>
            ) : (
              unseatedPupils.map((p) => (
                <div
                  key={p.id}
                  className="rounded-md border border-gray-200 bg-gray-50 p-2 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <PupilAvatar pupil={p} size="sm" />
                    <span className="text-xs font-bold text-gray-800">{p.firstName} {p.lastName}</span>
                  </div>
                </div>
              ))
            )}
          </div>
          <button
            type="button"
            onClick={handleAutoSeatAll}
            className="w-full rounded bg-[#1e88e5] text-white py-2 text-xs font-bold shadow-2xs hover:bg-[#1565c0]"
          >
            Auto-seat all
          </button>
        </div>
      )}

      {/* DIALOGS */}
      <RearrangePupilsDialog
        open={rearrangeOpen}
        onOpenChange={setRearrangeOpen}
        classPupils={classPupils}
        currentSlots={slots}
        onApplyNewSlots={updateSlots}
      />

      <EndClassReportDialog
        open={endClassReportOpen}
        onOpenChange={setEndClassReportOpen}
        classId={cls.id}
        className={cls.name}
        classPupils={classPupils}
        onCloseToHome={() => navigate({ to: "/classes" })}
      />

      <DetentionDialog
        open={detentionDialogOpen}
        onOpenChange={setDetentionDialogOpen}
        initialPupilId={activeIncidentPupils[0]?.id}
      />
    </div>
  );
}
