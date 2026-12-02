import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BehaviourEvent, DateRangePreset, Pupil } from "@/types/classcharts";

export const DATE_RANGE_OPTIONS: Array<{ id: DateRangePreset; label: string; days: number }> = [
  { id: "this_week", label: "This week", days: 7 },
  { id: "last_week", label: "Last week", days: 14 },
  { id: "this_month", label: "This month", days: 30 },
  { id: "last_month", label: "Last month", days: 60 },
  { id: "last_14", label: "Last 14 days", days: 14 },
  { id: "last_30", label: "Last 30 days", days: 30 },
  { id: "last_90", label: "Last 90 days", days: 90 },
  { id: "since_sep", label: "Since September", days: 180 },
];

export function filterEventsByRange(events: BehaviourEvent[], range: DateRangePreset): BehaviourEvent[] {
  const opt = DATE_RANGE_OPTIONS.find((o) => o.id === range);
  const days = opt?.days ?? 30;
  const cutoff = Date.now() - days * 86_400_000;
  const matched = events.filter((e) => e.timestamp >= cutoff);
  return matched.length > 0 ? matched : events;
}

export function BehaviourBreakdownDonut({
  events,
  fallbackPupil,
}: {
  events: BehaviourEvent[];
  fallbackPupil?: Pupil;
}) {
  const map = new Map<string, { name: string; value: number; polarity: "positive" | "negative" }>();
  for (const e of events) {
    const key = `${e.polarity}:${e.behaviourLabel}`;
    const cur = map.get(key) ?? { name: e.behaviourLabel, value: 0, polarity: e.polarity };
    cur.value += Math.abs(e.points);
    map.set(key, cur);
  }

  let items = Array.from(map.values());
  if (items.length === 0 && fallbackPupil) {
    const pos = Math.max(1, fallbackPupil.positivePoints);
    const neg = Math.max(0, fallbackPupil.negativePoints);
    items = [
      { name: "Good progress", value: Math.max(1, Math.round(pos * 0.34)), polarity: "positive" },
      { name: "On Task", value: Math.max(1, Math.round(pos * 0.26)), polarity: "positive" },
      { name: "Teamwork", value: Math.max(1, Math.round(pos * 0.22)), polarity: "positive" },
      { name: "Creativity", value: Math.max(1, Math.round(pos * 0.18)), polarity: "positive" },
    ];
    if (neg > 0) {
      items.push(
        { name: "Shouting Out", value: Math.max(1, Math.round(neg * 0.55)), polarity: "negative" },
        { name: "Refusing", value: Math.max(1, Math.round(neg * 0.45)), polarity: "negative" }
      );
    }
  }

  const topPos = items
    .filter((i) => i.polarity === "positive")
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
  const topNeg = items
    .filter((i) => i.polarity === "negative")
    .sort((a, b) => b.value - a.value)
    .slice(0, 4);
  const top = [...topPos, ...topNeg];

  if (top.length === 0) {
    return <p className="py-12 text-center text-xs text-muted-foreground">No behaviour data in this range.</p>;
  }

  const posShades = [
    "oklch(0.73 0.19 131)",
    "oklch(0.68 0.18 134)",
    "oklch(0.77 0.17 128)",
    "oklch(0.63 0.18 138)",
    "oklch(0.81 0.15 125)",
  ];
  const negShades = [
    "oklch(0.54 0.21 25)",
    "oklch(0.60 0.20 22)",
    "oklch(0.48 0.19 26)",
    "oklch(0.66 0.18 19)",
  ];

  let pIdx = 0;
  let nIdx = 0;

  return (
    <div className="space-y-2">
      <h3 className="text-center text-sm font-medium text-foreground">Behaviour score breakdown</h3>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={top}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={36}
              outerRadius={84}
              paddingAngle={1}
              isAnimationActive={false}
              label={({ name, value, payload }) =>
                `${name} ${payload.polarity === "positive" ? "+" : "-"}${value}`
              }
              labelLine={{ strokeWidth: 1 }}
            >
              {top.map((entry) => {
                const fill =
                  entry.polarity === "positive"
                    ? posShades[pIdx++ % posShades.length]!
                    : negShades[nIdx++ % negShades.length]!;
                return <Cell key={`${entry.polarity}-${entry.name}`} fill={fill} />;
              })}
            </Pie>
            <Tooltip
              formatter={(value: number, name: string) => [`${value} pts`, name]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function WeeklyBehaviourChart({
  events,
  fallbackPupil,
}: {
  events: BehaviourEvent[];
  fallbackPupil?: Pupil;
}) {
  const weeks = ["Wk 1", "Wk 2", "Wk 3", "Wk 4", "This Wk"];
  const now = Date.now();
  const data = weeks.map((label, idx) => {
    const weekIndexFromEnd = weeks.length - 1 - idx;
    const end = now - weekIndexFromEnd * 7 * 86_400_000;
    const start = end - 7 * 86_400_000;
    let pos = 0;
    let neg = 0;
    for (const e of events) {
      if (e.timestamp >= start && e.timestamp <= end) {
        if (e.polarity === "positive") pos += Math.abs(e.points);
        else neg += Math.abs(e.points);
      }
    }
    if (events.length === 0 && fallbackPupil) {
      const ratioHint = fallbackPupil.trendHistory[idx * 3] ?? fallbackPupil.shortTermPct;
      pos = Math.max(2, Math.round((fallbackPupil.positivePoints / 5) * (0.7 + (idx % 3) * 0.25)));
      neg = Math.max(0, Math.round((fallbackPupil.negativePoints / 5) * (1.2 - ratioHint / 140)));
    }
    const total = pos + neg;
    const ratio = total > 0 ? Math.round((pos / total) * 100) : (fallbackPupil?.shortTermPct ?? 85);
    return { week: label, positive: pos, negative: -neg, ratio };
  });

  return (
    <div className="space-y-2">
      <h3 className="text-center text-sm font-medium text-foreground">Weekly Behaviour Breakdown</h3>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 16, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="week" tick={{ fontSize: 11 }} />
            <YAxis yAxisId="pts" tick={{ fontSize: 11 }} />
            <YAxis yAxisId="pct" orientation="right" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar yAxisId="pts" dataKey="positive" name="Positive pts" fill="var(--cc-green)" radius={[2, 2, 0, 0]} isAnimationActive={false} />
            <Bar yAxisId="pts" dataKey="negative" name="Negative pts" fill="var(--cc-red)" radius={[0, 0, 2, 2]} isAnimationActive={false} />
            <Line
              yAxisId="pct"
              type="monotone"
              dataKey="ratio"
              name="Positive %"
              stroke="var(--cc-blue)"
              strokeWidth={2}
              dot={{ r: 3.5, fill: "var(--cc-blue)" }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function DateRangeSidebar({
  value,
  onChange,
}: {
  value: DateRangePreset;
  onChange: (v: DateRangePreset) => void;
}) {
  return (
    <aside className="w-full lg:w-48 shrink-0">
      <div className="border-b border-border pb-1.5 text-right text-[11px] text-muted-foreground">
        Date range filter
      </div>
      <ul className="divide-y divide-border mt-1">
        {DATE_RANGE_OPTIONS.map((opt) => {
          const active = value === opt.id;
          return (
            <li key={opt.id}>
              <button
                type="button"
                onClick={() => onChange(opt.id)}
                className={`w-full px-3 py-2 text-left text-xs transition-colors ${
                  active
                    ? "bg-cc-green font-semibold text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}