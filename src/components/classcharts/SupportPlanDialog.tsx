import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Printer, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useClassCharts } from "@/context/ClassChartsContext";
import { draftSupportPlan, type SupportPlanDraft } from "@/lib/pastoralPlan.functions";
import type { BehaviourEvent, Pupil, PupilNote } from "@/types/classcharts";

const FOCUS_AREAS = ["Classroom Accommodations", "De-escalation Strategies", "Parent/Carer Communication", "SMART Targets"];
const SECTIONS: { key: keyof SupportPlanDraft; label: string }[] = [
  { key: "executiveSummary", label: "Executive Summary" },
  { key: "classroomStrategies", label: "Classroom Strategies & Adjustments" },
  { key: "smartTargets", label: "Pupil Targets (SMART)" },
  { key: "homeSchoolAgreement", label: "Home/School Agreement" },
  { key: "reviewInterval", label: "Review Interval" },
];

function escapeHtml(v: string) {
  return v.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
}

export function SupportPlanDialog({ open, onOpenChange, pupil, events, notes }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  pupil: Pupil;
  events: BehaviourEvent[];
  notes: PupilNote[];
}) {
  const { addNote, schoolName, staffName } = useClassCharts();
  const draft = useServerFn(draftSupportPlan);
  const [concern, setConcern] = useState("");
  const [focus, setFocus] = useState<string[]>(FOCUS_AREAS);
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<SupportPlanDraft | null>(null);
  const [safeguarding, setSafeguarding] = useState(false);
  const [saving, setSaving] = useState(false);
  const name = `${pupil.firstName} ${pupil.lastName}`;

  const generate = async () => {
    if (concern.trim().length < 3) { toast.error("Describe the primary concern first."); return; }
    setLoading(true);
    try {
      const res = await draft({
        data: {
          pupilName: name,
          yearForm: `Year ${pupil.year}, ${pupil.form}`,
          concern: concern.trim(),
          focusAreas: focus,
          stats: {
            positive: events.filter((e) => e.polarity === "positive").reduce((a, e) => a + e.points, 0),
            negative: events.filter((e) => e.polarity === "negative").reduce((a, e) => a + Math.abs(e.points), 0),
          },
          recentEvents: events.slice(0, 40).map((e) =>
            `${new Date(e.timestamp).toLocaleDateString("en-GB")}: ${e.behaviourLabel} (${e.points > 0 ? "+" : ""}${e.points}) in ${e.classCode}${e.comment ? ` – ${e.comment}` : ""}`.slice(0, 300)),
          notes: notes.filter((n) => n.category !== "Safeguarding").slice(0, 15).map((n) => `${n.category}: ${n.text}`.slice(0, 600)),
        },
      });
      if (res.error || !res.plan) toast.error(res.error ?? "No draft returned.");
      else setPlan(res.plan);
    } catch {
      toast.error("The draft could not be generated. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const planText = (p: SupportPlanDraft) =>
    SECTIONS.filter((s) => p[s.key].trim()).map((s) => `${s.label}:\n${p[s.key].trim()}`).join("\n\n");

  const save = async () => {
    if (!plan) return;
    setSaving(true);
    try {
      await addNote(pupil.id, `SUPPORT PLAN\nConcern: ${concern.trim()}\n\n${planText(plan)}`, safeguarding ? "Safeguarding" : "Support Plan");
      onOpenChange(false);
      setPlan(null);
      setConcern("");
    } catch {
      /* toast shown */
    } finally {
      setSaving(false);
    }
  };

  const print = () => {
    if (!plan) return;
    const w = window.open("", "_blank");
    if (!w) { toast.error("Allow pop-ups to print the plan."); return; }
    const body = SECTIONS.filter((s) => plan[s.key].trim())
      .map((s) => `<h2>${s.label}</h2><p>${escapeHtml(plan[s.key]).replace(/\n/g, "<br>")}</p>`).join("");
    w.document.write(`<html><head><title>Support Plan – ${escapeHtml(name)}</title><style>body{font-family:Arial,sans-serif;max-width:720px;margin:32px auto;color:#222}h1{color:#1b6fb3}h2{font-size:16px;border-bottom:1px solid #ccc;padding-bottom:4px;margin-top:22px}p{font-size:13px;line-height:1.5}</style></head><body><h1>Pupil Support Plan</h1><p><b>${escapeHtml(name)}</b> · Year ${pupil.year} · ${escapeHtml(pupil.form)}<br>${escapeHtml(schoolName)} · Prepared by ${escapeHtml(staffName)} · ${new Date().toLocaleDateString("en-GB")}</p><h2>Primary Concern</h2><p>${escapeHtml(concern)}</p>${body}</body></html>`);
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-cc-orange" /> Draft Support Plan (AI) · {name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-xs">
          <p className="text-muted-foreground">Uses {events.length} recent behaviour entries and {notes.filter((n) => n.category !== "Safeguarding").length} pastoral notes. Safeguarding notes are never sent.</p>
          <label className="block font-semibold">Primary concern</label>
          <Textarea aria-label="Primary concern" rows={3} value={concern} onChange={(e) => setConcern(e.target.value)}
            placeholder="e.g. Disruption during afternoon lessons, peer conflict in Maths, disengagement with independent tasks" />
          <div className="flex flex-wrap gap-3">
            {FOCUS_AREAS.map((f) => (
              <label key={f} className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={focus.includes(f)} onChange={(e) => setFocus((p) => e.target.checked ? [...p, f] : p.filter((x) => x !== f))} />
                {f}
              </label>
            ))}
          </div>
          <Button onClick={generate} disabled={loading} className="cc-btn-green gap-1">
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {loading ? "Drafting… (can take up to a minute)" : plan ? "Redraft" : "Generate draft"}
          </Button>

          {plan && (
            <div className="space-y-3 border-t border-border pt-3">
              <p className="font-semibold text-cc-blue">Review and edit before saving. This is an AI draft.</p>
              {SECTIONS.map((s) => (
                <div key={s.key} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{s.label}</span>
                    <button type="button" aria-label={`Clear ${s.label}`} onClick={() => setPlan({ ...plan, [s.key]: "" })} className="text-muted-foreground hover:text-cc-red">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <Textarea aria-label={s.label} rows={s.key === "reviewInterval" ? 2 : 5} value={plan[s.key]} onChange={(e) => setPlan({ ...plan, [s.key]: e.target.value })} />
                </div>
              ))}
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={safeguarding} onChange={(e) => setSafeguarding(e.target.checked)} />
                Contains safeguarding details (only staff with safeguarding access will see it)
              </label>
              <div className="flex flex-wrap gap-2">
                <Button onClick={save} disabled={saving} className="cc-btn-green">Approve &amp; save to record</Button>
                <Button variant="outline" onClick={print} className="gap-1"><Printer className="h-3.5 w-3.5" /> Print / Save PDF</Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
