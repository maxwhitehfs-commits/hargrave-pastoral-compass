import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Pin,
  Users,
  ExternalLink,
  Calendar,
  Flag,
  Star,
  Frown,
  Meh,
  Smile,
  Shield,
  ShieldAlert,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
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

  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [moodDescriptions, setMoodDescriptions] = useState({
    dismayed: "Dismayed",
    overwhelmed: "Overwhelmed",
    balanced: "Balanced",
    good: "Good",
    amazing: "Amazing",
  });
  const [trackers, setTrackers] = useState<WellbeingTracker[]>(DEFAULT_TRACKERS);
  const [selectedTracker] = useState<string>("none");
  const [wellbeingNote, setWellbeingNote] = useState("");
  const [isWellbeingSafeguarding, setIsWellbeingSafeguarding] = useState(false);
  const [wellbeingSafeguardingCategory, setWellbeingSafeguardingCategory] = useState("Neglect");
  const [wellbeingRiskLevel, setWellbeingRiskLevel] = useState<"Low" | "Medium" | "High" | "Critical">("Medium");

  const [reporterStaff] = useState<string>(staffName || "Pastoral Lead");
  const [incidentDateTime] = useState<string>(() => new Date().toISOString().slice(0, 16));
  const [selectedConcerns] = useState<string[]>(["Antisocial behaviour"]);
  const [concernReason, setConcernReason] = useState("");
  const [isStaffAllegation, setIsStaffAllegation] = useState(false);

  const [noteText, setNoteText] = useState("");
  const [noteCategory] = useState<PupilNote["category"]>("Pastoral");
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
    setIsWellbeingSafeguarding(false);
    setWellbeingSafeguardingCategory("Neglect");
    setWellbeingRiskLevel("Medium");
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

    if (isWellbeingSafeguarding) {
      // 1. Save confidential Safeguarding note
      const noteContent = `[SAFEGUARDING CONCERN via Wellbeing] Mood: ${moodText} (${selectedMood !== null ? (selectedMood > 0 ? "+" + selectedMood : selectedMood) : "N/A"}). Category: ${wellbeingSafeguardingCategory} (Risk: ${wellbeingRiskLevel}). ${trackerText}.${wellbeingNote.trim() ? " Context: " + wellbeingNote.trim() : ""}`;
      await addNote(singlePupil.id, noteContent, "Safeguarding");

      // 2. Sync directly into MyConcern database store
      const newConcern = {
        id: `2026:${Math.floor(100 + Math.random() * 900)}`,
        summary: `[Wellbeing Incident] Mood: ${moodText}. ${wellbeingNote.trim() || wellbeingSafeguardingCategory}`,
        caseOwner: `${staffName || "Pastoral Lead"} (Logged via Wellbeing)`,
        pupilName: `${singlePupil.firstName} ${singlePupil.lastName}`,
        pupilId: singlePupil.id,
        tutorGroup: singlePupil.form || "N/A",
        categories: [wellbeingSafeguardingCategory, "Wellbeing Incident"],
        location: classId || "Classroom Check-in",
        dateTime: new Date().toLocaleDateString("en-GB") + " " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
        lastUpdated: new Date().toLocaleDateString("en-GB") + " " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
        status: "Open",
        riskLevel: wellbeingRiskLevel,
        associatedPeople: "Confidential record",
      };

      try {
        const existing = JSON.parse(localStorage.getItem("hargrave_myconcern_entries") || "[]");
        localStorage.setItem("hargrave_myconcern_entries", JSON.stringify([newConcern, ...existing]));
      } catch (err) {
        console.error("Failed to sync to MyConcern localStorage", err);
      }

      // 3. Also log 0-point Safeguarding event in ClassCharts activity feed
      const safeType = behaviourTypes.find(
        (b) => b.id === "safe-concern" || b.label.toLowerCase().includes("safeguarding")
      );
      if (safeType) {
        try {
          await awardBehaviour({
            pupilIds: [singlePupil.id],
            behaviourId: safeType.id,
            ...(classId ? { classId } : {}),
            comment: `[SAFEGUARDING CONCERN via Wellbeing] ${wellbeingSafeguardingCategory}: ${wellbeingNote.trim()}`,
          });
        } catch {
          // Note is already stored
        }
      }

      toast.warning("Safeguarding incident logged & forwarded to MyConcern", {
        description: `${singlePupil.firstName} ${singlePupil.lastName} · Risk: ${wellbeingRiskLevel}`,
        action: {
          label: "View on MyConcern",
          onClick: () => {
            window.location.href = "/myconcern/dashboard";
          },
        },
      });
    } else {
      // Standard Wellbeing Check-in
      const noteContent = `[Wellbeing Check-in] Mood: ${moodText} (${selectedMood !== null ? (selectedMood > 0 ? "+" + selectedMood : selectedMood) : "N/A"}). ${trackerText}.${wellbeingNote.trim() ? " Note: " + wellbeingNote.trim() : ""}`;

      await addNote(singlePupil.id, noteContent, "Pastoral");
      toast.success("Wellbeing check-in saved", {
        description: `${singlePupil.firstName} ${singlePupil.lastName}: ${moodText}`,
      });
    }

    setWellbeingNote("");
    setSelectedMood(null);
    setIsWellbeingSafeguarding(false);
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

      // Sync to MyConcern
      const newConcern = {
        id: `2026:${Math.floor(100 + Math.random() * 900)}`,
        summary: concernReason.trim(),
        caseOwner: `${reporterStaff} (DSL Log)`,
        pupilName: `${p.firstName} ${p.lastName}`,
        pupilId: p.id,
        tutorGroup: p.form || "N/A",
        categories: selectedConcerns.length > 0 ? selectedConcerns : ["General Concern"],
        location: classId || "Pastoral Office",
        dateTime: new Date().toLocaleDateString("en-GB") + " " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
        lastUpdated: new Date().toLocaleDateString("en-GB") + " " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
        status: "Open",
        riskLevel: isStaffAllegation ? "Critical" : "High",
        associatedPeople: allegationText ? "Staff member allegation" : "Confidential record",
      };

      try {
        const existing = JSON.parse(localStorage.getItem("hargrave_myconcern_entries") || "[]");
        localStorage.setItem("hargrave_myconcern_entries", JSON.stringify([newConcern, ...existing]));
      } catch {
        // Ignored
      }
    }

    toast.warning("Safeguarding concern logged securely", {
      description: `Target: ${pupilNames}. Stored in confidential pastoral register & MyConcern.`,
      action: {
        label: "View on MyConcern",
        onClick: () => {
          window.location.href = "/myconcern/dashboard";
        },
      },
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
      onOpenChange={(nextOpen: boolean) => {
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
                    <span>{singlePupil.form}</span>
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

        <div className="flex items-center justify-between border-b border-border bg-muted/40 px-5 py-2 overflow-x-auto">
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

        {(activeTab === "positive" || activeTab === "negative") && (
          <div className="p-5 max-h-[65vh] overflow-y-auto">
            {selectedBehaviour ? (
              <div className="space-y-4 animate-in fade-in duration-150">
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

                {changeDateOpen && (
                  <div className="rounded border border-border bg-muted/30 p-2.5 flex items-center justify-between gap-3 text-xs animate-in fade-in">
                    <span className="font-semibold text-muted-foreground">Incident Date & Time:</span>
                    <input
                      type="datetime-local"
                      value={customDate}
                      onChange={(e) => setCustomDate(e.target.value)}
                      className="rounded border border-input bg-background px-2 py-1 text-xs"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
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
                        className={`h-5 w-5 ${
                          b.polarity === "positive" ? "text-cc-green" : "text-cc-red"
                        }`}
                      />
                    </div>
                    <span className="text-xs font-semibold text-foreground line-clamp-2">
                      {b.label}
                    </span>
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

        {activeTab === "wellbeing" && (
          <div className="p-5 max-h-[65vh] overflow-y-auto space-y-6">
            <div>
              <h3 className="text-sm font-bold text-center text-foreground mb-4">
                How is this pupil feeling?
              </h3>
              <div className="grid grid-cols-5 gap-3 text-center">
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
                  <span className="text-xs font-bold text-emerald-900">+1</span>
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

                <button
                  type="button"
                  onClick={() => setSelectedMood(2)}
                  className={`flex flex-col items-center p-2.5 rounded-xl border transition-all ${
                    selectedMood === 2
                      ? "border-amber-500 bg-amber-50 shadow-md ring-2 ring-amber-400"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-white mb-2 shadow">
                    <Smile className="h-7 w-7" />
                  </div>
                  <span className="text-xs font-bold text-amber-900">+2</span>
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

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-foreground">Trackers</span>
                <span className="text-[11px] text-muted-foreground">Select active wellbeing area</span>
              </div>
              <div className="overflow-hidden rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead className="bg-muted/60 text-muted-foreground">
                    <tr>
                      <th className="py-2 px-3 text-left font-semibold">Tracker Name</th>
                      <th className="py-2 px-2 text-center font-semibold">Teacher</th>
                      <th className="py-2 px-2 text-center font-semibold">Parent</th>
                      <th className="py-2 px-2 text-center font-semibold">Pupil</th>
                      <th className="py-2 px-2 text-center font-semibold">Alerts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {trackers.map((t) => (
                      <tr key={t.id} className="hover:bg-muted/30">
                        <td className="py-2 px-3 font-medium text-foreground">{t.name}</td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={t.teacher}
                            onChange={() => toggleTrackerColumn(t.id, "teacher")}
                            className="rounded border-input text-primary focus:ring-primary"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={t.parent}
                            onChange={() => toggleTrackerColumn(t.id, "parent")}
                            className="rounded border-input text-primary focus:ring-primary"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={t.pupil}
                            onChange={() => toggleTrackerColumn(t.id, "pupil")}
                            className="rounded border-input text-primary focus:ring-primary"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={t.alerts}
                            onChange={() => toggleTrackerColumn(t.id, "alerts")}
                            className="rounded border-input text-amber-600 focus:ring-amber-500"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Safeguarding Concern Escalation Option */}
            <div
              className={`rounded-lg border-2 p-3 space-y-2.5 transition-colors ${
                isWellbeingSafeguarding
                  ? "border-[#008b99] bg-[#008b99]/10"
                  : "border-border bg-muted/20"
              }`}
            >
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-foreground">
                  <input
                    type="checkbox"
                    checked={isWellbeingSafeguarding}
                    onChange={(e) => setIsWellbeingSafeguarding(e.target.checked)}
                    className="h-4 w-4 rounded border-[#008b99] text-[#008b99] focus:ring-[#008b99]"
                  />
                  <ShieldAlert className="h-4 w-4 text-[#008b99]" />
                  <span>Flag as Safeguarding Incident (Forward to MyConcern)</span>
                </label>
                {isWellbeingSafeguarding && (
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-[#008b99] text-white px-2 py-0.5 rounded-full">
                    🛡️ MyConcern Sync Active
                  </span>
                )}
              </div>

              {isWellbeingSafeguarding && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs border-t border-[#008b99]/30">
                  <div>
                    <label className="font-semibold text-foreground text-[11px]">Concern Category</label>
                    <select
                      value={wellbeingSafeguardingCategory}
                      onChange={(e) => setWellbeingSafeguardingCategory(e.target.value)}
                      className="mt-1 w-full h-8 rounded border border-[#008b99]/40 bg-background px-2 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-[#008b99]"
                    >
                      {SAFEGUARDING_CONCERNS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-foreground text-[11px]">Risk Level</label>
                    <select
                      value={wellbeingRiskLevel}
                      onChange={(e) => setWellbeingRiskLevel(e.target.value as "Low" | "Medium" | "High" | "Critical")}
                      className="mt-1 w-full h-8 rounded border border-[#008b99]/40 bg-background px-2 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-[#008b99]"
                    >
                      <option value="Low">Low Risk (Pastoral Monitoring)</option>
                      <option value="Medium">Medium Risk (DSL Review)</option>
                      <option value="High">High Risk (Urgent Concern)</option>
                      <option value="Critical">Critical (Immediate DSL / MASH Action)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                {isWellbeingSafeguarding ? "Safeguarding Incident Details & Notes" : "Wellbeing Note (optional)"}
              </label>
              <Textarea
                placeholder={
                  isWellbeingSafeguarding
                    ? "Provide accurate observations, disclosures, or physical/emotional signs for the Safeguarding Lead..."
                    : "Add pastoral notes, discussion points, or observations..."
                }
                value={wellbeingNote}
                onChange={(e) => setWellbeingNote(e.target.value)}
                rows={isWellbeingSafeguarding ? 3 : 2}
                className="text-xs resize-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              {isWellbeingSafeguarding ? (
                <div className="flex items-center gap-1.5 text-[11px] text-[#008b99] font-medium">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Will be stored in confidential safeguarding register &amp; MyConcern</span>
                </div>
              ) : (
                <span />
              )}

              <Button
                size="sm"
                onClick={handleSaveWellbeing}
                className={
                  isWellbeingSafeguarding
                    ? "h-9 px-5 bg-[#008b99] hover:bg-[#007380] text-white font-bold text-xs gap-1.5 shadow-sm"
                    : "h-9 px-6 bg-[#ff9800] hover:bg-[#e68900] text-white font-bold text-xs shadow-sm"
                }
              >
                {isWellbeingSafeguarding ? (
                  <>
                    <ShieldAlert className="h-4 w-4" /> Save Safeguarding &amp; Send to MyConcern
                  </>
                ) : (
                  "Save Wellbeing Check-in"
                )}
              </Button>
            </div>
          </div>
        )}

        {activeTab === "safeguarding" && (
          <div className="p-5 max-h-[65vh] overflow-y-auto space-y-4">
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2 font-bold mb-1">
                <Shield className="h-4 w-4 text-amber-600" />
                <span>SAFEGUARDING CONCERN</span>
              </div>
              <p>Report any concerns you have about any pupils at Hargrave Secondary School.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Reason for concern <span className="text-red-500">*</span>
              </label>
              <Textarea
                placeholder="Provide accurate, factual observations..."
                value={concernReason}
                onChange={(e) => setConcernReason(e.target.value)}
                rows={4}
                className="text-xs resize-none"
                required
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="staff-allegation"
                checked={isStaffAllegation}
                onChange={(e) => setIsStaffAllegation(e.target.checked)}
                className="rounded border-input text-red-600 focus:ring-red-500"
              />
              <label htmlFor="staff-allegation" className="text-xs font-semibold text-foreground cursor-pointer">
                Is there an allegation against a member of staff in this incident?
              </label>
            </div>

            <div className="flex justify-end pt-3 border-t border-border">
              <Button
                size="sm"
                onClick={handleSaveSafeguarding}
                className="h-9 px-6 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
              >
                Log Safeguarding Record
              </Button>
            </div>
          </div>
        )}

        {activeTab === "notes" && (
          <div className="p-5 max-h-[65vh] overflow-y-auto space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Add a new note</label>
              <Textarea
                placeholder="Type pastoral, academic, or parental contact notes..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={3}
                className="text-xs resize-none"
              />
              <div className="flex justify-end pt-2">
                <Button size="sm" onClick={handleSaveNote} disabled={!noteText.trim()} className="h-8 text-xs">
                  Save Note
                </Button>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
              <h4 className="text-xs font-bold text-muted-foreground uppercase">Recent Notes</h4>
              {pupilNotes.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">No pastoral notes recorded yet.</p>
              ) : (
                pupilNotes.slice(0, 5).map((n) => (
                  <div key={n.id} className="rounded border border-border bg-card p-2.5 text-xs space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="font-semibold text-foreground">{n.author}</span>
                      <span>{new Date(n.timestamp).toLocaleDateString("en-GB")}</span>
                    </div>
                    <p className="text-foreground">{n.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "qa" && (
          <div className="p-5 max-h-[65vh] overflow-y-auto space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground">Classroom Q&A Log</label>
              <input
                type="text"
                placeholder="Question asked..."
                value={qaQuestion}
                onChange={(e) => setQaQuestion(e.target.value)}
                className="w-full h-8 rounded border border-input bg-background px-3 text-xs"
              />
              <input
                type="text"
                placeholder="Pupil's answer or understanding..."
                value={qaAnswer}
                onChange={(e) => setQaAnswer(e.target.value)}
                className="w-full h-8 rounded border border-input bg-background px-3 text-xs"
              />
              <div className="flex justify-end">
                <Button size="sm" onClick={handleSaveQa} disabled={!qaQuestion.trim()} className="h-8 text-xs">
                  Log Q&A
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>

      <DetentionDialog
        open={detentionOpen}
        onOpenChange={setDetentionOpen}
        pupilIds={pupilIds}
        classId={classId}
      />
    </Dialog>
  );
}
