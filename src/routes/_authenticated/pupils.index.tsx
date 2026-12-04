import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Flag, Search, Star, Award } from "lucide-react";
import { useClassCharts } from "@/context/ClassChartsContext";
import { PupilAvatar } from "@/components/classcharts/PupilAvatar";
import { SparklineChart } from "@/components/classcharts/SparklineChart";
import { BehaviourAwardModal } from "@/components/classcharts/BehaviourAwardModal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { HouseName, YearGroup } from "@/types/classcharts";

export const Route = createFileRoute("/_authenticated/pupils/")({
  head: () => ({
    meta: [
      { title: "Pupils (1,200) · Hargrave Secondary School ClassCharts" },
      {
        name: "description",
        content: "Search and manage all 1,200 students at Hargrave Secondary School across Years 7–11 and 40 form groups.",
      },
      { property: "og:title", content: "Pupils (1,200) · Hargrave Secondary School ClassCharts" },
      {
        property: "og:description",
        content: "Search and manage all 1,200 students at Hargrave Secondary School across Years 7–11 and 40 form groups.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PupilsDirectoryPage,
});

const PAGE_SIZE = 40;

function PupilsDirectoryPage() {
  const { pupils } = useClassCharts();
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState<YearGroup | "all">("all");
  const [formFilter, setFormFilter] = useState<string>("all");
  const [houseFilter, setHouseFilter] = useState<HouseName | "all">("all");
  const [flagFilter, setFlagFilter] = useState<"all" | "sen" | "fsm" | "eal" | "gifted" | "concern">("all");
  const [sortBy, setSortBy] = useState<"name" | "score_desc" | "score_asc" | "short_asc">("name");
  const [page, setPage] = useState(1);
  const [awardPupilId, setAwardPupilId] = useState<string | null>(null);

  const forms = useMemo(() => {
    const list = new Set<string>();
    for (const p of pupils) {
      if (yearFilter === "all" || p.year === yearFilter) list.add(p.form);
    }
    return Array.from(list);
  }, [pupils, yearFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = pupils.filter((p) => {
      if (yearFilter !== "all" && p.year !== yearFilter) return false;
      if (formFilter !== "all" && p.form !== formFilter) return false;
      if (houseFilter !== "all" && p.house !== houseFilter) return false;
      if (flagFilter === "sen" && !p.sen) return false;
      if (flagFilter === "fsm" && !p.fsm) return false;
      if (flagFilter === "eal" && !p.eal) return false;
      if (flagFilter === "gifted" && !p.gifted) return false;
      if (flagFilter === "concern" && p.shortTermPct >= 60) return false;
      if (q && !`${p.firstName} ${p.lastName} ${p.form} ${p.house}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "score_desc") return (b.positivePoints - b.negativePoints) - (a.positivePoints - a.negativePoints);
      if (sortBy === "score_asc") return (a.positivePoints - a.negativePoints) - (b.positivePoints - b.negativePoints);
      if (sortBy === "short_asc") return a.shortTermPct - b.shortTermPct;
      return `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`);
    });
  }, [flagFilter, formFilter, houseFilter, pupils, search, sortBy, yearFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-4">
        <div>
          <h1 className="cc-heading text-3xl">Pupils Directory</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Showing {filtered.length.toLocaleString()} of {pupils.length.toLocaleString()} students across Years 7–11.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or form..."
              className="pl-8 h-8 text-xs"
            />
          </div>
          <select
            aria-label="Year"
            value={yearFilter}
            onChange={(e) => {
              setYearFilter(e.target.value === "all" ? "all" : (Number(e.target.value) as YearGroup));
              setFormFilter("all");
              setPage(1);
            }}
            className="h-8 rounded border border-input bg-background px-2 text-xs"
          >
            <option value="all">All Years</option>
            <option value="7">Year 7</option>
            <option value="8">Year 8</option>
            <option value="9">Year 9</option>
            <option value="10">Year 10</option>
            <option value="11">Year 11</option>
          </select>
          <select
            aria-label="Form"
            value={formFilter}
            onChange={(e) => {
              setFormFilter(e.target.value);
              setPage(1);
            }}
            className="h-8 rounded border border-input bg-background px-2 text-xs"
          >
            <option value="all">All Forms</option>
            {forms.map((f) => (
              <option key={f} value={f}>Form {f}</option>
            ))}
          </select>
          <select
            aria-label="House"
            value={houseFilter}
            onChange={(e) => {
              setHouseFilter(e.target.value as HouseName | "all");
              setPage(1);
            }}
            className="h-8 rounded border border-input bg-background px-2 text-xs"
          >
            <option value="all">All Houses</option>
            <option value="Oak">Oak</option>
            <option value="Ash">Ash</option>
            <option value="Elm">Elm</option>
            <option value="Beech">Beech</option>
          </select>
          <select
            aria-label="Pupil attribute"
            value={flagFilter}
            onChange={(e) => {
              setFlagFilter(e.target.value as typeof flagFilter);
              setPage(1);
            }}
            className="h-8 rounded border border-input bg-background px-2 text-xs"
          >
            <option value="all">All Cohorts</option>
            <option value="concern">Pastoral Concern (&lt;60%)</option>
            <option value="sen">SEN</option>
            <option value="fsm">FSM</option>
            <option value="eal">EAL</option>
            <option value="gifted">Gifted</option>
          </select>
          <select
            aria-label="Sort order"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-8 rounded border border-input bg-background px-2 text-xs"
          >
            <option value="name">Sort: Surname A–Z</option>
            <option value="score_desc">Sort: Highest Score</option>
            <option value="score_asc">Sort: Lowest Score</option>
            <option value="short_asc">Sort: Lowest Short-Term %</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-cc-surface border-b border-border text-xs text-muted-foreground">
            <tr>
              <th className="py-2.5 px-3 text-left font-semibold">Pupil</th>
              <th className="py-2.5 px-3 text-left font-semibold">Form &amp; House</th>
              <th className="py-2.5 px-3 text-left font-semibold">Flags &amp; Target</th>
              <th className="py-2.5 px-3 text-center font-semibold">Score</th>
              <th className="py-2.5 px-3 text-center font-semibold">Short / Long Term</th>
              <th className="py-2.5 px-3 text-center font-semibold hidden md:table-cell">Progress</th>
              <th className="py-2.5 px-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {pageSlice.map((p) => {
              const score = p.positivePoints - p.negativePoints;
              return (
                <tr key={p.id} className="hover:bg-muted/40">
                  <td className="py-2 px-3">
                    <Link
                      to="/pupils/$pupilId"
                      params={{ pupilId: p.id }}
                      className="flex items-center gap-2.5 hover:underline"
                    >
                      <PupilAvatar pupil={p} size="sm" />
                      <span className="font-medium text-foreground">
                        {p.firstName} {p.lastName}
                      </span>
                    </Link>
                  </td>
                  <td className="py-2 px-3 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{p.form}</span> · {p.house} · {p.classIds.length - 1} classes
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-xs bg-cc-orange px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                        {p.targetLevel}
                      </span>
                      {p.fsm && <span className="text-[10px] font-bold text-cc-green-deep">FSM</span>}
                      {p.sen && <span className="text-[10px] font-bold text-cc-blue">SEN</span>}
                      {p.eal && <Flag className="h-3 w-3 fill-cc-blue text-cc-blue" />}
                      {p.gifted && <Star className="h-3 w-3 fill-cc-gold text-cc-gold" />}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-center">
                    <span
                      className={`inline-flex h-6 min-w-8 items-center justify-center rounded-full px-2 text-xs font-bold text-primary-foreground ${
                        score >= 0 ? "bg-cc-green" : "bg-cc-red"
                      }`}
                    >
                      {score}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-center text-xs tabular-nums">
                    <span className={p.shortTermPct < 60 ? "font-semibold text-cc-red" : "text-foreground"}>
                      {p.shortTermPct}%
                    </span>
                    <span className="text-muted-foreground"> / {p.longTermPct}%</span>
                  </td>
                  <td className="py-2 px-3 hidden md:table-cell">
                    <div className="flex justify-center">
                      <SparklineChart values={p.trendHistory} width={84} height={22} />
                    </div>
                  </td>
                  <td className="py-2 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAwardPupilId(p.id)}
                        className="inline-flex items-center gap-1 rounded border border-border bg-cc-surface px-2 py-1 text-xs font-medium text-foreground hover:border-cc-green"
                      >
                        <Award className="h-3.5 w-3.5 text-cc-green-deep" /> Award
                      </button>
                      <Link
                        to="/pupils/$pupilId"
                        params={{ pupilId: p.id }}
                        className="cc-btn-green rounded px-2.5 py-1 text-xs"
                      >
                        Report
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Page {safePage} of {totalPages} ({filtered.length.toLocaleString()} pupils)
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      </div>

      <BehaviourAwardModal
        open={awardPupilId !== null}
        onOpenChange={(open) => !open && setAwardPupilId(null)}
        pupilIds={awardPupilId ? [awardPupilId] : []}
      />
    </main>
  );
}