import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Plus, Trash2 } from "lucide-react";
import { useClassCharts } from "@/context/ClassChartsContext";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadCsv } from "@/lib/seatingAlgorithms";
import type { BehaviourPolarity, IntelligenceRule } from "@/types/classcharts";

type PrimaryDim = "subject" | "year" | "house" | "form" | "behaviour" | "teacher";
type SecondaryDim = "none" | "sen" | "fsm" | "eal" | "gifted";

export function BehaviourBreakdownBuilder() {
  const { events, pupilById, classById } = useClassCharts();
  const [primary, setPrimary] = useState<PrimaryDim>("subject");
  const [secondary, setSecondary] = useState<SecondaryDim>("sen");
  const [filters, setFilters] = useState<Record<string, boolean>>({});
  const [generated, setGenerated] = useState(true);

  const rows = useMemo(() => {
    const groups = new Map<string, { label: string; positive: number; negative: number }>();
    for (const e of events) {
      const pupil = pupilById.get(e.pupilId);
      const cls = classById.get(e.classId);
      if (!pupil) continue;

      let pKey = "General";
      if (primary === "subject") pKey = cls?.subject ?? "Tutor Time";
      else if (primary === "year") pKey = `Year ${pupil.year}`;
      else if (primary === "house") pKey = `${pupil.house} House`;
      else if (primary === "form") pKey = `Form ${pupil.form}`;
      else if (primary === "behaviour") pKey = e.behaviourLabel;
      else if (primary === "teacher") pKey = e.teacher;

      let suffix = "";
      if (secondary === "sen") suffix = pupil.sen ? " (SEN)" : " (Non-SEN)";
      else if (secondary === "fsm") suffix = pupil.fsm ? " (FSM)" : " (Non-FSM)";
      else if (secondary === "eal") suffix = pupil.eal ? " (EAL)" : " (Non-EAL)";
      else if (secondary === "gifted") suffix = pupil.gifted ? " (Gifted)" : " (Standard)";

      const label = `${pKey}${suffix}`;
      const entry = groups.get(label) ?? { label, positive: 0, negative: 0 };
      if (e.polarity === "positive") entry.positive += Math.abs(e.points);
      else entry.negative += Math.abs(e.points);
      groups.set(label, entry);
    }

    return Array.from(groups.values())
      .sort((a, b) => b.positive + b.negative - (a.positive + a.negative))
      .slice(0, 14);
  }, [classById, events, primary, pupilById, secondary]);

  const filterBoxes = [
    "Filter by teacher",
    "Filter by lesson",
    "Filter by pupil",
    "Filter by group",
    "Filter by year",
    "Filter by house",
    "Filter by subject",
    "Filter by behaviour",
  ];

  const handleExport = () => {
    downloadCsv(
      `hargrave-breakdown-${primary}.csv`,
      ["Group", "Positive Points", "Negative Points", "Net Ratio %"],
      rows.map((r) => {
        const total = r.positive + r.negative;
        return [r.label, r.positive, r.negative, total > 0 ? Math.round((r.positive / total) * 100) : 100];
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Exact Frame 27 Report Builder Form */}
      <div className="rounded border border-border bg-card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="primary-bd" className="text-xs text-muted-foreground">
              Primary breakdown
            </label>
            <select
              id="primary-bd"
              value={primary}
              onChange={(e) => setPrimary(e.target.value as PrimaryDim)}
              className="h-10 w-full rounded border border-input bg-background px-3 text-sm"
            >
              <option value="subject">Subject</option>
              <option value="year">Year group</option>
              <option value="house">House</option>
              <option value="form">Form group</option>
              <option value="behaviour">Behaviour type</option>
              <option value="teacher">Teacher</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="secondary-bd" className="text-xs text-muted-foreground">
              Secondary breakdown
            </label>
            <select
              id="secondary-bd"
              value={secondary}
              onChange={(e) => setSecondary(e.target.value as SecondaryDim)}
              className="h-10 w-full rounded border border-input bg-background px-3 text-sm"
            >
              <option value="none">None</option>
              <option value="sen">SEN</option>
              <option value="fsm">Free school meals (FSM)</option>
              <option value="eal">EAL</option>
              <option value="gifted">Gifted</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {filterBoxes.map((label) => (
            <label key={label} className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <Checkbox
                checked={Boolean(filters[label])}
                onCheckedChange={(v) => setFilters((prev) => ({ ...prev, [label]: Boolean(v) }))}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <Button className="cc-btn-green rounded-xs" onClick={() => setGenerated(true)}>
            Generate report
          </Button>
          <Button className="cc-btn-green rounded-xs" onClick={handleExport}>
            Export to Excel (CSV)
          </Button>
        </div>
      </div>

      {generated && (
        <div className="rounded border border-border bg-card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-foreground">
            Breakdown by {primary} {secondary !== "none" ? `× ${secondary.toUpperCase()}` : ""}
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 10, right: 16, left: 0, bottom: 32 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" angle={-20} textAnchor="end" interval={0} tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="positive" name="Positive pts" fill="var(--cc-green)" />
                <Bar dataKey="negative" name="Negative pts" fill="var(--cc-red)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

export function IntelligenceEventsBuilder() {
  const { intelligenceRules, saveIntelligenceRule, deleteIntelligenceRule, staffName } = useClassCharts();
  const [newName, setNewName] = useState("");

  const handleAddRule = () => {
    const name = newName.trim() || "New Pastoral Alert";
    const rule: IntelligenceRule = {
      id: `rule-${Date.now()}`,
      name,
      active: true,
      thresholdCount: 3,
      polarity: "negative",
      withinValue: 1,
      withinUnit: "days",
      conditionType: "all",
      conditionValue: "All pupils",
      actions: {
        displayInFeed: true,
        informStaff: `${staffName} (Pastoral Lead)`,
        giveDetention: false,
        extraPoints: 0,
      },
    };
    void saveIntelligenceRule(rule).then(() => setNewName("")).catch(() => undefined);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="cc-heading text-2xl">Set up intelligence events</h2>
        <div className="flex items-center gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Rule name (e.g. Uniform Escalation)"
            className="h-9 w-56 text-xs"
          />
          <Button onClick={handleAddRule} className="cc-btn-green rounded-xs gap-1">
            <Plus className="h-4 w-4" /> Add intelligence event
          </Button>
        </div>
      </div>

      {/* Exact Frames 28 & 29 Rule Table */}
      <div className="overflow-x-auto rounded border border-border bg-card">
        <table className="w-full text-xs">
          <thead className="bg-cc-surface border-b border-border text-muted-foreground">
            <tr>
              <th className="py-2.5 px-3 text-left font-semibold w-56">Event name</th>
              <th className="py-2.5 px-3 text-left font-semibold">Conditions</th>
              <th className="py-2.5 px-3 text-left font-semibold w-72">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {intelligenceRules.map((rule) => (
              <tr key={rule.id} className="align-top">
                <td className="p-3 space-y-2">
                  <p className="text-base font-light text-foreground">{rule.name}</p>
                  <div className="flex items-center gap-4 pt-1">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <Checkbox
                        checked={rule.active}
                        onCheckedChange={(v) =>
                          void saveIntelligenceRule({ ...rule, active: Boolean(v) }).catch(() => undefined)
                        }
                      />
                      <span>Active</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => void deleteIntelligenceRule(rule.id).catch(() => undefined)}
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-cc-red"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </td>

                <td className="p-3 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={rule.thresholdCount}
                      onChange={(e) =>
                        saveIntelligenceRule({
                          ...rule,
                          thresholdCount: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="h-8 w-14 text-xs"
                    />
                    <select
                      aria-label="Behaviour polarity"
                      value={rule.polarity}
                      onChange={(e) =>
                        saveIntelligenceRule({
                          ...rule,
                          polarity: e.target.value as BehaviourPolarity,
                        })
                      }
                      className="h-8 rounded border border-input bg-background px-2 text-xs"
                    >
                      <option value="negative">negative behaviours</option>
                      <option value="positive">positive behaviours</option>
                    </select>
                    <span>within</span>
                    <Input
                      type="number"
                      min={1}
                      max={30}
                      value={rule.withinValue}
                      onChange={(e) =>
                        saveIntelligenceRule({
                          ...rule,
                          withinValue: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="h-8 w-14 text-xs"
                    />
                    <select
                      aria-label="Time unit"
                      value={rule.withinUnit}
                      onChange={(e) =>
                        saveIntelligenceRule({
                          ...rule,
                          withinUnit: e.target.value as "days" | "weeks",
                        })
                      }
                      className="h-8 rounded border border-input bg-background px-2 text-xs"
                    >
                      <option value="days">days (24 hours)</option>
                      <option value="weeks">weeks</option>
                    </select>
                  </div>

                  <div className="rounded border border-border bg-cc-surface/70 px-3 py-2">
                    <p className="font-medium text-foreground capitalize">
                      {rule.conditionType === "all" ? "Scope" : rule.conditionType}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{rule.conditionValue}</p>
                  </div>
                </td>

                <td className="p-3 space-y-1.5">
                  <div className="rounded border border-border bg-cc-surface/70 px-3 py-2">
                    <p className="font-medium text-foreground">Display event in activity feed</p>
                    <p className="text-[11px] text-cc-green-deep">Colour: Green</p>
                  </div>
                  <div className="rounded border border-border bg-cc-surface/70 px-3 py-2">
                    <p className="font-medium text-foreground">Inform member of staff</p>
                    <p className="text-[11px] text-muted-foreground">{rule.actions.informStaff}</p>
                  </div>
                  {rule.actions.giveDetention && (
                    <div className="rounded border border-cc-red/40 bg-cc-red/10 px-3 py-1.5 font-medium text-cc-red">
                      Give detention automatically
                    </div>
                  )}
                  {rule.actions.extraPoints !== 0 && (
                    <div className="rounded border border-border bg-cc-surface/70 px-3 py-1.5 font-medium text-foreground">
                      Award {rule.actions.extraPoints > 0 ? `+${rule.actions.extraPoints}` : rule.actions.extraPoints} points
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}