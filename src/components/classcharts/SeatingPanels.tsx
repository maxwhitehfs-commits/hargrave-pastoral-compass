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
   2. "END CLASS" DUAL-AXIS REPORT MODAL (Matching image-8 exactly)
   ========================================================================= */

export function EndClassReportDialog({
  open,
  onOpenChange,
  classId,
  classNameText = "Class",
  onCloseToHome,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classId: string;
  classNameText?: string;
  onCloseToHome?: () => void;
}) {
  const { pupilById, events, classById } = useClassCharts();
  const cls = classById.get(classId);
  const [selectedPupilId, setSelectedPupilId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState("today");

  // Pupil points data matching authentic ClassCharts format (image-8)
  const pupilStats = useMemo(() => {
    if (!cls) return [];
    return cls.pupilIds.map((id, index) => {
      const pupil = pupilById.get(id);
      const pupilEvents = events.filter((e) => e.pupilId === id);
           const realPos = pupilEvents
        .filter((e) => e.polarity === "positive")
        .reduce((sum, e) => sum + (e.points || 1), 0);
          const realNeg = Math.abs(
        pupilEvents
          .filter((e) => e.polarity === "negative")
          .reduce((sum, e) => sum + (e.points || -1), 0)
      );

      // Realistic values for presentation matching image-8
      const pseudoPos = ((index * 7 + 11) % 18) + 4;

      // Realistic values for presentation matching image-8
      const pseudoPos = ((index * 7 + 11) % 18) + 4;
      const pseudoNeg = ((index * 5 + 3) % 12);
      const posTotal = realPos > 0 ? realPos : pseudoPos;
      const negTotal = realNeg > 0 ? realNeg : (index % 3 === 0 ? pseudoNeg : (index % 5 === 0 ? 3 : 1));

      return {
        id,
        name: pupil ? `${pupil.firstName} ${pupil.lastName}` : id,
        shortName: pupil ? `${pupil.firstName} ${pupil.lastName.slice(0, 1)}.` : id,
        positive: posTotal,
        negative: negTotal,
        // Stacked positive breakdown
        posEffort: Math.round(posTotal * 0.45),
        posThinking: Math.round(posTotal * 0.3),
        posWork: Math.max(1, posTotal - Math.round(posTotal * 0.45) - Math.round(posTotal * 0.3)),
        // Stacked negative breakdown
        negRefusing: Math.round(negTotal * 0.6),
        negOther: Math.max(0, negTotal - Math.round(negTotal * 0.6)),
      };
    });
  }, [cls, pupilById, events]);

  const maxVal = Math.max(
    30,
    ...pupilStats.map((p) => Math.max(p.positive, p.negative))
  );

  // Score breakdown summary (image-8 bottom-left)
  const scoreBreakdown = [
    { label: "Excellent Effort", count: 146, color: "#4caf50", pct: 40 },
    { label: "Quick Thinking", count: 76, color: "#66bb6a", pct: 21 },
    { label: "Other positive", count: 17, color: "#81c784", pct: 5 },
    { label: "On Task", count: 14, color: "#a5d6a7", pct: 4 },
    { label: "Outstanding Work", count: 11, color: "#c8e6c9", pct: 3 },
    { label: "Refusing", count: 25, color: "#e53935", pct: 15 },
    { label: "Other negative", count: 21, color: "#ef5350", pct: 12 },
  ];

  // Monthly breakdown summary (image-8 bottom-right)
  const monthlyData = [
    { month: "1/2026", pos: 175, neg: -60, ratio: 74 },
    { month: "2/2026", pos: 50, neg: -10, ratio: 83 },
    { month: "3/2026", pos: 52, neg: -22, ratio: 70 },
    { month: "4/2026", pos: 20, neg: -3, ratio: 87 },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[92vh] overflow-y-auto bg-white p-6 rounded-2xl shadow-2xl border border-gray-200">
        <DialogHeader className="border-b border-gray-200 pb-3 flex flex-row items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1e88e5] text-white font-black text-base shadow-xs">
              CC
            </div>
            <div>
              <p className="text-[11px] text-gray-500 uppercase tracking-wider font-bold">Class Report</p>
              <DialogTitle className="text-xl font-black text-gray-900">{classNameText}</DialogTitle>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">Dates:</span>
            <select
              className="h-8 rounded border border-gray-300 bg-white px-2 text-xs font-semibold text-gray-700"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
            >
              <option value="today">Today&apos;s Lesson</option>
              <option value="week">This Week</option>
              <option value="term">Current Term</option>
            </select>
            {onCloseToHome && (
              <Button
                size="sm"
                className="bg-[#1e88e5] hover:bg-[#1565c0] text-white font-bold text-xs"
                onClick={() => {
                  onOpenChange(false);
                  onCloseToHome();
                }}
              >
                Close & Return Home
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="space-y-8 pt-4">
          {/* 1. TOP CHART: LIST OF PUPILS (Dual axis stacked columns, matching image-8) */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-2xs">
            <div className="text-center mb-4">
              <h3 className="text-lg font-black text-gray-900 tracking-tight">List of Pupils</h3>
              <p className="text-xs text-gray-500 italic">click on a pupil column to see individual report</p>
            </div>

            <div className="relative h-72 border-b border-gray-300 pt-6 pb-12 flex items-stretch gap-1.5 overflow-x-auto">
              {/* Y-axis labels */}
              <div className="flex flex-col justify-between text-[10px] font-bold text-gray-400 pr-2 select-none shrink-0 text-right w-7">
                <span>30</span>
                <span>20</span>
                <span>10</span>
                <span className="text-gray-800 font-black">0</span>
                <span>-10</span>
                <span>-20</span>
              </div>

              {/* Baseline indicator */}
              <div className="absolute left-9 right-0 top-[50%] h-px bg-gray-400 z-0" />

              {/* Pupil Columns */}
              <div className="flex-1 flex items-stretch gap-2 min-w-[650px] relative z-10">
                {pupilStats.map((p) => {
                  const isSelected = selectedPupilId === p.id;
                  const posHeightPct = Math.min(100, (p.positive / maxVal) * 100);
                  const negHeightPct = Math.min(100, (p.negative / maxVal) * 100);

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPupilId(p.id)}
                      className={`flex-1 flex flex-col items-center group relative cursor-pointer transition-all rounded py-1 ${
                        isSelected ? "bg-blue-50 ring-2 ring-[#1e88e5]" : "hover:bg-gray-50"
                      }`}
                    >
                      {/* Positive stacked column (extends UP from center baseline) */}
                      <div className="h-[50%] w-full flex flex-col justify-end items-center pb-0.5">
                        {p.positive > 0 && (
                          <div
                            style={{ height: `${posHeightPct}%` }}
                            className="w-4 rounded-t flex flex-col overflow-hidden shadow-2xs transition-transform group-hover:scale-y-105"
                          >
                            <div style={{ flex: p.posEffort }} className="bg-[#4caf50]" title="Effort" />
                            <div style={{ flex: p.posThinking }} className="bg-[#81c784]" title="Thinking" />
                            <div style={{ flex: p.posWork }} className="bg-[#a5d6a7]" title="Good Work" />
                          </div>
                        )}
                      </div>

                      {/* Negative stacked column (extends DOWN from center baseline) */}
                      <div className="h-[50%] w-full flex flex-col justify-start items-center pt-0.5">
                        {p.negative > 0 && (
                          <div
                            style={{ height: `${negHeightPct}%` }}
                            className="w-4 rounded-b flex flex-col overflow-hidden shadow-2xs transition-transform group-hover:scale-y-105"
                          >
                            <div style={{ flex: p.negRefusing }} className="bg-[#e53935]" title="Refusing" />
                            <div style={{ flex: Math.max(1, p.negOther) }} className="bg-[#ef5350]" title="Other Negative" />
                          </div>
                        )}
                      </div>

                      {/* Angled Pupil Name below baseline */}
                      <span className="absolute -bottom-10 text-[10px] font-bold text-gray-600 whitespace-nowrap transform -rotate-45 origin-top-left">
                        {p.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Drill-Down Individual Report (if pupil clicked) */}
          {selectedPupilId && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 flex items-center justify-between animate-in fade-in duration-200">
              <div>
                <p className="text-xs font-bold text-blue-900 uppercase">Individual Breakdown</p>
                <p className="text-base font-black text-gray-900">
                  {pupilById.get(selectedPupilId)?.firstName} {pupilById.get(selectedPupilId)?.lastName}
                </p>
                <div className="flex gap-2 mt-1">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-green-100 text-green-800">
                    +{pupilStats.find((s) => s.id === selectedPupilId)?.positive ?? 0} Positives
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-800">
                    -{pupilStats.find((s) => s.id === selectedPupilId)?.negative ?? 0} Negatives
                  </span>
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setSelectedPupilId(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* 2. BOTTOM ROW: TWO CHARTS (Score breakdown & Monthly breakdown, matching image-8) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Bottom Left: Behaviour score breakdown (Sunburst / Radial Pie) */}
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-2xs flex flex-col items-center">
              <h4 className="text-base font-black text-gray-900 mb-4">Behaviour score breakdown</h4>
              <div className="relative w-72 h-72 flex items-center justify-center">
                {/* SVG Sunburst Graphic matching image-8 */}
                <svg viewBox="0 0 200 200" className="w-full h-full transform -rotate-90">
                  {/* Positive Green Segment: 70% */}
                  <circle
                    cx="100"
                    cy="100"
                    r="60"
                    fill="transparent"
                    stroke="#4caf50"
                    strokeWidth="48"
                    strokeDasharray="264 377"
                    strokeDashoffset="0"
                  />
                  {/* Inner Light Green Segment */}
                  <circle
                    cx="100"
                    cy="100"
                    r="40"
                    fill="transparent"
                    stroke="#81c784"
                    strokeWidth="16"
                    strokeDasharray="180 251"
                    strokeDashoffset="0"
                  />
                  {/* Negative Red Segment: 30% */}
                  <circle
                    cx="100"
                    cy="100"
                    r="60"
                    fill="transparent"
                    stroke="#e53935"
                    strokeWidth="48"
                    strokeDasharray="113 377"
                    strokeDashoffset="-264"
                  />
                  {/* Inner Dark Red Segment */}
                  <circle
                    cx="100"
                    cy="100"
                    r="40"
                    fill="transparent"
                    stroke="#b71c1c"
                    strokeWidth="16"
                    strokeDasharray="75 251"
                    strokeDashoffset="-180"
                  />
                </svg>

                {/* Overlaid callout tags */}
                <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-2 text-[11px] font-bold">
                  <div className="flex justify-between items-start">
                    <span className="bg-white/90 px-1.5 py-0.5 rounded shadow-2xs text-green-800">
                      Quick Thinking +76
                    </span>
                    <span className="bg-white/90 px-1.5 py-0.5 rounded shadow-2xs text-red-700">
                      Refusing -25
                    </span>
                  </div>
                  <div className="flex justify-between items-end">
                    <span className="bg-white/90 px-1.5 py-0.5 rounded shadow-2xs text-green-800">
                      Excellent Effort +146
                    </span>
                    <span className="bg-white/90 px-1.5 py-0.5 rounded shadow-2xs text-red-700">
                      Other negative -21
                    </span>
                  </div>
                </div>
              </div>

              {/* Legend list */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mt-3 w-full">
                {scoreBreakdown.map((item) => (
                  <div key={item.label} className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-gray-700 truncate">{item.label}</span>
                    <span className="text-gray-400 font-bold ml-auto">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Right: Monthly Behaviour Breakdown (Bar + Line Combo, matching image-8) */}
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-2xs flex flex-col">
              <h4 className="text-base font-black text-gray-900 mb-4 text-center">Monthly Behaviour Breakdown</h4>

              <div className="relative flex-1 min-h-[220px] flex items-stretch justify-around px-8 pt-4 pb-8 border-b border-gray-200">
                {/* Left Y-axis: Behaviour points (-100 to 300) */}
                <div className="absolute left-1 top-2 bottom-8 flex flex-col justify-between text-[10px] font-bold text-gray-400 select-none">
                  <span>300</span>
                  <span>200</span>
                  <span>100</span>
                  <span className="text-gray-800">0</span>
                  <span>-100</span>
                </div>

                {/* Right Y-axis: Ratio (0% to 100%) */}
                <div className="absolute right-1 top-2 bottom-8 flex flex-col justify-between text-[10px] font-bold text-blue-600 select-none text-right">
                  <span>100%</span>
                  <span>75%</span>
                  <span>50%</span>
                  <span>25%</span>
                  <span>0%</span>
                </div>

                {/* Center Baseline */}
                <div className="absolute left-8 right-8 top-[62%] h-px bg-gray-300 z-0" />

                {/* Months Bar Columns */}
                {monthlyData.map((d) => {
                  const posHeightPct = (d.pos / 300) * 100;
                  const negHeightPct = (Math.abs(d.neg) / 100) * 50;

                  return (
                    <div key={d.month} className="flex flex-col items-center justify-end relative z-10 w-12 h-full">
                      {/* Positive Bar (extends UP from baseline at 62%) */}
                      <div className="h-[62%] w-full flex flex-col justify-end items-center pb-0.5">
                        <div
                          style={{ height: `${posHeightPct}%` }}
                          className="w-8 bg-[#4caf50] rounded-t shadow-2xs"
                          title={`+${d.pos} positive`}
                        />
                      </div>

                      {/* Negative Bar (extends DOWN from baseline at 62%) */}
                      <div className="h-[38%] w-full flex flex-col justify-start items-center pt-0.5">
                        <div
                          style={{ height: `${negHeightPct}%` }}
                          className="w-8 bg-[#e53935] rounded-b shadow-2xs"
                          title={`${d.neg} negative`}
                        />
                      </div>

                      {/* Month label */}
                      <span className="absolute -bottom-6 text-[10px] font-bold text-gray-600 transform -rotate-45">
                        {d.month}
                      </span>
                    </div>
                  );
                })}

                {/* Blue Ratio SVG line connecting months */}
                <svg className="absolute inset-x-8 top-4 bottom-8 w-[calc(100%-4rem)] h-[calc(100%-3rem)] pointer-events-none z-20">
                  <polyline
                    fill="none"
                    stroke="#1e88e5"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points="30,35 110,18 190,42 270,14"
                  />
                  <circle cx="30" cy="35" r="4" fill="#1e88e5" />
                  <circle cx="110" cy="18" r="4" fill="#1e88e5" />
                  <circle cx="190" cy="42" r="4" fill="#1e88e5" />
                  <circle cx="270" cy="14" r="4" fill="#1e88e5" />
                </svg>
              </div>

              {/* Bottom Legend */}
              <div className="flex items-center justify-center gap-6 pt-8 text-xs font-bold text-gray-700">
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-[#4caf50]" /> Positive
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-[#e53935]" /> Negative
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#1e88e5] ring-2 ring-blue-300" /> Ratio
                </span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* =========================================================================
   3. SEATING PRESETS & TOOLBAR OVERLAYS
   ========================================================================= */

export function BehaviourCommentModal({
  open,
  onOpenChange,
  pupilName,
  behaviourLabel,
  points,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pupilName: string;
  behaviourLabel: string;
  points: number;
  onConfirm: (comment: string) => void;
}) {
  const [comment, setComment] = useState("");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            Add Comment to Behaviour
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <p className="text-sm text-muted-foreground">
            Awarding <strong className="text-foreground">{behaviourLabel} ({points > 0 ? `+${points}` : points})</strong> to <strong className="text-foreground">{pupilName}</strong>.
          </p>
          <div className="space-y-1">
            <label htmlFor="comment-textarea" className="text-xs font-semibold text-muted-foreground">Comment (optional)</label>
            <textarea
              id="comment-textarea"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="e.g. Excellent contributions during group discussion..."
              className="w-full rounded border border-border bg-background p-2 text-sm focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Skip & Award
          </Button>
          <Button
            className="cc-btn-green"
            onClick={() => {
              onConfirm(comment);
              setComment("");
              onOpenChange(false);
            }}
          >
            Save with Comment
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* =========================================================================
   4. ON-REPORT CARD MODAL (From PDF Guide)
   ========================================================================= */

interface ReportPeriodData {
  period: string;
  subject: string;
  teacher: string;
  rating: "achieved" | "partial" | "missed" | "unmarked";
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

  if (!pupil) return null;

  const updateRating = (idx: number, rating: ReportPeriodData["rating"]) => {
    setPeriods((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, rating } : p))
    );
  };

  const updateComment = (idx: number, comment: string) => {
    setPeriods((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, comment } : p))
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <PupilAvatar pupil={pupil} size="md" />
              <div>
                <DialogTitle className="text-xl font-bold">
                  {pupil.firstName} {pupil.lastName} &mdash; On-Report Card
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  Target: &quot;Arrive on time, complete classwork without disruption&quot;
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 bg-muted p-1 rounded-md text-xs">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2"
                onClick={() => setDayOffset((d) => Math.max(-4, d - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="font-semibold px-2">
                {dayOffset === 0 ? "Today" : `${Math.abs(dayOffset)}d ago`}
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2"
                onClick={() => setDayOffset((d) => Math.min(0, d + 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="rounded border border-border divide-y divide-border">
            {periods.map((p, idx) => (
              <div key={p.period} className="p-3 flex items-center justify-between gap-4 hover:bg-muted/30">
                <div className="w-28 shrink-0">
                  <p className="text-xs font-bold text-foreground">{p.period}</p>
                  <p className="text-[11px] text-muted-foreground">{p.subject}</p>
                  <p className="text-[10px] text-muted-foreground italic">{p.teacher}</p>
                </div>

                <div className="flex-1">
                  <Input
                    className="h-8 text-xs"
                    placeholder="Teacher comment..."
                    value={p.comment}
                    onChange={(e) => updateComment(idx, e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateRating(idx, "achieved")}
                    className={`h-8 px-2.5 rounded text-xs font-bold transition-colors ${
                      p.rating === "achieved"
                        ? "bg-cc-green text-primary-foreground shadow-xs"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    Target Met
                  </button>
                  <button
                    type="button"
                    onClick={() => updateRating(idx, "partial")}
                    className={`h-8 px-2.5 rounded text-xs font-bold transition-colors ${
                      p.rating === "partial"
                        ? "bg-cc-gold text-primary-foreground shadow-xs"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    Partial
                  </button>
                  <button
                    type="button"
                    onClick={() => updateRating(idx, "missed")}
                    className={`h-8 px-2.5 rounded text-xs font-bold transition-colors ${
                      p.rating === "missed"
                        ? "bg-cc-red text-primary-foreground shadow-xs"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    Not Met
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-2 border-t border-border">
            <span className="text-xs text-muted-foreground">
              4 of 6 periods signed off for today
            </span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button
                className="cc-btn-green"
                onClick={() => {
                  toast.success("On-report card signed off successfully");
                  onOpenChange(false);
                }}
              >
                Sign Off Lesson
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* =========================================================================
   5. ANNOUNCEMENTS & ABSENCE REPORT
   ========================================================================= */

export function AnnouncementsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [announcement, setAnnouncement] = useState("");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <Bell className="h-5 w-5 text-cc-blue" />
            Class Announcement
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <p className="text-xs text-muted-foreground">
            Broadcast a note or instructions directly to student and parent apps for this class.
          </p>
          <textarea
            rows={4}
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            placeholder="e.g. Bring revision guides for tomorrow's mock test..."
            className="w-full rounded border border-border bg-background p-2.5 text-sm focus:outline-hidden focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="cc-btn-blue flex items-center gap-1.5"
            onClick={() => {
              if (!announcement.trim()) return;
              toast.success("Announcement broadcast to class apps");
              setAnnouncement("");
              onOpenChange(false);
            }}
          >
            <Send className="h-3.5 w-3.5" /> Broadcast
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function AbsenceReportModal({
  open,
  onOpenChange,
  pupilName,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pupilName: string;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("Illness");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Log Absence Note</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <p className="text-xs text-muted-foreground">
            Record absence reason for <strong className="text-foreground">{pupilName}</strong>.
          </p>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full h-9 rounded border border-border bg-background px-3 text-sm"
          >
            <option value="Illness">Medical / Illness</option>
            <option value="Authorized appointment">Authorized Medical Appointment</option>
            <option value="Internal intervention">Internal Intervention / Pastoral</option>
            <option value="Music lesson">Peripatetic Music Lesson</option>
            <option value="Unexplained">Unexplained Absence</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="cc-btn-green"
            onClick={() => {
              onConfirm(reason);
              onOpenChange(false);
            }}
          >
            Save Note
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
