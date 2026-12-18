import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  CheckSquare,
  ChevronDown,
  Clock,
  Eye,
  Filter,
  Grid,
  Info,
  Maximize2,
  Minimize2,
  Minus,
  MessageSquare,
  Pin,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Shield,
  Shuffle,
  Trash2,
  TrendingUp,
  User,
  UserCheck,
  UserPlus,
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

export const Route = createFileRoute("/_authenticated/classes/$classId")({
  component: ClassDetailView,
});

function ClassDetailView() {
  const { classId } = Route.useParams();
  const navigate = useNavigate();

  const {
    classById,
    pupilById,
    behaviourTypes,
    awardBehaviour,
    events,
    deleteBehaviourEvent,
    addPupilNote,
    getSeatingGrid,
    setSeatingGrid,
  } = useClassCharts();

  const cls = classById.get(classId);

  // Layout & UI States
  const [multiAwardMode, setMultiAwardMode] = useState(false);
  const [selectedPupilIds, setSelectedPupilIds] = useState<string[]>([]);
  const [selectedPupilForDrawer, setSelectedPupilForDrawer] = useState<any>(null);
  const [awardLayoutMode, setAwardLayoutMode] = useState<"drawer" | "center">("center");
  const [drawerTab, setDrawerTab] = useState<"positive" | "negative" | "history" | "notes">("positive");
  const [isPinned, setIsPinned] = useState(false);

  // Dialog States
  const [awardModalOpen, setAwardModalOpen] = useState(false);
  const [endClassReportOpen, setEndClassReportOpen] = useState(false);
  const [detentionDialogOpen, setDetentionDialogOpen] = useState(false);
  const [pupilDataOpen, setPupilDataOpen] = useState(false);
  const [rearrangeOpen, setRearrangeOpen] = useState(false);
  const [onReportOpen, setOnReportOpen] = useState(false);
  const [unseatedDrawerOpen, setUnseatedDrawerOpen] = useState(false);

  // Incident Details Modal States
  const [incidentDetailsOpen, setIncidentDetailsOpen] = useState(false);
  const [activeIncidentPupils, setActiveIncidentPupils] = useState<any[]>([]);
  const [pendingBehaviour, setPendingBehaviour] = useState<any>(null);
  const [incidentNote, setIncidentNote] = useState("");
  const [incidentOutcome, setIncidentOutcome] = useState("Warning issued");
  const [incidentDateTime, setIncidentDateTime] = useState(
    new Date().toISOString().slice(0, 16)
  );

  // Class Pupils & Seating Slots
  const classPupils = useMemo(() => {
    if (!cls) return [];
    return cls.pupilIds.map((id) => pupilById.get(id)).filter(Boolean);
  }, [cls, pupilById]);

  const slots = useMemo(() => {
    if (!cls) return [];
    return getSeatingGrid(cls.id);
  }, [cls, getSeatingGrid]);

  const updateSlots = (newSlots: any) => {
    if (!cls) return;
    setSeatingGrid(cls.id, newSlots);
  };

  const seatedPupilIds = useMemo(() => {
    return new Set(slots.filter((s: any) => s.type === "pupil").map((s: any) => s.pupilId));
  }, [slots]);

  const unseatedPupils = useMemo(() => {
    return classPupils.filter((p: any) => !seatedPupilIds.has(p.id));
  }, [classPupils, seatedPupilIds]);

  if (!cls) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-gray-800">Class not found</h2>
        <button
          type="button"
          onClick={() => navigate({ to: "/classes" })}
          className="mt-4 px-4 py-2 bg-[#1e88e5] text-white rounded text-sm font-bold"
        >
          Back to Classes
        </button>
      </div>
    );
  }

  // Action Handlers
  const handlePupilClick = (pupil: any) => {
    if (multiAwardMode) {
      setSelectedPupilIds((prev) =>
        prev.includes(pupil.id) ? prev.filter((id) => id !== pupil.id) : [...prev, pupil.id]
      );
    } else {
      setSelectedPupilForDrawer(pupil);
      setDrawerTab("positive");
    }
  };

  const setSinglePupilForIncident = (pupil: any) => {
    setActiveIncidentPupils([pupil]);
  };

  const handleSelectBehaviourForIncident = (b: any) => {
    setPendingBehaviour(b);
    setIncidentDetailsOpen(true);
  };

  const handleSaveAndCloseIncident = () => {
    if (!pendingBehaviour) return;
    activeIncidentPupils.forEach((p) => {
      awardBehaviour({
        pupilId: p.id,
        classId: cls.id,
        classCode: cls.code,
        room: cls.room,
        teacher: cls.teacher,
        behaviourId: pendingBehaviour.id,
        behaviourLabel: pendingBehaviour.label || pendingBehaviour.name,
        polarity: pendingBehaviour.polarity,
        points: pendingBehaviour.points,
        isDetention: Boolean(pendingBehaviour.triggersDetention),
        comment: incidentNote || undefined,
      });
    });
    toast.success(`Awarded ${pendingBehaviour.label || pendingBehaviour.name} to ${activeIncidentPupils.length} pupil(s)`);
    setIncidentDetailsOpen(false);
    setPendingBehaviour(null);
    setIncidentNote("");
    if (multiAwardMode) {
      setSelectedPupilIds([]);
      setMultiAwardMode(false);
    }
  };

  const handleSaveAndContinueIncident = () => {
    if (!pendingBehaviour) return;
    activeIncidentPupils.forEach((p) => {
      awardBehaviour({
        pupilId: p.id,
        classId: cls.id,
        classCode: cls.code,
        room: cls.room,
        teacher: cls.teacher,
        behaviourId: pendingBehaviour.id,
        behaviourLabel: pendingBehaviour.label || pendingBehaviour.name,
        polarity: pendingBehaviour.polarity,
        points: pendingBehaviour.points,
        isDetention: Boolean(pendingBehaviour.triggersDetention),
        comment: incidentNote || undefined,
      });
    });
    toast.success(`Awarded ${pendingBehaviour.label || pendingBehaviour.name}`);
    setIncidentDetailsOpen(false);
    setPendingBehaviour(null);
    setIncidentNote("");
    setAwardModalOpen(true);
  };

  const handleReferIncident = () => {
    toast.info("Incident referred to Pastoral Lead & Head of Year");
    handleSaveAndCloseIncident();
  };

  const handlePickRandom = () => {
    if (classPupils.length === 0) return;
    const random = classPupils[Math.floor(Math.random() * classPupils.length)];
    setSelectedPupilForDrawer(random);
    setAwardLayoutMode("center");
    toast.info(`Selected random pupil: ${random.firstName} ${random.lastName}`);
  };

  const handleAutoSeatAll = () => {
    const availableSlots = slots.map((s: any, idx: number) => ({ s, idx })).filter(({ s }) => s.type === "empty");
    if (availableSlots.length === 0) {
      toast.error("No empty desks available");
      return;
    }
    const newSlots = [...slots];
    unseatedPupils.slice(0, availableSlots.length).forEach((p, i) => {
      const target = availableSlots[i];
      if (target) {
        newSlots[target.idx] = { type: "pupil", pupilId: p.id };
      }
    });
    updateSlots(newSlots);
    toast.success("All unseated pupils placed");
    setUnseatedDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* 1. OFFICIAL WHITE SUB-NAV (Dual-Row Toolbar) */}
      <div className="bg-white border-b border-gray-300 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shadow-2xs">
        <div className="flex items-center gap-3">
          <span className="font-extrabold text-gray-900 text-sm">
            Class: <span className="text-[#1e88e5]">{cls.name}</span>
          </span>
          <span className="text-gray-400">|</span>
          <span className="font-medium text-gray-600">Room: {cls.room}</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Award Multiple Toggle */}
          <button
            type="button"
            onClick={() => {
              setMultiAwardMode(!multiAwardMode);
              setSelectedPupilIds([]);
            }}
            className={`px-3 py-1.5 rounded font-bold transition-colors flex items-center gap-1.5 shadow-2xs ${
              multiAwardMode
                ? "bg-[#e53935] text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            <CheckSquare className="h-4 w-4" />
            {multiAwardMode ? "Award multiple (ON)" : "Award multiple"}
          </button>

          {/* Random Pupil */}
          <button
            type="button"
            onClick={handlePickRandom}
            className="px-3 py-1.5 rounded bg-gray-100 hover:bg-gray-200 font-bold text-gray-700 flex items-center gap-1 shadow-2xs"
          >
            <Shuffle className="h-4 w-4 text-[#1e88e5]" />
            Random
          </button>

          {/* Pupil Data Fields */}
          <button
            type="button"
            onClick={() => setPupilDataOpen(true)}
            className="px-3 py-1.5 rounded bg-gray-100 hover:bg-gray-200 font-bold text-gray-700 shadow-2xs"
          >
            Pupil data
          </button>

          {/* Rearrange Sliders */}
          <button
            type="button"
            onClick={() => setRearrangeOpen(true)}
            className="px-3 py-1.5 rounded bg-gray-100 hover:bg-gray-200 font-bold text-gray-700 shadow-2xs"
          >
            Rearrange ▼
          </button>

          {/* Show / Hide Unseated Drawer */}
          <button
            type="button"
            onClick={() => setUnseatedDrawerOpen(!unseatedDrawerOpen)}
            className="rounded border border-pink-400 bg-pink-100 hover:bg-pink-200 px-3 py-1.5 font-bold text-pink-900 text-xs shadow-2xs"
          >
            {unseatedDrawerOpen ? "Hide unseated pupils" : "Show unseated pupils"}
          </button>

          {/* End Class Button (Orange) */}
          <button
            type="button"
            onClick={() => setEndClassReportOpen(true)}
            className="px-4 py-1.5 rounded bg-[#fb8c00] hover:bg-[#f57c00] text-white font-extrabold shadow-2xs ml-2"
          >
            End class
          </button>
        </div>
      </div>

      {/* MULTI-AWARD FLOATING ACTION BAR */}
      {multiAwardMode && (
        <div className="bg-[#e53935] text-white px-4 py-2 flex items-center justify-between text-xs font-bold animate-in slide-in-from-top duration-200 shadow-md">
          <div className="flex items-center gap-3">
            <span>{selectedPupilIds.length} pupils selected</span>
            <button
              type="button"
              onClick={() => setSelectedPupilIds(classPupils.map((p) => p.id))}
              className="underline hover:opacity-80"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() => setSelectedPupilIds([])}
              className="underline hover:opacity-80"
            >
              Clear
            </button>
          </div>
          <button
            type="button"
            disabled={selectedPupilIds.length === 0}
            onClick={() => {
              setActiveIncidentPupils(selectedPupilIds.map((id) => pupilById.get(id)).filter(Boolean));
              setAwardModalOpen(true);
            }}
            className="bg-white text-[#e53935] px-4 py-1.5 rounded font-black shadow-2xs hover:bg-gray-100 disabled:opacity-50"
          >
            Choose Award →
          </button>
        </div>
      )}

      {/* 2. SEATING PLAN GRID (Authentic Desk Cards without point circles) */}
      <div className="flex-1 p-6 overflow-auto">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 max-w-7xl mx-auto">
          {slots.map((slot: any, idx: number) => {
            if (slot.type === "aisle") {
              return <div key={`aisle-${idx}`} className="h-28" />;
            }

            if (slot.type === "empty") {
              return (
                <div
                  key={`empty-${idx}`}
                  className="h-28 rounded-xl border-2 border-dashed border-gray-300 bg-white/40 flex items-center justify-center text-xs font-bold text-gray-400 select-none"
                >
                  Empty desk
                </div>
              );
            }

            const pupil = pupilById.get(slot.pupilId);
            if (!pupil) return null;

            const isSelectedInMulti = selectedPupilIds.includes(pupil.id);

            return (
              <div
                key={pupil.id}
                onClick={() => handlePupilClick(pupil)}
                className={`h-28 rounded-xl bg-white border p-3 flex flex-col justify-between cursor-pointer transition-all shadow-xs hover:shadow-md relative select-none ${
                  isSelectedInMulti
                    ? "border-4 border-[#e53935] ring-2 ring-red-200"
                    : "border-gray-200 hover:border-[#1e88e5]"
                }`}
              >
                {/* Desk Card Content */}
                <div className="flex items-center gap-2.5">
                  <PupilAvatar pupil={pupil} size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-black text-gray-900 leading-tight truncate">
                      {pupil.firstName}
                    </p>
                    <p className="text-xs font-semibold text-gray-600 leading-tight truncate">
                      {pupil.lastName}
                    </p>
                  </div>
                </div>

                {/* Pupil Indicator Badges (SEN, FSM, Target) */}
                <div className="flex items-center gap-1 text-[10px] font-bold">
                  {pupil.sen && pupil.sen !== "None" && (
                    <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                      SEN
                    </span>
                  )}
                  {pupil.fsm && (
                    <span className="px-1.5 py-0.5 rounded bg-green-100 text-green-800">
                      FSM
                    </span>
                  )}
                  {pupil.targetLevel && (
                    <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 ml-auto">
                      {pupil.targetLevel}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. AWARD POLICY DRAWER OR CENTER MODAL (Matching image-7) */}
      {selectedPupilForDrawer && !incidentDetailsOpen && (
        awardLayoutMode === "center" ? (
          /* CENTERED MODAL LAYOUT (Matching image-7 in the middle) */
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
              {/* Header with Avatar, Scores, Name, SEN, Notes & Close */}
              <div className="p-4 bg-white flex items-center justify-between gap-3 border-b border-gray-100">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <PupilAvatar pupil={selectedPupilForDrawer} size="md" />

                  {/* Green and Red points circles */}
                  <div className="flex flex-col gap-1 shrink-0">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#2e7d32] text-[10px] font-extrabold text-white shadow-2xs">
                      {selectedPupilForDrawer.positiveScore ?? Math.max(0, selectedPupilForDrawer.behaviourScore)}
                    </span>
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#e91e63] text-[10px] font-extrabold text-white shadow-2xs">
                      {selectedPupilForDrawer.negativeScore ?? (selectedPupilForDrawer.behaviourScore < 0 ? selectedPupilForDrawer.behaviourScore : 0)}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-gray-800 truncate">
                    {selectedPupilForDrawer.firstName} {selectedPupilForDrawer.lastName}
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toast.info(`SEN Status: ${selectedPupilForDrawer.sen ?? "None"}`)}
                    className="px-3 py-1 rounded border border-orange-300 bg-white text-orange-600 font-bold text-xs hover:bg-orange-50"
                  >
                    SEN
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTab("notes");
                      setAwardLayoutMode("drawer");
                    }}
                    className="px-3 py-1 rounded border border-orange-300 bg-white text-orange-600 font-bold text-xs hover:bg-orange-50"
                  >
                    Notes
                  </button>
                  <button
                    type="button"
                    onClick={() => setAwardLayoutMode("drawer")}
                    className="p-1 text-gray-400 hover:text-gray-700 rounded"
                    title="Dock to side"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPupilForDrawer(null)}
                    className="p-1 text-gray-400 hover:text-gray-700 rounded"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Tabs: Positive (Green) / Negative (Magenta) matching image-7 */}
              <div className="px-4 pt-3 border-b-2 border-[#43a047] flex items-center gap-2 bg-gray-50/50">
                <button
                  type="button"
                  onClick={() => setDrawerTab("positive")}
                  className={`px-5 py-2 rounded-t-lg font-black text-xs uppercase tracking-wide transition-colors ${
                    drawerTab === "positive"
                      ? "bg-[#43a047] text-white shadow-xs"
                      : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                  }`}
                >
                  Positive
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab("negative")}
                  className={`px-5 py-2 rounded-t-lg font-black text-xs uppercase tracking-wide transition-colors ${
                    drawerTab === "negative"
                      ? "bg-[#e91e63] text-white shadow-xs"
                      : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                  }`}
                >
                  Negative
                </button>
              </div>

              {/* Policy Icon Grid matching image-7 */}
              <div className="p-6 overflow-y-auto flex-1 bg-gray-50/30">
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3.5">
                  {behaviourTypes
                    .filter((b) => (drawerTab === "negative" ? b.polarity === "negative" : b.polarity === "positive"))
                    .map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setSinglePupilForIncident(selectedPupilForDrawer);
                          handleSelectBehaviourForIncident(b);
                        }}
                        className={`flex flex-col items-center justify-center p-3.5 rounded-xl bg-white border border-gray-200/80 shadow-2xs hover:shadow-md hover:border-gray-300 transition-all text-center group active:scale-95 ${
                          drawerTab === "negative" ? "hover:bg-rose-50/50" : "hover:bg-emerald-50/50"
                        }`}
                      >
                        <div className="h-12 w-12 flex items-center justify-center mb-2">
                          <BehaviourIcon
                            icon={b.icon}
                            className={`h-9 w-9 transition-transform group-hover:scale-110 ${
                              drawerTab === "negative" ? "text-[#e91e63]" : "text-[#43a047]"
                            }`}
                          />
                        </div>
                        <span className="text-xs font-bold text-gray-800 line-clamp-2 leading-tight">
                          {b.label || b.name}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* DOCKED SIDE DRAWER LAYOUT */
          <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[500px] bg-white border-l border-gray-300 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
            {/* Top Bar with Mode Toggle & Close Button */}
            <div className="bg-[#1e88e5] px-4 py-2.5 flex items-center justify-between text-white">
              <span className="text-xs font-bold uppercase tracking-wider">Award Behaviour</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAwardLayoutMode("center")}
                  className="text-white/90 hover:text-white text-xs font-bold flex items-center gap-1 bg-white/20 px-2 py-0.5 rounded"
                  title="Center in middle of screen"
                >
                  Center Modal
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPupilForDrawer(null)}
                  className="text-white hover:text-gray-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Pupil Profile Row */}
            <div className="p-4 bg-white flex items-center justify-between gap-3 border-b border-gray-100">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <PupilAvatar pupil={selectedPupilForDrawer} size="md" />

                <div className="flex flex-col gap-1 shrink-0">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#2e7d32] text-[10px] font-extrabold text-white shadow-2xs">
                    {selectedPupilForDrawer.positiveScore ?? Math.max(0, selectedPupilForDrawer.behaviourScore)}
                  </span>
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#e91e63] text-[10px] font-extrabold text-white shadow-2xs">
                    {selectedPupilForDrawer.negativeScore ?? (selectedPupilForDrawer.behaviourScore < 0 ? selectedPupilForDrawer.behaviourScore : 0)}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-bold text-gray-800 truncate">
                    {selectedPupilForDrawer.firstName} {selectedPupilForDrawer.lastName}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toast.info(`SEN: ${selectedPupilForDrawer.sen ?? "None"}`)}
                  className="px-2.5 py-1 rounded border border-orange-300 bg-white text-orange-600 font-bold text-xs"
                >
                  SEN
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab("notes")}
                  className="px-2.5 py-1 rounded border border-orange-300 bg-white text-orange-600 font-bold text-xs"
                >
                  Notes
                </button>
              </div>
            </div>

            {/* Tabs: Positive / Negative / History */}
            <div className="px-4 pt-3 border-b-2 border-[#43a047] flex items-center gap-2 bg-gray-50/50">
              <button
                type="button"
                onClick={() => setDrawerTab("positive")}
                className={`px-4 py-1.5 rounded-t font-bold text-xs uppercase ${
                  drawerTab === "positive"
                    ? "bg-[#43a047] text-white shadow-2xs"
                    : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                }`}
              >
                Positive
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab("negative")}
                className={`px-4 py-1.5 rounded-t font-bold text-xs uppercase ${
                  drawerTab === "negative"
                    ? "bg-[#e91e63] text-white shadow-2xs"
                    : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                }`}
              >
                Negative
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab("history")}
                className={`px-4 py-1.5 rounded-t font-bold text-xs uppercase ${
                  drawerTab === "history"
                    ? "bg-gray-700 text-white shadow-2xs"
                    : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                }`}
              >
                History
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-4 bg-gray-50/30">
              {drawerTab === "history" ? (
                <div className="space-y-2">
                  {events
                    .filter((e) => e.pupilId === selectedPupilForDrawer.id)
                    .slice(0, 15)
                    .map((e) => {
                      const b = behaviourTypes.find((bt) => bt.id === e.behaviourTypeId || bt.id === e.behaviourId);
                      return (
                        <div
                          key={e.id}
                          className="rounded-lg border border-gray-200 bg-white p-2.5 flex items-center justify-between text-xs shadow-2xs"
                        >
                          <div>
                            <p className="font-bold text-gray-900">{b?.label || b?.name || e.behaviourLabel || "Behaviour"}</p>
                            <p className="text-[10px] text-gray-500">
                              {new Date(e.createdAt || e.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {e.note || e.comment || "No notes"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              deleteBehaviourEvent(e.id);
                              toast.success("Event deleted");
                            }}
                            className="text-gray-400 hover:text-red-600 p-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {behaviourTypes
                    .filter((b) => (drawerTab === "negative" ? b.polarity === "negative" : b.polarity === "positive"))
                    .map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setSinglePupilForIncident(selectedPupilForDrawer);
                          handleSelectBehaviourForIncident(b);
                        }}
                        className={`flex flex-col items-center justify-center p-3 rounded-xl bg-white border border-gray-200 shadow-2xs hover:shadow-md transition-all text-center group ${
                          drawerTab === "negative" ? "hover:bg-rose-50" : "hover:bg-emerald-50"
                        }`}
                      >
                        <div className="h-10 w-10 flex items-center justify-center mb-1.5">
                          <BehaviourIcon
                            icon={b.icon}
                            className={`h-8 w-8 ${drawerTab === "negative" ? "text-[#e91e63]" : "text-[#43a047]"}`}
                          />
                        </div>
                        <span className="text-xs font-bold text-gray-800 line-clamp-2">
                          {b.label || b.name}
                        </span>
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* 4. UNSEATED PUPILS DRAWER */}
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

      {/* 5. INCIDENT DETAILS DIALOG (Middle Modal from Help Guide) */}
      {incidentDetailsOpen && pendingBehaviour && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 w-full max-w-lg overflow-hidden">
            <div className="bg-[#1e88e5] text-white px-4 py-3 flex items-center justify-between">
              <h3 className="text-sm font-bold">Add details to the incident</h3>
              <button
                type="button"
                onClick={() => setIncidentDetailsOpen(false)}
                className="text-white/80 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 space-y-4 text-xs">
              <div className="flex items-center gap-2 p-2 rounded bg-gray-50 border border-gray-200">
                <BehaviourIcon icon={pendingBehaviour.icon} className="h-6 w-6 text-[#1e88e5]" />
                <div>
                  <p className="font-bold text-gray-900">{pendingBehaviour.label || pendingBehaviour.name}</p>
                  <p className="text-[11px] text-gray-500">
                    Awarding to {activeIncidentPupils.length} pupil(s)
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-700">Note</label>
                <textarea
                  rows={3}
                  value={incidentNote}
                  onChange={(e) => setIncidentNote(e.target.value)}
                  placeholder="e.g. Excellent focus during independent writing..."
                  className="w-full rounded border border-gray-300 p-2 text-xs focus:ring-1 focus:ring-[#1e88e5] focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Outcome</label>
                  <select
                    value={incidentOutcome}
                    onChange={(e) => setIncidentOutcome(e.target.value)}
                    className="w-full h-8 rounded border border-gray-300 px-2 text-xs"
                  >
                    <option>Praise given</option>
                    <option>Warning issued</option>
                    <option>Move seat</option>
                    <option>Parent contact</option>
                    <option>Detention</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    value={incidentDateTime}
                    onChange={(e) => setIncidentDateTime(e.target.value)}
                    className="w-full h-8 rounded border border-gray-300 px-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                <button
                  type="button"
                  onClick={handleReferIncident}
                  className="rounded bg-rose-600 text-white px-3 py-1.5 font-bold hover:bg-rose-700"
                >
                  Refer incident
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleSaveAndContinueIncident}
                    className="rounded border border-gray-300 bg-white px-3 py-1.5 font-bold text-gray-700 hover:bg-gray-50"
                  >
                    Save &amp; continue
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAndCloseIncident}
                    className="rounded bg-[#1e88e5] text-white px-3 py-1.5 font-bold hover:bg-[#1565c0]"
                  >
                    Save &amp; close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. DIALOGS */}
      <BehaviourAwardModal
        open={awardModalOpen}
        onOpenChange={setAwardModalOpen}
        pupils={activeIncidentPupils}
        classId={cls.id}
        classCode={cls.code}
        room={cls.room}
        teacher={cls.teacher}
      />

      <RearrangePupilsDialog
        open={rearrangeOpen}
        onOpenChange={setRearrangeOpen}
        onOptimise={() => toast.success("Seating plan rearranged")}
      />

      <PupilDataDialog
        open={pupilDataOpen}
        onOpenChange={setPupilDataOpen}
      />

      <EndClassReportDialog
        open={endClassReportOpen}
        onOpenChange={setEndClassReportOpen}
        classId={cls.id}
        classNameText={cls.name}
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
