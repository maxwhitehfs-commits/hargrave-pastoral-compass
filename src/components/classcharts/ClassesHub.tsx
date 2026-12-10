import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useClassCharts } from "@/context/ClassChartsContext";
import { Input } from "@/components/ui/input";

function SubjectBadge({ subject, isForm }: { subject: string; isForm: boolean }) {
  const s = subject.toLowerCase();

  if (isForm) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-cc-blue bg-cc-blue-soft/30 text-cc-blue shadow-xs">
        <span className="text-xl font-black tracking-wider">FORM</span>
      </div>
    );
  }

  if (s.includes("math")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-pink-500 bg-pink-50 text-pink-600 shadow-xs">
        <span className="text-2xl font-black tracking-tight">1+2</span>
      </div>
    );
  }

  if (s.includes("eng")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-sky-500 bg-sky-50 text-sky-600 shadow-xs">
        <span className="text-2xl font-black italic tracking-tighter">AA</span>
      </div>
    );
  }

  if (s.includes("sci") || s.includes("bio") || s.includes("chem") || s.includes("phys")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-amber-500 bg-amber-50 text-amber-600 shadow-xs">
        <span className="text-xl font-bold">⚗️ Sci</span>
      </div>
    );
  }

  if (s.includes("art")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-purple-500 bg-purple-50 text-purple-600 shadow-xs">
        <span className="text-xl font-bold">🎨 Art</span>
      </div>
    );
  }

  if (s.includes("pe") || s.includes("sport") || s.includes("gym")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-emerald-500 bg-emerald-50 text-emerald-600 shadow-xs">
        <span className="text-xl font-black">PE</span>
      </div>
    );
  }

  if (s.includes("geo") || s.includes("hist") || s.includes("re")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-indigo-500 bg-indigo-50 text-indigo-600 shadow-xs">
        <span className="text-xl font-bold">🌍 Hum</span>
      </div>
    );
  }

  return (
    <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-cc-blue bg-cc-blue-soft/30 text-cc-blue shadow-xs">
      <span className="text-xl font-bold">{subject.slice(0, 4)}</span>
    </div>
  );
}

export function ClassesHub() {
  const { classes } = useClassCharts();
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<"all" | "form" | "subject">("all");

  const filtered = useMemo(() => {
    return classes.filter((c) => {
      const matchSearch =
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.code.toLowerCase().includes(search.toLowerCase()) ||
        c.teacher.toLowerCase().includes(search.toLowerCase()) ||
        c.subject.toLowerCase().includes(search.toLowerCase());
      const matchYear = yearFilter === "all" || String(c.year) === yearFilter;
      const matchKind =
        kindFilter === "all" || (kindFilter === "form" ? c.isForm : !c.isForm);
      return matchSearch && matchYear && matchKind;
    });
  }, [classes, search, yearFilter, kindFilter]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="cc-heading text-3xl font-bold text-foreground">Classes & Form Groups</h1>
          <p className="text-sm text-muted-foreground">
            Select a class to take registers, manage seating plans, and record behaviour.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search classes, teachers, rooms, or subjects..."
            className="pl-9 h-10"
          />
        </div>

        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="h-10 rounded border border-border bg-background px-3 text-sm"
        >
          <option value="all">All Year Groups</option>
          <option value="7">Year 7</option>
          <option value="8">Year 8</option>
          <option value="9">Year 9</option>
          <option value="10">Year 10</option>
          <option value="11">Year 11</option>
        </select>

        <div className="flex rounded border border-border bg-card p-1">
          <button
            type="button"
            onClick={() => setKindFilter("all")}
            className={`rounded px-3 py-1 text-xs font-semibold ${
              kindFilter === "all" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setKindFilter("form")}
            className={`rounded px-3 py-1 text-xs font-semibold ${
              kindFilter === "form" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            Form Groups
          </button>
          <button
            type="button"
            onClick={() => setKindFilter("subject")}
            className={`rounded px-3 py-1 text-xs font-semibold ${
              kindFilter === "subject" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            Subjects
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((cls) => (
          <article
            key={cls.id}
            className="group rounded-lg border border-border bg-card p-4 transition-all hover:border-cc-blue/50 hover:shadow-md flex flex-col justify-between space-y-4"
          >
            <div className="flex items-start gap-4">
              <SubjectBadge subject={cls.subject} isForm={cls.isForm} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-base text-foreground truncate">{cls.name}</h2>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {cls.teacher} · Room {cls.room}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    Year {cls.year}
                  </span>
                  <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {cls.pupilIds.length} Pupils
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
              <Link
                to="/classes/$classId"
                params={{ classId: cls.id }}
                className="cc-btn-green flex items-center justify-center rounded py-1.5 text-xs font-bold"
              >
                Start Class
              </Link>
              <Link
                to="/classes/$classId"
                params={{ classId: cls.id }}
                className="flex items-center justify-center rounded border border-border bg-muted/50 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Seating Plan
              </Link>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
