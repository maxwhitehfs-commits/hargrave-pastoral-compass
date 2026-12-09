import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Pin, Users, ExternalLink, ArrowLeft } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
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
  const [selectedBehaviourId, setSelectedBehaviourId] = useState<string | null>(null);
  const [savingAward, setSavingAward] = useState(false);
  const [detentionOpen, setDetentionOpen] = useState(false);
  const [optionalDetention, setOptionalDetention] = useState(false);
  const { links: detentionLinks, reload: reloadDetentions } = useDetentions();

  useEffect(() => {
    if (!open) return;
    setSelectedBehaviourId(null);
    setComment("");
    setActiveTab("positive");
    setOptionalDetention(false);
  }, [open]);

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
      await awardBehaviour({
        pupilIds,
        behaviourId: selectedBehaviour.id,
        ...(classId ? { classId } : {}),
        ...(withNote && comment.trim() ? { comment: comment.trim() } : {}),
      });
      setComment("");
      setSelectedBehaviourId(null);
      await reloadDetentions();
      if (optionalDetention) setDetentionOpen(true);
      else onOpenChange(false);
    } catch {
      // Keep the note step open so the user can retry after a failed save.
    } finally {
      setSavingAward(false);
    }
  };

  const handleSaveNote = () => {
    if (!singlePupil || !noteText.trim()) return;
    void addNote(singlePupil.id, noteText, noteCategory).then(() => setNoteText("")).catch(() => undefined);
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      if (!nextOpen) {
        setSelectedBehaviourId(null);
        setComment("");
      }
      onOpenChange(nextOpen);
    }}>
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
          {activeTab !== "notes" && selectedBehaviour ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 border-b border-border pb-4">
                <BehaviourIcon
                  icon={selectedBehaviour.icon}
                  className={`h-9 w-9 ${selectedBehaviour.polarity === "positive" ? "text-cc-green-deep" : "text-cc-red"}`}
                />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-foreground">Add a note</h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedBehaviour.label} ({selectedBehaviour.points > 0 ? `+${selectedBehaviour.points}` : selectedBehaviour.points}) for {singlePupil ? `${singlePupil.firstName} ${singlePupil.lastName}` : `${pupilIds.length} pupils`}
                  </p>
                </div>
                <button type="button" onClick={() => setSelectedBehaviourId(null)} className="inline-flex items-center gap-1 text-xs text-cc-blue hover:underline">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
              </div>
              <Textarea
                rows={4}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Add a note about this award or incident..."
                className="text-sm"
                autoFocus
              />
              <p className="text-xs text-muted-foreground">The note will appear with this behaviour in the Activity feed and Pupil Report.</p>
              {detentionLinks.find(l => l.behaviour_id === selectedBehaviour.id)?.mode === "optional" && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={optionalDetention} onChange={e=>setOptionalDetention(e.target.checked)}/>Also award a detention</label>}
              {(detentionLinks.find(l => l.behaviour_id === selectedBehaviour.id)?.mode === "yes" || (selectedBehaviour.triggersDetention && !detentionLinks.find(l=>l.behaviour_id===selectedBehaviour.id))) && <p className="text-xs text-cc-red">A detention will be scheduled with this award.</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" disabled={savingAward} onClick={() => void completeAward(false)}>Skip note</Button>
                <Button type="button" className="cc-btn-green" disabled={savingAward || !comment.trim()} onClick={() => void completeAward(true)}>
                  {savingAward ? "Saving…" : "Save award & note"}
                </Button>
              </div>
            </div>
          ) : activeTab !== "notes" ? (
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

              <p className="border-t border-border pt-3 text-center text-xs text-muted-foreground">Choose a behaviour, then add a note before saving.</p>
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
      <DetentionDialog open={detentionOpen} onOpenChange={v=>{setDetentionOpen(v);if(!v)onOpenChange(false);}} pupilIds={pupilIds}/>
    </Dialog>
  );
}