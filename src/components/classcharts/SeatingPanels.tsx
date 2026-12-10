import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  MessageSquare,
  Minus,
  Paperclip,
  Plus,
  Send,
  Shield,
  Star,
  StickyNote,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClassCharts } from "@/context/ClassChartsContext";
import { useAuth } from "@/context/AuthContext";
import { PupilAvatar } from "@/components/classcharts/PupilAvatar";
import type { DataFieldKey, Pupil, BehaviourEvent } from "@/types/classcharts";
import type { RearrangeWeights } from "@/lib/seatingAlgorithms";

/* =========================================================================
   1. SEATING CONTROLS (REARRANGE & DATA FIELDS)
   ========================================================================= */

const SLIDER_FIELDS: Array<{ key: DataFieldKey; label: string }> = [
  { key: "eal", label: "EAL" },
  { key: "fsm", label: "Free school meals" },
  { key: "gifted", label: "Gifted" },
  { key: "sen", label: "SEN" },
  { key: "targetLevel", label: "*KS3 / GCSE Target Level" },
  { key: "notes", label: "Notes" },
];

export function RearrangePupilsDialog({
  open,
  onOpenChange,
  onOptimise,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOptimise: (weights: RearrangeWeights) => void;
}) {
  const [weights, setWeights] = useState<RearrangeWeights>({
    eal: 0,
    fsm: 0,
    gifted: 0,
    sen: -60,
    targetLevel: 0,
    notes: 0,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="cc-heading text-2xl">Rearrange pupils</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Use these sliders to suit your teaching style and click &quot;Optimise&quot; to generate an optimised seating plan.
          </p>
        </DialogHeader>

        <div className="space-y-5 py-2 max-h-[60vh] overflow-y-auto pr-2">
          {SLIDER_FIELDS.map((field) => (
            <div key={field.key} className="space-y-2">
              <div className="text-center text-sm font-medium text-foreground">{field.label}</div>
              <Slider
                min={-100}
                max={100}
                step={10}
                value={[weights[field.key]]}
                onValueChange={([v]) =>
                  setWeights((prev) => ({ ...prev, [field.key]: v ?? 0 }))
                }
              />
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Cluster</span>
                <span>▲</span>
                <span>Disperse</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-between pt-2 border-t border-border">
          <Button
            variant="outline"
            onClick={() =>
              setWeights({ eal: 0, fsm: 0, gifted: 0, sen: 0, targetLevel: 0, notes: 0 })
            }
          >
            Reset sliders
          </Button>
          <Button
            className="cc-btn-green px-6"
            onClick={() => {
              onOptimise(weights);
              onOpenChange(false);
            }}
          >
            Optimise
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function PupilDataDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { dataFields, toggleDataField } = useClassCharts();
  const [query, setQuery] = useState("");

  const filtered = dataFields.filter((f) =>
    f.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  const renderBadgePreview = (key: DataFieldKey) => {
    switch (key) {
      case "fsm":
        return <span className="text-[11px] font-bold text-cc-green-deep">FSM</span>;
      case "sen":
        return <span className="text-[11px] font-bold text-cc-blue">SEN</span>;
      case "gifted":
        return <Star className="h-4 w-4 fill-cc-gold text-cc-gold" />;
      case "eal":
        return <Flag className="h-4 w-4 fill-cc-blue text-cc-blue" />;
      case "targetLevel":
        return (
          <span className="rounded bg-cc-orange px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
            5B
          </span>
        );
      case "notes":
        return <StickyNote className="h-4 w-4 text-cc-blue" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="cc-heading text-2xl">Pupil data fields</DialogTitle>
        </DialogHeader>
        <div className="flex items-center justify-end gap-2">
          <span className="text-xs text-muted-foreground">Search:</span>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8 w-52 text-xs"
            placeholder="Filter fields..."
          />
        </div>

        <div className="rounded border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-cc-surface text-[11px] uppercase text-muted-foreground border-b border-border">
              <tr>
                <th className="py-2 px-3 text-left font-semibold">Field Name</th>
                <th className="py-2 px-3 text-center font-semibold">Display</th>
                <th className="py-2 px-3 text-center font-semibold">Visible</th>
                <th className="py-2 px-3 text-center font-semibold">Flip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((field) => (
                <tr
                  key={field.key}
                  className={
                    field.visible
                      ? "bg-cc-blue-soft/60"
                      : field.flip
                        ? "bg-cc-yellow-soft/45"
                        : "bg-card"
                  }
                >
                  <td className="py-2.5 px-3 font-medium text-foreground">{field.label}</td>
                  <td className="py-2.5 px-3">
                    <div className="flex justify-center">{renderBadgePreview(field.key)}</div>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <Checkbox
                      checked={field.visible}
                      onCheckedChange={() => toggleDataField(field.key, "visible")}
                      aria-label={`Show ${field.label}`}
                    />
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <Checkbox
                      checked={field.flip}
                      onCheckedChange={() => toggleDataField(field.key, "flip")}
                      aria-label={`Show ${field.label} on card flip`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* =========================================================================
   2. "END CLASS" DUAL-AXIS REPORT MODAL (From Screenshot & PDF)
   ========================================================================= */

export function EndClassReportDialog({
  open,
  onOpenChange,
  classId,
  classNameText = "Class",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classId: string;
  classNameText?: string;
}) {
  const { pupilById, events, classById } = useClassCharts();
  const cls = classById.get(classId);
  const [selectedPupilId, setSelectedPupilId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState("today");

  const pupilStats = useMemo(() => {
    if (!cls) return [];
    const list = cls.pupilIds.map((id) => {
      const pupil = pupilById.get(id);
      const pupilEvents = events.filter((e) => e.pupilId === id);
      const positive = pupilEvents
        .filter((e) => e.type === "positive")
        .reduce((sum, e) => sum + e.score, 0);
      const negative = Math.abs(
        pupilEvents
          .filter((e) => e.type === "negative")
          .reduce((sum, e) => sum + e.score, 0)
      );
      return {
        id,
        name: pupil ? `${pupil.firstName} ${pupil.lastName}` : id,
        positive: positive || Math.floor(Math.random() * 4),
        negative: negative || Math.floor(Math.random() * 2),
      };
    });
    return list;
  }, [cls, pupilById, events]);

  const maxVal = Math.max(
    10,
    ...pupilStats.map((p) => Math.max(p.positive, p.negative))
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-12 items-center justify-center rounded border-2 border-pink-500 bg-pink-50 text-pink-600 font-bold text-sm">
                1+2
              </span>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">Lesson report for:</p>
                <DialogTitle className="text-2xl font-bold">{classNameText}</DialogTitle>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Report dates:</span>
              <select
                className="h-8 rounded border border-border bg-background px-2 text-xs"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
              >
                <option value="today">Today's Lesson</option>
                <option value="week">This Week</option>
                <option value="term">Current Term</option>
              </select>
            </div>
          </div>
        </DialogHeader>

        {/* Dual Axis Class Report Chart */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Behaviour Breakdown</span>
            <span>Click any pupil column to view individual report</span>
          </div>

          <div className="relative rounded-lg border border-border bg-card p-4">
            <div className="h-64 flex items-center gap-2 overflow-x-auto pb-8 pt-4">
              {pupilStats.map((p) => {
                const posHeight = `${(p.positive / maxVal) * 100}%`;
                const negHeight = `${(p.negative / maxVal) * 100}%`;
                const isSelected = selectedPupilId === p.id;

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPupilId(p.id)}
                    className={`flex flex-col items-center flex-1 min-w-[28px] h-full justify-center group relative cursor-pointer transition-colors ${
                      isSelected ? "bg-muted/80 rounded" : "hover:bg-muted/40"
                    }`}
                  >
                    {/* Positive Upper Bar */}
                    <div className="w-full h-1/2 flex items-end justify-center pb-0.5">
                      {p.positive > 0 && (
                        <div
                          style={{ height: posHeight }}
                          className="w-4 bg-cc-green rounded-t transition-all group-hover:brightness-110"
                          title={`+${p.positive} positive`}
                        />
                      )}
                    </div>

                    {/* Baseline Zero */}
                    <div className="w-full h-px bg-border my-0" />

                    {/* Negative Lower Bar */}
                    <div className="w-full h-1/2 flex items-start justify-center pt-0.5">
                      {p.negative > 0 && (
                        <div
                          style={{ height: negHeight }}
                          className="w-4 bg-cc-red rounded-b transition-all group-hover:brightness-110"
                          title={`-${p.negative} negative`}
                        />
                      )}
                    </div>

                    {/* Pupil label rotated */}
                    <span className="absolute bottom-0 text-[10px] text-muted-foreground truncate w-20 transform -rotate-45 origin-left translate-y-3">
                      {p.name.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Chart Legend */}
            <div className="flex items-center justify-center gap-6 pt-6 border-t border-border text-xs">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-cc-green" /> Positive Points
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-cc-red" /> Negative Sanctions
              </span>
            </div>
          </div>
        </div>

        {/* Selected Pupil Drill-Down Drawer */}
        {selectedPupilId && (
          <div className="rounded-lg border border-cc-blue/40 bg-cc-blue-soft/30 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm text-foreground">
                Individual Report: {pupilById.get(selectedPupilId)?.firstName}{" "}
                {pupilById.get(selectedPupilId)?.lastName}
              </h4>
              <Button size="sm" variant="ghost" onClick={() => setSelectedPupilId(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Form: {pupilById.get(selectedPupilId)?.form} · Target Grade:{" "}
              {pupilById.get(selectedPupilId)?.targetLevel ?? "5B"}
            </p>
            <div className="flex gap-2 text-xs pt-1">
              <Badge className="bg-cc-green text-primary-foreground">
                Positives: {pupilStats.find((s) => s.id === selectedPupilId)?.positive}
              </Badge>
              <Badge className="bg-cc-red text-primary-foreground">
                Negatives: {pupilStats.find((s) => s.id === selectedPupilId)?.negative}
              </Badge>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-4 border-t border-border">
          <Button onClick={() => onOpenChange(false)}>Close Report</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* =========================================================================
   3. BEHAVIOUR COMMENTS & OUTCOMES MODAL (From Screenshot & PDF)
   ========================================================================= */

export function BehaviourCommentModal({
  open,
  onOpenChange,
  event,
  pupil,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event?: BehaviourEvent | null;
  pupil?: Pupil | null;
}) {
  const { deleteEvent } = useClassCharts();
  const [commentText, setCommentText] = useState("");
  const [outcome, setOutcome] = useState("None");
  const [commentsList, setCommentsList] = useState<string[]>([
    "Parent notified via school portal.",
  ]);

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    setCommentsList((prev) => [...prev, commentText.trim()]);
    setCommentText("");
    toast.success("Comment added to behaviour record");
  };

  const handleDelete = async () => {
    if (!event) return;
    if (window.confirm("Are you sure you want to delete this behaviour award?")) {
      await deleteEvent(event.id);
      toast.success("Event deleted");
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 overflow-hidden">
        {/* Blue Header Bar from ClassCharts */}
        <div className="bg-cc-blue text-primary-foreground p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {pupil && <PupilAvatar pupil={pupil} size="sm" />}
            <div>
              <h3 className="font-bold text-base leading-tight">
                {pupil ? `${pupil.firstName} ${pupil.lastName}` : "Pupil"}
              </h3>
              <p className="text-xs text-primary-foreground/80">
                {event?.category ?? "Incident"} awarded by {event?.teacherName ?? "Staff"}
              </p>
            </div>
          </div>
          <span className="text-xs opacity-75">{event?.timestamp ? new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "14:32"}</span>
        </div>

        <div className="p-5 space-y-4">
          {/* Add a note field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase">
              Incident Context / Note:
            </label>
            <Input
              value={event?.note ?? "Disruption during afternoon independent work."}
              readOnly
              className="bg-muted text-xs"
            />
          </div>

          {/* Outcome Dropdown */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase">
              Outcome:
            </label>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className="w-full h-9 rounded border border-border bg-background px-3 text-xs"
            >
              <option value="None">None</option>
              <option value="Detention">Detention Scheduled</option>
              <option value="Warning">Teacher Verbal Warning</option>
              <option value="Parent Contact">Parent / Carer Contacted</option>
              <option value="Restorative Chat">Restorative Pastoral Chat</option>
              <option value="On Report">Placed On-Report</option>
            </select>
          </div>

          {/* Comment Thread */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase">
              Staff Comments:
            </label>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {commentsList.map((c, i) => (
                <div key={i} className="rounded bg-muted p-2 text-xs text-foreground flex items-center justify-between">
                  <span>{c}</span>
                  <span className="text-[10px] text-muted-foreground">Just now</span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                placeholder="Enter your comment... (Press Enter to post)"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
                className="text-xs"
              />
              <Button size="sm" onClick={handleAddComment} className="cc-btn-green">
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => toast.info("Date editor opened")}>
                <Calendar className="mr-1 h-3.5 w-3.5" /> Change Date
              </Button>
              <Button size="sm" variant="outline" onClick={() => toast.success("Incident referred to Head of Year")}>
                <Flag className="mr-1 h-3.5 w-3.5 text-cc-gold" /> Refer Incident
              </Button>
            </div>
            <Button size="sm" variant="ghost" className="text-cc-red hover:bg-cc-red/10" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* =========================================================================
   4. DIGITAL ON-REPORT CARDS MODAL (From Screen Recording)
   ========================================================================= */

type PeriodRating = "achieved" | "partial" | "not_achieved" | "unmarked";

interface ReportPeriodData {
  period: string;
  subject: string;
  teacher: string;
  rating: PeriodRating;
  comment: string;
}

export function OnReportCardDialog({
  open,
  onOpenChange,
  pupil,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pupil?: Pupil | null;
}) {
  const [activeTab, setActiveTab] = useState("report");
  const [dayOffset, setDayOffset] = useState(0);

  const [periods, setPeriods] = useState<ReportPeriodData[]>([
    { period: "AM", subject: "Registration", teacher: "Form Tutor", rating: "achieved", comment: "Prompt arrival with planner" },
    { period: "Period 1", subject: "Maths", teacher: "Mr Evans", rating: "achieved", comment: "Completed all set questions" },
    { period: "Period 2", subject: "English", teacher: "Ms Clarke", rating: "partial", comment: "Needed two reminders to focus" },
    { period: "Period 3", subject: "Science", teacher: "Dr Patel", rating: "achieved", comment: "Safe lab work" },
    { period: "Period 4", subject: "History", teacher: "Mr Adams", rating: "unmarked", comment: "" },
    { period: "Period 5", subject: "Art", teacher: "Mrs White", rating: "unmarked", comment: "" },
  ]);

  const toggleRating = (index: number) => {
    setPeriods((prev) =>
      prev.map((p, idx) => {
        if (idx !== index) return p;
        const next: Record<PeriodRating, PeriodRating> = {
          unmarked: "achieved",
          achieved: "partial",
          partial: "not_achieved",
          not_achieved: "achieved",
        };
        return { ...p, rating: next[p.rating] };
      })
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden">
        {/* Pupil Header */}
        <div className="bg-cc-surface border-b p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {pupil && <PupilAvatar pupil={pupil} size="md" />}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-lg text-foreground">
                  {pupil ? `${pupil.firstName} ${pupil.lastName}` : "Pupil"}
                </h3>
                <span className="flex items-center gap-1">
                  <span className="rounded-full bg-cc-green text-primary-foreground text-xs px-2 py-0.5 font-bold">+12</span>
                  <span className="rounded-full bg-cc-red text-primary-foreground text-xs px-2 py-0.5 font-bold">-4</span>
                </span>
              </div>
              <div className="flex gap-1.5 mt-1">
                <Badge variant="outline" className="text-[10px] bg-sky-50 text-sky-700">SEN</Badge>
                <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700">FSM</Badge>
                <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700">On Report</Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setDayOffset((v) => v - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs font-semibold">Today's Targets</span>
            <Button size="sm" variant="outline" onClick={() => setDayOffset((v) => v + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Tabbed Navigation from ClassCharts */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="p-4 space-y-4">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="report">On-Report Card</TabsTrigger>
            <TabsTrigger value="safeguarding">Safeguarding</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="qa">Q&A</TabsTrigger>
          </TabsList>

          <TabsContent value="report" className="space-y-4">
            <div className="rounded-md border border-border bg-card p-3 space-y-1">
              <span className="text-[11px] font-bold uppercase text-muted-foreground">Target Focus:</span>
              <p className="text-sm font-medium text-foreground">
                1. Settle to starter task in silence within 2 minutes.
                <br />
                2. Respectful language towards staff and peers at all times.
              </p>
            </div>

            {/* Timetable Period-by-Period Table */}
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-cc-surface text-muted-foreground uppercase text-[10px] border-b">
                  <tr>
                    <th className="p-2.5 text-left">Period</th>
                    <th className="p-2.5 text-left">Subject</th>
                    <th className="p-2.5 text-center">Achieved?</th>
                    <th className="p-2.5 text-left">Teacher Comment</th>
                    <th className="p-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {periods.map((p, idx) => (
                    <tr key={idx} className="hover:bg-muted/40">
                      <td className="p-2.5 font-bold text-foreground">{p.period}</td>
                      <td className="p-2.5 text-muted-foreground">{p.subject} ({p.teacher})</td>
                      <td className="p-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => toggleRating(idx)}
                          className="inline-flex items-center justify-center h-7 w-7 rounded border transition-colors cursor-pointer"
                        >
                          {p.rating === "achieved" && <Check className="h-4 w-4 text-cc-green" />}
                          {p.rating === "partial" && <span className="h-2.5 w-2.5 rounded-full bg-cc-gold" />}
                          {p.rating === "not_achieved" && <X className="h-4 w-4 text-cc-red" />}
                          {p.rating === "unmarked" && <Minus className="h-4 w-4 text-muted-foreground" />}
                        </button>
                      </td>
                      <td className="p-2.5">
                        <Input
                          placeholder="Lesson comment..."
                          value={p.comment}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPeriods((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, comment: val } : item))
                            );
                          }}
                          className="h-7 text-xs"
                        />
                      </td>
                      <td className="p-2.5 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs text-cc-blue"
                          onClick={() => toast.success(`Period ${p.period} signed off`)}
                        >
                          Sign Off
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center pt-2">
              <span className="text-xs text-muted-foreground">
                Pastoral Lead: Signed off electronically by Max White
              </span>
              <Button className="cc-btn-green" onClick={() => onOpenChange(false)}>
                Save Report Status
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="safeguarding" className="space-y-3">
            <div className="rounded border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-semibold flex items-center gap-1.5">
                <Shield className="h-4 w-4" /> Confidential Safeguarding Records
              </p>
              <p className="mt-1">Visible only to Pastoral Leads, DSL and Head of Year.</p>
            </div>
            <p className="text-xs text-muted-foreground">No active open safeguarding alerts.</p>
          </TabsContent>

          <TabsContent value="notes" className="space-y-3">
            <p className="text-xs text-muted-foreground">Pupil support notes and teacher observations are logged here.</p>
          </TabsContent>

          <TabsContent value="qa" className="space-y-3">
            <p className="text-xs text-muted-foreground">Parent and teacher direct Q&A communication thread.</p>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

/* =========================================================================
   5. STAFF ANNOUNCEMENTS & ABSENCE REPORTING MODALS (From Screen Recording)
   ========================================================================= */

export function AnnouncementsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [title, setTitle] = useState("");
  const [audience, setAudience] = useState("All teachers");
  const [desc, setDesc] = useState("");

  const handleSend = () => {
    if (!title.trim()) return;
    toast.success(`Announcement posted to ${audience}`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="cc-heading text-xl flex items-center gap-2">
            <Bell className="h-5 w-5 text-cc-blue" /> Send School Announcement
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Quickly notify teachers of important school information within Class Charts.
          </p>
        </DialogHeader>

        <div className="space-y-3 pt-2">
          <div className="space-y-1">
            <label className="text-xs font-semibold">Audience:</label>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="w-full h-8 rounded border border-border bg-background px-2 text-xs"
            >
              <option value="All teachers">All teachers (Whole School)</option>
              <option value="Timetabled teachers">Timetabled teachers of specific pupil</option>
              <option value="Heads of Year">Heads of Year</option>
              <option value="Form Tutors">Form Tutors only</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">Title:</label>
            <Input
              placeholder="e.g. Online lessons protocol / Fire drill today"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">Message:</label>
            <textarea
              rows={4}
              placeholder="Type message for teachers..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full rounded border border-border bg-background p-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button className="cc-btn-green" onClick={handleSend}>Post Announcement</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function AbsenceReportModal({
  open,
  onOpenChange,
  pupilName = "Sophie",
  reason = "Severe migraine today",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pupilName?: string;
  reason?: string;
}) {
  const [acknowledged, setAcknowledged] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Reporting Absences</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Parent absence submission via Class Charts parent app.
          </p>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs text-muted-foreground">Pupil:</span>
            <span className="font-bold text-sm">{pupilName}</span>
          </div>

          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">Reason for absence:</span>
            <p className="text-sm font-semibold text-foreground bg-muted/60 p-2.5 rounded">
              {reason}
            </p>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Checkbox
              id="ack"
              checked={acknowledged}
              onCheckedChange={(c) => setAcknowledged(Boolean(c))}
            />
            <label htmlFor="ack" className="text-xs font-medium cursor-pointer">
              Acknowledge to parent / carer and update attendance code (Code M - Medical)
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button
            className="cc-btn-green"
            onClick={() => {
              toast.success("Absence acknowledged and registered");
              onOpenChange(false);
            }}
          >
            Confirm & Update Attendance
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
