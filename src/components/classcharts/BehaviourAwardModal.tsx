import { useEffect, useState, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import {
  Pin,
  Users,
  ExternalLink,
  Calendar,
  Flag,
  Star,
  Shield,
  Smile,
  Frown,
  Meh,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useClassCharts } from "@/context/ClassChartsContext";
import { PupilAvatar } from "./PupilAvatar";
import { DetentionDialog } from "./DetentionDialog";
import { useDetentions } from "@/context/DetentionsContext";
import { BehaviourIcon } from "./BehaviourIcons";
import type { Pupil, PupilNote, SeatingPreference } from "@/types/classcharts";

interface BehaviourAwardModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pupilIds: string[];
  classId?: string;
}

type TabType = "positive" | "negative" | "wellbeing" | "sen" | "safeguarding" | "notes" | "qa";

interface WellbeingTracker {
  id: string;
  name: string;
  teacher: boolean;
  parent: boolean;
  pupil: boolean;
  alerts: boolean;
}

const DEFAULT_TRACKERS: WellbeingTracker[] = [
  { id: "none", name: "No Tracker", teacher: true, parent: true, pupil: true, alerts: false },
  { id: "exam", name: "Exam pressure", teacher: true, parent: true, pupil: true, alerts: true },
  { id: "anxiety", name: "Anxiety", teacher: true, parent: true, pupil: true, alerts: true },
  { id: "anger", name: "Anger", teacher: true, parent: true, pupil: true, alerts: true },
  { id: "abuse", name: "Abuse", teacher: true, parent: true, pupil: true, alerts: true },
  { id: "tiredness", name: "Tiredness", teacher: true, parent: true, pupil: true, alerts: false },
  { id: "fitness", name: "Physical fitness", teacher: true, parent: true, pupil: true, alerts: false },
  { id: "appearance", name: "Physical appearance", teacher: true, parent: true, pupil: true, alerts: false },
];

const SAFEGUARDING_CONCERNS = [
  "Antisocial behaviour",
  "Neglect",
  "Physical abuse",
  "Emotional abuse",
  "Bullying",
  "Self-harm / Suicidal ideation",
  "Online safety",
  "Domestic disturbance",
  "Substance misuse",
  "Radicalisation / Prevent",
  "Sexual harassment",
  "Missing from education",
];

const INCIDENT_OUTCOMES = [
  "Discussed with Pupil",
  "Teacher Verbal Warning",
  "Restorative Chat",
  "Parent / Carer Contacted",
  "Detention Issued",
  "Isolation / Internal Exclusion",
  "Placed On-Report",
  "Referred to Head of Year",
];

export function BehaviourAwardModal({
  open,
  onOpenChange,
  pupilIds,
  classId,
}: BehaviourAwardModalProps) {
  const {
    pupilById,
    behaviourTypes,
    notes,
    staff,
    staffName,
    awardBehaviour,
    addNote,
    updatePupilSeatMeta,
  } = useClassCharts();

  const [activeTab, setActiveTab] = useState<TabType>("positive");
  const [comment, setComment] = useState("");
  const [selectedOutcome, setSelectedOutcome] = useState<string>("Discussed with Pupil");
  const [selectedBehaviourId, setSelectedBehaviourId] = useState<string | null>(null);
  const [savingAward, setSavingAward] = useState(false);
  const [detentionOpen, setDetentionOpen] = useState(false);
  const [optionalDetention, setOptionalDetention] = useState(false);
  const [referOpen, setReferOpen] = useState(false);
  const [referColleague, setReferColleague] = useState<string>("Pastoral Lead");
  const [referPriority, setReferPriority] = useState<string>("Standard");
  const [changeDateOpen, setChangeDateOpen] = useState(false);
  const [customDate, setCustomDate] = useState<string>(() => new Date().toISOString().slice(0, 16));

  // Wellbeing state (matching 17e12.jpg)
  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [moodDescriptions, setMoodDescriptions] = useState({
    dismayed: "Dismayed",
    overwhelmed: "Overwhelmed",
    balanced: "Balanced",
    good: "Good",
    amazing: "Amazing",
  });
  const [trackers, setTrackers] = useState<WellbeingTracker[]>(DEFAULT_TRACKERS);
  const [selectedTracker, setSelectedTracker] = useState<string>("none");
  const [wellbeingNote, setWellbeingNote] = useState("");

  // Safeguarding state (matching i1XzqzkMRmAKlR28Z5ft-m62xB_ayX6gAw.png)
  const [reporterStaff, setReporterStaff] = useState<string>(staffName || "Pastoral Lead");
  const [incidentDateTime, setIncidentDateTime] = useState<string>(() => new Date().toISOString().slice(0, 16));
  const [selectedConcerns, setSelectedConcerns] = useState<string[]>(["Antisocial behaviour"]);
  const [concernReason, setConcernReason] = useState("");
  const [isStaffAllegation, setIsStaffAllegation] = useState(false);

  // Notes state
  const [noteText, setNoteText] = useState("");
  const [noteCategory, setNoteCategory] = useState<PupilNote["category"]>("Pastoral");

  // Q&A state
  const [qaQuestion, setQaQuestion] = useState("");
  const [qaAnswer, setQaAnswer] = useState("");

  const { reload: reloadDetentions } = useDetentions();

  useEffect(() => {
    if (!open) return;
    setSelectedBehaviourId(null);
    setComment("");
    setActiveTab("positive");
    setOptionalDetention(false);
    setSelectedMood(null);
    setWellbeingNote("");
    setConcernReason("");
    setIsStaffAllegation(false);
  }, [open]);

  const singlePupil: Pupil | undefined =
    pupilIds.length === 1 ? pupilById.get(pupilIds[0]!) : undefined;
  const pupilNotes = singlePupil ? notes.filter((n) => n.pupilId === singlePupil.id) : [];

  const posBehaviours = behaviourTypes.filter((b) => b.polarity === "positive");
  const negBehaviours = behaviourTypes.filter((b) => b.polarity === "negative");

  const cycleSeatPref = () => {
    if (!singlePupil) return;
    const order: SeatingPreference[] = ["none", "front", "back"];
    const next = order[(order.indexOf(singlePupil.seatingPref) + 1) % order.length]!;
    updatePupilSeatMeta(singlePupil.id, { seatingPref: next });
  };

  const selectedBehaviour = behaviourTypes.find((behaviour) => behaviour.id === selectedBehaviourId);

  const handleAward = (behaviourId: string) => {
    setSelectedBehaviourId(behaviourId);
    setComment("");
    setOptionalDetention(false);
  };

  const completeAward = async (withNote: boolean) => {
    if (!selectedBehaviour) return;
    setSavingAward(true);
    try {
      const fullCommentParts: string[] = [];
      if (withNote && comment.trim()) {
        fullCommentParts.push(comment.trim());
      }
      if (selectedOutcome && selectedOutcome !== "Discussed with Pupil") {
        fullCommentParts.push(`[Outcome: ${selectedOutcome}]`);
      }
      if (referOpen) {
        fullCommentParts.push(`[Referred to: ${referColleague} (${referPriority})]`);
      }

      await awardBehaviour({
        pupilIds,
        behaviourId: selectedBehaviour.id,
        ...(classId ? { classId } : {}),
        ...(fullCommentParts.length > 0 ? { comment: fullCommentParts.join(" ") } : {}),
      });

      if (referOpen) {
        toast.success(`Incident referred to ${referColleague}`, {
          description: `Priority: ${referPriority}. Pupil: ${singlePupil ? singlePupil.firstName + " " + singlePupil.lastName : pupilIds.length + " pupils"}`,
        });
      }

      setComment("");
      setSelectedBehaviourId(null);
      await reloadDetentions();
      if (optionalDetention) setDetentionOpen(true);
      else onOpenChange(false);
    } catch {
      // Keep open on error
    } finally {
      setSavingAward(false);
    }
  };

  const handleSaveWellbeing = async () => {
    if (!singlePupil) return;
    const moodLabels: Record<number, string> = {
      [-2]: moodDescriptions.dismayed,
      [-1]: moodDescriptions.overwhelmed,
      [0]: moodDescriptions.balanced,
      [1]: moodDescriptions.good,
      [2]: moodDescriptions.amazing,
    };
    const moodText = selectedMood !== null ? moodLabels[selectedMood] : "Unspecified";
    const trackerText = selectedTracker !== "none" ? `Tracker: ${selectedTracker}` : "General Check-in";
    const noteContent = `[Wellbeing Check-in] Mood: ${moodText} (${selectedMood !== null ? (selectedMood > 0 ? "+" + selectedMood : selectedMood) : "N/A"}). ${trackerText}.${wellbeingNote.trim() ? " Note: " + wellbeingNote.trim() : ""}`;

    await addNote(singlePupil.id, noteContent, "Pastoral");
    toast.success("Wellbeing check-in saved", {
      description: `${singlePupil.firstName} ${singlePupil.lastName}: ${moodText}`,
    });
    setWellbeingNote("");
    setSelectedMood(null);
    onOpenChange(false);
  };

  const handleSaveSafeguarding = async () => {
    if (!singlePupil && pupilIds.length === 0) return;
    if (!concernReason.trim()) {
      toast.error("Please provide a reason for concern");
      return;
    }

    const targets = pupilIds.map((id) => pupilById.get(id)).filter(Boolean) as Pupil[];
    const pupilNames = targets.map((p) => `${p.firstName} ${p.lastName}`).join(", ");
    const concernsText = selectedConcerns.join(", ") || "General concern";
    const allegationText = isStaffAllegation ? " [ALERT: Allegation against member of staff involved]" : "";

    const content = `[SAFEGUARDING CONCERN] Reported by: ${reporterStaff} | Date: ${incidentDateTime.replace("T", " ")} | Concerns: ${concernsText}${allegationText} | Details: ${concernReason.trim()}`;

    for (const p of targets) {
      await addNote(p.id, content, "Safeguarding");
    }

    toast.warning("Safeguarding concern logged securely", {
      description: `Target: ${pupilNames}. Stored in confidential pastoral register.`,
    });
    setConcernReason("");
    setIsStaffAllegation(false);
    onOpenChange(false);
  };

  const handleSaveNote = () => {
    if (!singlePupil || !noteText.trim()) return;
    void addNote(singlePupil.id, noteText, noteCategory).then(() => setNoteText("")).catch(() => undefined);
  };

  const handleSaveQa = () => {
    if (!singlePupil || !qaQuestion.trim()) return;
    const qaContent = `[Q&A] Q: ${qaQuestion.trim()} | A: ${qaAnswer.trim() || "Pending response"}`;
    void addNote(singlePupil.id, qaContent, "Academic").then(() => {
      setQaQuestion("");
      setQaAnswer("");
      toast.success("Q&A entry logged");
    });
  };

  const toggleTrackerColumn = (trackerId: string, col: "teacher" | "parent" | "pupil" | "alerts") => {
    setTrackers((prev) =>
      prev.map((t) => (t.id === trackerId ? { ...t, [col]: !t[col] } : t))
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setSelectedBehaviourId(null);
          setComment("");
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-2xl p-0 overflow-hidden gap-0">
        <DialogTitle className="sr-only">
          {singlePupil
            ? `Record behaviour for ${singlePupil.firstName} ${singlePupil.lastName}`
            : "Award multiple pupils"}
        </DialogTitle>

        {/* Top Header matching video and screenshot */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-card px-5 py-3 pr-12">
          {singlePupil ? (
            <>
              <div className="flex items-center gap-3">
                <PupilAvatar pupil={singlePupil} size="md" />
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    {singlePupil.firstName} {singlePupil.lastName}
                  </h2>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Year {singlePupil.year}</span>
                    <span>•</span>
                    <span>{singlePupil.formGroup}</span>
                    <span>•</span>
                    <span className="font-semibold text-cc-green">+{singlePupil.positivePoints}</span>
                    <span>/</span>
                    <span className="font-semibold text-cc-red">-{singlePupil.negativePoints}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={cycleSeatPref}
                  className="h-8 gap-1 text-xs"
                  title="Cycle seating preference"
                >
                  <Pin className="h-3.5 w-3.5 text-cc-gold" />
                  <span className="hidden sm:inline">
                    {singlePupil.seatingPref === "front"
                      ? "Front"
                      : singlePupil.seatingPref === "back"
                      ? "Back"
                      : "Pin"}
                  </span>
                </Button>
                <Link
                  to="/pupils/$pupilId"
                  params={{ pupilId: singlePupil.id }}
                  className="inline-flex h-8 items-center gap-1 rounded px-2.5 text-xs font-medium text-primary hover:bg-muted"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Profile</span>
                </Link>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground">Award Multiple Pupils</h2>
                <p className="text-xs text-muted-foreground">
                  Awarding {pupilIds.length} pupils simultaneously
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Tab Navigation Matching 17e12.jpg & i1XzqzkMRmAKlR28Z5ft-m62xB_ayX6gAw.png */}
        <div className="flex items-center justify-between border-b border-border bg-muted/40 px-5 py-2 overflow-x-auto">
          {/* Main Award & Wellbeing Tabs */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab("positive");
                setSelectedBehaviourId(null);
              }}
              className={`rounded px-4 py-1.5 text-xs font-bold transition-all ${
                activeTab === "positive"
                  ? "bg-cc-green text-white shadow-sm"
                  : "bg-background text-foreground hover:bg-muted"
              }`}
            >
              Positive
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("negative");
                setSelectedBehaviourId(null);
              }}
              className={`rounded px-4 py-1.5 text-xs font-bold transition-all ${
                activeTab === "negative"
                  ? "bg-cc-red text-white shadow-sm"
                  : "bg-background text-foreground hover:bg-muted"
              }`}
            >
              Negative
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("wellbeing");
                setSelectedBehaviourId(null);
              }}
              className={`rounded px-4 py-1.5 text-xs font-bold transition-all ${
                activeTab === "wellbeing"
                  ? "bg-sky-500 text-white shadow-sm"
                  : "bg-background text-sky-700 hover:bg-sky-50"
              }`}
            >
              Wellbeing
            </button>
          </div>

          {/* Secondary Sub-Tabs */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab("sen");
                setSelectedBehaviourId(null);
              }}
              className={`rounded px-2.5 py-1 text-xs font-semibold ${
                activeTab === "sen" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              SEN
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("safeguarding");
                setSelectedBehaviourId(null);
              }}
              className={`rounded px-2.5 py-1 text-xs font-bold ${
                activeTab === "safeguarding"
                  ? "bg-amber-600 text-white"
                  : "text-amber-700 hover:bg-amber-50"
              }`}
            >
              Safeguarding
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("notes");
                setSelectedBehaviourId(null);
              }}
              className={`rounded px-2.5 py-1 text-xs font-semibold ${
                activeTab === "notes" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Notes
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("qa");
                setSelectedBehaviourId(null);
              }}
              className={`rounded px-2.5 py-1 text-xs font-semibold ${
                activeTab === "qa" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Q+A
            </button>
          </div>
        </div>

        {/* TAB 1 & 2: POSITIVE & NEGATIVE AWARDING WITH OUTCOME & REFER MODAL */}
        {(activeTab === "positive" || activeTab === "negative") && (
          <div className="p-5 max-h-[65vh] overflow-y-auto">
            {selectedBehaviour ? (
              /* Behaviour Incident Outcome & Referral Dialog Matching SU0HNyW2X15A9qJKY5aBOffdid6xwxEn5g.png */
              <div className="space-y-4 animate-in fade-in duration-150">
                {/* Blue ClassCharts Banner */}
                <div className="rounded-lg bg-cc-navy p-4 text-white shadow-md">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {singlePupil && <PupilAvatar pupil={singlePupil} size="sm" />}
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-black ${
                              selectedBehaviour.polarity === "positive" ? "bg-cc-green text-white" : "bg-cc-red text-white"
                            }`}
                          >
                            {selectedBehaviour.polarity === "positive"
                              ? `+${selectedBehaviour.points}`
                              : `-${selectedBehaviour.points}`}
                          </span>
                          <span className="font-bold text-sm">
                            {singlePupil ? `${singlePupil.firstName} ${singlePupil.lastName}` : `${pupilIds.length} pupils`}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-white/80">
                          {selectedBehaviour.label} awarded by {staffName || "Staff"} in {classId || "Class"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-white/70">
                        {new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      <Star className="h-4 w-4 text-cc-gold cursor-pointer" />
                    </div>
                  </div>
                </div>

                {/* Add a note field */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Add a note</label>
                  <Textarea
                    placeholder="Enter incident context, observations, or student responses..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={3}
                    className="text-xs resize-none"
                    autoFocus
                  />
                </div>

                {/* Outcome Dropdown */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Outcome:</label>
                  <select
                    value={selectedOutcome}
                    onChange={(e) => setSelectedOutcome(e.target.value)}
                    className="w-full h-9 rounded border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    {INCIDENT_OUTCOMES.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Refer Incident Sub-panel */}
                {referOpen && (
                  <div className="rounded-lg border-2 border-amber-300 bg-amber-50/80 p-3 space-y-3 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                        <Flag className="h-4 w-4 text-amber-600" />
                        <span>Refer Incident to Colleague</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReferOpen(false)}
                        className="text-amber-700 hover:text-amber-900"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-semibold text-amber-900">Refer To</label>
                        <select
                          value={referColleague}
                          onChange={(e) => setReferColleague(e.target.value)}
                          className="mt-1 w-full h-8 rounded border border-amber-300 bg-white px-2 text-xs"
                        >
                          <option value="Pastoral Lead">Pastoral Lead (Whole School)</option>
                          <option value="Head of Year 7">Head of Year 7</option>
                          <option value="Head of Year 8">Head of Year 8</option>
                          <option value="Head of Year 9">Head of Year 9</option>
                          <option value="Head of Year 10">Head of Year 10</option>
                          <option value="Head of Year 11">Head of Year 11</option>
                          <option value="SENCo / Learning Support">SENCo / Learning Support</option>
                          <option value="Form Tutor">Form Tutor</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-amber-900">Priority</label>
                        <select
                          value={referPriority}
                          onChange={(e) => setReferPriority(e.target.value)}
                          className="mt-1 w-full h-8 rounded border border-amber-300 bg-white px-2 text-xs"
                        >
                          <option value="Standard">Standard Review</option>
                          <option value="Urgent">Urgent (Today)</option>
                          <option value="Immediate">Immediate / Red Flag</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Change Date Sub-panel */}
                {changeDateOpen && (
                  <div className="rounded border border-border bg-muted/30 p-2.5 flex items-center justify-between gap-3 text-xs animate-in fade-in">
                    <span className="font-semibold text-muted-foreground">Incident Date & Time:</span>
                    <input
                      type="datetime-local"
                      value={customDate}
                      onChange={(e) => setCustomDate(e.target.value)}
                      className="rounded border border-input bg-background px-2 py-1 text-xs"
                    />
                    <Button size="sm" variant="ghost" onClick={() => setChangeDateOpen(false)} className="h-7 text-xs">
                      Close
                    </Button>
                  </div>
                )}

                {/* Optional Detention Checkbox */}
                {selectedBehaviour.polarity === "negative" && (
                  <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={optionalDetention}
                      onChange={(e) => setOptionalDetention(e.target.checked)}
                      className="rounded border-input text-primary focus:ring-primary"
                    />
                    <span className="font-semibold text-cc-red">Book detention immediately after saving</span>
                  </label>
                )}

                {/* Footer action buttons matching red box in SU0HNyW2X15A9qJKY5aBOffdid6xwxEn5g.png */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setChangeDateOpen((v) => !v)}
                      className="h-8 gap-1.5 text-xs"
                    >
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      CHANGE DATE
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setReferOpen((v) => !v)}
                      className={`h-8 gap-1.5 text-xs font-bold ${
                        referOpen
                          ? "border-amber-600 bg-amber-50 text-amber-900"
                          : "border-red-600 text-red-600 hover:bg-red-50"
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5 text-red-600" />
                      REFER INCIDENT
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedBehaviourId(null)}
                      className="h-8 text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => completeAward(true)}
                      disabled={savingAward}
                      className={
                        selectedBehaviour.polarity === "positive"
                          ? "h-8 cc-btn-green px-4 text-xs"
                          : "h-8 cc-btn-red px-4 text-xs"
                      }
                    >
                      {savingAward ? "Saving..." : "Save Award"}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              /* Behaviour Type Grid */
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {(activeTab === "positive" ? posBehaviours : negBehaviours).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleAward(b.id)}
                    className={`group flex flex-col items-center justify-between rounded-lg border p-3 text-center transition-all hover:scale-[1.02] hover:shadow-md ${
                      b.polarity === "positive"
                        ? "border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70"
                        : "border-rose-200 bg-rose-50/50 hover:bg-rose-100/70"
                    }`}
                  >
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
                      <BehaviourIcon
                        icon={b.icon}
                        className={`h-5 w-5 ${b.polarity === "positive" ? "text-cc-green" : "text-cc-red"}`}
                      />
                    </div>
                    <span className="text-xs font-semibold text-foreground line-clamp-2">{b.label}</span>
                    <span
                      className={`mt-1.5 rounded-full px-2 py-0.5 text-[11px] font-black ${
                        b.polarity === "positive" ? "bg-cc-green text-white" : "bg-cc-red text-white"
                      }`}
                    >
                      {b.polarity === "positive" ? `+${b.points}` : `-${b.points}`}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: WELLBEING (EXACT MATCH TO 17e12.jpg) */}
        {activeTab === "wellbeing" && (
          <div className="p-5 max-h-[65vh] overflow-y-auto space-y-6">
            <div>
              <h3 className="text-sm font-bold text-center text-foreground mb-4">
                How is this pupil feeling?
              </h3>

              {/* 5 Mood Faces with Scores (-2 to +2) */}
              <div className="grid grid-cols-5 gap-3 text-center">
                {/* Dismayed -2 */}
                <button
                  type="button"
                  onClick={() => setSelectedMood(-2)}
                  className={`flex flex-col items-center p-2.5 rounded-xl border transition-all ${
                    selectedMood === -2
                      ? "border-indigo-600 bg-indigo-50 shadow-md ring-2 ring-indigo-500"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-white mb-2 shadow">
                    <Frown className="h-7 w-7" />
                  </div>
                  <span className="text-xs font-bold text-indigo-900">-2</span>
                  <input
                    type="text"
                    value={moodDescriptions.dismayed}
                    onChange={(e) =>
                      setMoodDescriptions((d) => ({ ...d, dismayed: e.target.value.slice(0, 15) }))
                    }
                    className="mt-1 w-full text-center text-[11px] border border-input rounded bg-background px-1 py-0.5"
                  />
                  <span className="text-[10px] text-muted-foreground mt-0.5">
                    {15 - moodDescriptions.dismayed.length} chars left
                  </span>
                </button>

                {/* Overwhelmed -1 */}
                <button
                  type="button"
                  onClick={() => setSelectedMood(-1)}
                  className={`flex flex-col items-center p-2.5 rounded-xl border transition-all ${
                    selectedMood === -1
                      ? "border-sky-500 bg-sky-50 shadow-md ring-2 ring-sky-400"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-500 text-white mb-2 shadow">
                    <Meh className="h-7 w-7 rotate-180" />
                  </div>
                  <span className="text-xs font-bold text-sky-900">-1</span>
                  <input
                    type="text"
                    value={moodDescriptions.overwhelmed}
                    onChange={(e) =>
                      setMoodDescriptions((d) => ({ ...d, overwhelmed: e.target.value.slice(0, 15) }))
                    }
                    className="mt-1 w-full text-center text-[11px] border border-input rounded bg-background px-1 py-0.5"
                  />
                  <span className="text-[10px] text-muted-foreground mt-0.5">
                    {15 - moodDescriptions.overwhelmed.length} chars left
                  </span>
                </button>

                {/* Balanced 0 */}
                <button
                  type="button"
                  onClick={() => setSelectedMood(0)}
                  className={`flex flex-col items-center p-2.5 rounded-xl border transition-all ${
                    selectedMood === 0
                      ? "border-slate-500 bg-slate-50 shadow-md ring-2 ring-slate-400"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-400 text-white mb-2 shadow">
                    <Meh className="h-7 w-7" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">0</span>
                  <input
                    type="text"
                    value={moodDescriptions.balanced}
                    onChange={(e) =>
                      setMoodDescriptions((d) => ({ ...d, balanced: e.target.value.slice(0, 15) }))
                    }
                    className="mt-1 w-full text-center text-[11px] border border-input rounded bg-background px-1 py-0.5"
                  />
                  <span className="text-[10px] text-muted-foreground mt-0.5">
                    {15 - moodDescriptions.balanced.length} chars left
                  </span>
                </button>

                {/* Good +1 */}
                <button
                  type="button"
                  onClick={() => setSelectedMood(1)}
                  className={`flex flex-col items-center p-2.5 rounded-xl border transition-all ${
                    selectedMood === 1
                      ? "border-emerald-500 bg-emerald-50 shadow-md ring-2 ring-emerald-400"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-white mb-2 shadow">
                    <Smile className="h-7 w-7" />
                  </div>
                  <span className="text-xs font-bold text-emerald-800">+1</span>
                  <input
                    type="text"
                    value={moodDescriptions.good}
                    onChange={(e) =>
                      setMoodDescriptions((d) => ({ ...d, good: e.target.value.slice(0, 15) }))
                    }
                    className="mt-1 w-full text-center text-[11px] border border-input rounded bg-background px-1 py-0.5"
                  />
                  <span className="text-[10px] text-muted-foreground mt-0.5">
                    {15 - moodDescriptions.good.length} chars left
                  </span>
                </button>

                {/* Amazing +2 */}
                <button
                  type="button"
                  onClick={() => setSelectedMood(2)}
                  className={`flex flex-col items-center p-2.5 rounded-xl border transition-all ${
                    selectedMood === 2
                      ? "border-green-600 bg-green-50 shadow-md ring-2 ring-green-500"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-600 text-white mb-2 shadow">
                    <Smile className="h-7 w-7" />
                  </div>
                  <span className="text-xs font-bold text-green-900">+2</span>
                  <input
                    type="text"
                    value={moodDescriptions.amazing}
                    onChange={(e) =>
                      setMoodDescriptions((d) => ({ ...d, amazing: e.target.value.slice(0, 15) }))
                    }
                    className="mt-1 w-full text-center text-[11px] border border-input rounded bg-background px-1 py-0.5"
                  />
                  <span className="text-[10px] text-muted-foreground mt-0.5">
                    {15 - moodDescriptions.amazing.length} chars left
                  </span>
                </button>
              </div>
            </div>

            {/* Wellbeing Trackers Checklist (From 17e12.jpg) */}
            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Wellbeing Trackers
                </h4>
                <div className="grid grid-cols-4 gap-4 text-[11px] font-semibold text-muted-foreground pr-8">
                  <span>Teacher</span>
                  <span>Parent</span>
                  <span>Pupil</span>
                  <span>Alerts</span>
                </div>
              </div>

              <div className="space-y-1.5 divide-y divide-border/60">
                {trackers.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTracker(t.id)}
                    className={`flex items-center justify-between py-2 px-2 rounded cursor-pointer transition-colors ${
                      selectedTracker === t.id ? "bg-sky-50 border border-sky-300" : "hover:bg-muted/30"
                    }`}
                  >
                    <span className="text-xs font-medium text-foreground">{t.name}</span>
                    <div
                      className="grid grid-cols-4 gap-6 items-center pr-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={t.teacher}
                        onChange={() => toggleTrackerColumn(t.id, "teacher")}
                        className="rounded border-input text-sky-600 focus:ring-sky-500"
                      />
                      <input
                        type="checkbox"
                        checked={t.parent}
                        onChange={() => toggleTrackerColumn(t.id, "parent")}
                        className="rounded border-input text-sky-600 focus:ring-sky-500"
                      />
                      <input
                        type="checkbox"
                        checked={t.pupil}
                        onChange={() => toggleTrackerColumn(t.id, "pupil")}
                        className="rounded border-input text-sky-600 focus:ring-sky-500"
                      />
                      <input
                        type="checkbox"
                        checked={t.alerts}
                        onChange={() => toggleTrackerColumn(t.id, "alerts")}
                        className="rounded border-input text-sky-600 focus:ring-sky-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Note & Save */}
            <div className="space-y-2 pt-2 border-t border-border">
              <Textarea
                placeholder="Optional notes regarding this pupil's wellbeing or observations today..."
                value={wellbeingNote}
                onChange={(e) => setWellbeingNote(e.target.value)}
                rows={2}
                className="text-xs resize-none"
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSaveWellbeing}
                  disabled={selectedMood === null}
                  className="bg-sky-600 hover:bg-sky-700 text-white font-semibold"
                >
                  Save Wellbeing Check-in
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: DEDICATED SAFEGUARDING FORM (EXACT MATCH TO i1XzqzkMRmAKlR28Z5ft-m62xB_ayX6gAw.png) */}
        {activeTab === "safeguarding" && (
          <div className="p-6 max-h-[65vh] overflow-y-auto space-y-4">
            <div>
              <h2 className="text-xl font-black uppercase tracking-tight text-foreground">
                Safeguarding
              </h2>
              <p className="text-xs text-muted-foreground">
                Report any concerns you have about any pupils at Hargrave Secondary School
              </p>
            </div>

            {/* * Choose who you are */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                <span className="text-red-500 mr-0.5">*</span> Choose who you are
              </label>
              <select
                value={reporterStaff}
                onChange={(e) => setReporterStaff(e.target.value)}
                className="w-full h-9 rounded border border-input bg-background px-3 text-xs"
              >
                {staff.map((s) => (
                  <option key={s.id} value={`${s.title} ${s.name}`}>
                    {s.title} {s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>

            {/* Incident date */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Incident date</label>
              <div className="relative">
                <Input
                  type="datetime-local"
                  value={incidentDateTime}
                  onChange={(e) => setIncidentDateTime(e.target.value)}
                  className="text-xs h-9"
                />
              </div>
            </div>

            {/* * Choose pupil(s) concerned */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                <span className="text-red-500 mr-0.5">*</span> Choose pupil(s) concerned.
              </label>
              <div className="flex flex-wrap gap-1.5 p-2 rounded border border-input bg-background min-h-[40px] items-center">
                {pupilIds.map((id) => {
                  const p = pupilById.get(id);
                  if (!p) return null;
                  return (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1 rounded bg-sky-100 text-sky-800 px-2 py-1 text-xs font-medium"
                    >
                      {p.firstName} {p.lastName}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* * Concerns */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                <span className="text-red-500 mr-0.5">*</span> Concerns
              </label>
              <div className="flex flex-wrap gap-1.5 p-2 rounded border border-input bg-background">
                {SAFEGUARDING_CONCERNS.map((c) => {
                  const isSelected = selectedConcerns.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setSelectedConcerns((prev) =>
                          isSelected ? prev.filter((x) => x !== c) : [...prev, c]
                        );
                      }}
                      className={`rounded px-2.5 py-1 text-xs transition-colors ${
                        isSelected
                          ? "bg-amber-600 text-white font-bold"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      {c} {isSelected && "×"}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* * Reason for concern */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                <span className="text-red-500 mr-0.5">*</span> Reason for concern
              </label>
              <Textarea
                placeholder="Here is an example safeguarding incident..."
                value={concernReason}
                onChange={(e) => setConcernReason(e.target.value)}
                rows={4}
                className="text-xs resize-none"
              />
            </div>

            {/* Staff Allegation Checkbox */}
            <label className="flex items-center gap-2 pt-2 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={isStaffAllegation}
                onChange={(e) => setIsStaffAllegation(e.target.checked)}
                className="rounded border-input text-red-600 focus:ring-red-500"
              />
              <span className={isStaffAllegation ? "font-bold text-red-600" : ""}>
                Is there an allegation against a member of staff in this incident?
              </span>
            </label>

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Shield className="h-3.5 w-3.5 text-amber-600" />
                Confidential Designated Safeguarding Lead Log
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSaveSafeguarding}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4"
                >
                  Submit Safeguarding Concern
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SEN INFORMATION */}
        {activeTab === "sen" && (
          <div className="p-5 max-h-[65vh] overflow-y-auto space-y-4">
            {singlePupil ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Special Educational Needs (SEN) Profile
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-muted-foreground">SEN Status:</span>
                      <p className="font-bold text-foreground">
                        {singlePupil.sen ? "SEN Active (K)" : "No registered SEN"}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Pupil Premium / FSM:</span>
                      <p className="font-bold text-foreground">
                        {singlePupil.fsm ? "Pupil Premium (Yes)" : "No"}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Reading Age:</span>
                      <p className="font-bold text-foreground">
                        {singlePupil.readingAge ? `${singlePupil.readingAge} yrs` : "Age Appropriate"}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Target Grade:</span>
                      <p className="font-bold text-foreground">{singlePupil.targetGrade || "6"}</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-border p-3 text-xs space-y-1.5">
                  <span className="font-semibold text-foreground">Classroom Adjustments:</span>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>Provide visual step-by-step task lists on desks.</li>
                    <li>Allow extra processing time before cold-calling.</li>
                    <li>Pair with supportive reading partner in quiet row.</li>
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground text-center py-6">
                Select a single pupil to inspect SEN provision.
              </p>
            )}
          </div>
        )}

        {/* TAB 6: NOTES */}
        {activeTab === "notes" && (
          <div className="p-5 max-h-[65vh] overflow-y-auto space-y-4">
            {singlePupil && (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Add Pastoral Note</span>
                    <select
                      value={noteCategory}
                      onChange={(e) => setNoteCategory(e.target.value as PupilNote["category"])}
                      className="h-8 rounded border border-input bg-background px-2 text-xs"
                    >
                      <option value="Pastoral">Pastoral</option>
                      <option value="Academic">Academic</option>
                      <option value="Parent Contact">Parent Contact</option>
                      <option value="SEN">SEN</option>
                    </select>
                  </div>
                  <Textarea
                    placeholder="Enter confidential pastoral note..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={2}
                    className="text-xs resize-none"
                  />
                  <div className="flex justify-end">
                    <Button size="sm" onClick={handleSaveNote} disabled={!noteText.trim()} className="text-xs h-8">
                      Add Note
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-border">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Previous Notes ({pupilNotes.length})
                  </span>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {pupilNotes.map((n) => (
                      <div key={n.id} className="rounded border border-border bg-card p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span className="font-semibold text-primary">{n.author}</span>
                          <span>{new Date(n.timestamp).toLocaleDateString("en-GB")}</span>
                        </div>
                        <p className="text-foreground">{n.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 7: Q+A */}
        {activeTab === "qa" && (
          <div className="p-5 max-h-[65vh] overflow-y-auto space-y-4">
            <div className="space-y-2">
              <span className="text-xs font-bold text-foreground">Ask / Log Pupil Q&A</span>
              <Input
                placeholder="Question asked in lesson..."
                value={qaQuestion}
                onChange={(e) => setQaQuestion(e.target.value)}
                className="text-xs h-9"
              />
              <Textarea
                placeholder="Pupil answer / key response notes..."
                value={qaAnswer}
                onChange={(e) => setQaAnswer(e.target.value)}
                rows={2}
                className="text-xs resize-none"
              />
              <div className="flex justify-end">
                <Button size="sm" onClick={handleSaveQa} disabled={!qaQuestion.trim()} className="text-xs h-8">
                  Log Q&A
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>

      {/* DEDICATED DETENTION MODAL CHAIN */}
      <DetentionDialog
        open={detentionOpen}
        onOpenChange={setDetentionOpen}
        pupilIds={pupilIds}
      />
    </Dialog>
  );
}
