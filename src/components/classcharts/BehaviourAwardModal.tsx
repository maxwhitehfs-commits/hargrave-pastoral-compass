import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Pin, Users, ExternalLink, ArrowLeft } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useClassCharts } from "@/context/ClassChartsContext";
import { PupilAvatar } from "./PupilAvatar";
import { BehaviourIcon } from "./BehaviourIcons";
import type { Pupil, PupilNote, SeatingPreference } from "@/types/classcharts";

interface BehaviourAwardModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pupilIds: string[];
  classId?: string;
}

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
    awardBehaviour,
    addNote,
    updatePupilSeatMeta,
  } = useClassCharts();
  const [activeTab, setActiveTab] = useState<"positive" | "negative" | "notes">("positive");
  const [comment, setComment] = useState("");
  const [noteText, setNoteText] = useState("");
  const [noteCategory, setNoteCategory] = useState<PupilNote["category"]>("Pastoral");

  const singlePupil: Pupil | undefined =
    pupilIds.length === 1 ? pupilById.get(pupilIds[0]!) : undefined;
  const pupilNotes = singlePupil ? notes.filter((n) => n.pupilId === singlePupil.id) : [];
  const netScore = singlePupil ? singlePupil.positivePoints - singlePupil.negativePoints : 0;

  const posBehaviours = behaviourTypes.filter((b) => b.polarity === "positive");
  const negBehaviours = behaviourTypes.filter((b) => b.polarity === "negative");

  const cycleSeatPref = () => {
    if (!singlePupil) return;
    const order: SeatingPreference[] = ["none", "front", "back"];
    const next = order[(order.indexOf(singlePupil.seatingPref) + 1) % order.length]!;
    updatePupilSeatMeta(singlePupil.id, { seatingPref: next });
  };

  const handleAward = (behaviourId: string) => {
    awardBehaviour({
      pupilIds,
      behaviourId,
      ...(classId ? { classId } : {}),
      ...(comment.trim() ? { comment: comment.trim() } : {}),
    });
    setComment("");
    onOpenChange(false);
  };

  const handleSaveNote = () => {
    if (!singlePupil || !noteText.trim()) return;
    addNote(singlePupil.id, noteText, noteCategory);
    setNoteText("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden gap-0">
        <DialogTitle className="sr-only">
          {singlePupil ? `Record behaviour for ${singlePupil.firstName} ${singlePupil.lastName}` : "Award multiple pupils"}
        </DialogTitle>

        {/* Header matching video frames 15 & 16 */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-card px-5 py-4 pr-12">
          {singlePupil ? (
            <>
              <div className="flex items-center gap-4">
                <div className="rounded border border-border bg-muted/40 p-1 shadow-xs">
                  <PupilAvatar pupil={singlePupil} size="lg" />
                </div>
                <div>
                  <h2 className="text-2xl font-light text-foreground leading-tight">
                    {singlePupil.firstName}
                  </h2>
                  <p className="text-lg font-light text-muted-foreground leading-tight">
                    {singlePupil.lastName}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Form {singlePupil.form}</span>
                    <span>·</span>
                    <span>{singlePupil.house} House</span>
                    <Link
                      to="/pupils/$pupilId"
                      params={{ pupilId: singlePupil.id }}
                      onClick={() => onOpenChange(false)}
                      className="inline-flex items-center gap-1 text-cc-blue hover:underline ml-1"
                    >
                      Pupil report <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={cycleSeatPref}
                  className="flex flex-col items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Users className={`h-7 w-7 ${singlePupil.seatingPref === "none" ? "text-cc-green" : "text-cc-blue"}`} />
                  <span>
                    {singlePupil.seatingPref === "none"
                      ? "No preference"
                      : singlePupil.seatingPref === "front"
                        ? "Front row"
                        : "Back row"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => updatePupilSeatMeta(singlePupil.id, { pinned: !singlePupil.pinned })}
                  className="flex flex-col items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Pin className={`h-7 w-7 ${singlePupil.pinned ? "text-cc-orange" : "text-cc-green"}`} />
                  <span>{singlePupil.pinned ? "Pinned" : "Not pinned"}</span>
                </button>

                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-full text-xl font-semibold text-primary-foreground shadow-sm border-2 border-card ${
                    netScore >= 0 ? "bg-cc-green" : "bg-cc-red"
                  }`}
                  title="Net behaviour score"
                >
                  {netScore}
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cc-blue-soft text-cc-blue font-bold text-lg">
                {pupilIds.length}
              </div>
              <div>
                <h2 className="text-xl font-light text-foreground">Award Multiple Pupils</h2>
                <p className="text-xs text-muted-foreground">
                  Select a positive or negative behaviour to apply to all {pupilIds.length} selected pupils
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Exact ClassCharts Positive (green) / Negative (red) / Notes tab strip */}
        <div className="flex items-end justify-between bg-cc-surface px-5 pt-3 border-b border-border">
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => setActiveTab("positive")}
              className={`px-8 py-2.5 text-sm font-semibold transition-opacity ${
                activeTab === "positive"
                  ? "bg-cc-green text-primary-foreground"
                  : "bg-cc-green/75 text-primary-foreground hover:bg-cc-green"
              }`}
            >
              Positive
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("negative")}
              className={`px-8 py-2.5 text-sm font-semibold transition-opacity ${
                activeTab === "negative"
                  ? "bg-cc-red text-primary-foreground"
                  : "bg-cc-red/75 text-primary-foreground hover:bg-cc-red"
              }`}
            >
              Negative
            </button>
          </div>
          {singlePupil && (
            <button
              type="button"
              onClick={() => setActiveTab("notes")}
              className={`border border-b-0 border-border px-4 py-2 text-sm transition-colors ${
                activeTab === "notes"
                  ? "bg-card font-semibold text-foreground"
                  : "bg-muted/60 text-muted-foreground hover:bg-card"
              }`}
            >
              Notes ({pupilNotes.length})
            </button>
          )}
        </div>

        {/* Tab Body */}
        <div
          className={`p-5 bg-card border-t-2 ${
            activeTab === "positive"
              ? "border-t-cc-green"
              : activeTab === "negative"
                ? "border-t-cc-red"
                : "border-t-cc-blue"
          }`}
        >
          {activeTab !== "notes" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {(activeTab === "positive" ? posBehaviours : negBehaviours).map((beh) => (
                  <button
                    key={beh.id}
                    type="button"
                    onClick={() => handleAward(beh.id)}
                    className="cc-tile-btn flex flex-col items-center justify-center gap-1.5 p-2.5 text-center"
                  >
                    <BehaviourIcon
                      icon={beh.icon}
                      className={`h-8 w-8 ${
                        beh.polarity === "positive" ? "text-cc-green-deep" : "text-cc-red"
                      }`}
                    />
                    <span className="text-[11px] font-medium leading-tight text-foreground">
                      {beh.label}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        beh.polarity === "positive" ? "text-cc-green-deep" : "text-cc-red"
                      }`}
                    >
                      {beh.points > 0 ? `+${beh.points}` : beh.points}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-border">
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Optional pastoral / teacher comment (attached to next click)..."
                  className="flex-1 h-8 rounded border border-input bg-background px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Note category"
                  value={noteCategory}
                  onChange={(e) => setNoteCategory(e.target.value as PupilNote["category"])}
                  className="h-9 rounded border border-input bg-background px-2.5 text-xs"
                >
                  <option value="Pastoral">Pastoral</option>
                  <option value="Safeguarding">Safeguarding</option>
                  <option value="SEN">SEN</option>
                  <option value="Parent Contact">Parent Contact</option>
                  <option value="Academic">Academic</option>
                </select>
                <Textarea
                  rows={2}
                  placeholder="Add a pastoral note for this pupil..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  className="flex-1 min-w-52 text-xs"
                />
                <Button onClick={handleSaveNote} className="cc-btn-green self-end">
                  Save note
                </Button>
              </div>
              <div className="max-h-56 overflow-y-auto divide-y divide-border rounded border border-border">
                {pupilNotes.length === 0 ? (
                  <p className="p-4 text-xs text-muted-foreground text-center">No pastoral notes logged yet.</p>
                ) : (
                  pupilNotes.map((n) => (
                    <div key={n.id} className="p-3 text-xs">
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span className="font-semibold text-cc-blue">{n.category} · {n.author}</span>
                        <span>{new Date(n.timestamp).toLocaleDateString("en-GB")}</span>
                      </div>
                      <p className="mt-1 text-foreground">{n.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}