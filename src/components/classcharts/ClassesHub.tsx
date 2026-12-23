import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRightLeft,
  Bell,
  Briefcase,
  Calendar,
  ClipboardList,
  Link2,
  Search,
  Star,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useClassCharts } from "@/context/ClassChartsContext";
import { SUBJECT_DEFS } from "@/data/schoolGenerator";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Pupil, SchoolClass } from "@/types/classcharts";

interface TimetableSlot {
  time: string;
  code: string;
  room: string;
}

const MY_CLASSES_STORAGE_KEY = "hargrave_my_class_ids";

function SubjectBadge({ subject, isForm }: { subject: string; isForm: boolean }) {
  const s = subject.toLowerCase();
  if (isForm) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-cc-blue bg-cc-blue-soft/30 text-cc-blue shadow-xs">
        <span className="text-base font-black tracking-wider">FORM</span>
      </div>
    );
  }
  if (s.includes("welsh") || s.includes("cymraeg")) {
    return (
      <div className="flex h-16 w-20 shrink-0 flex-col items-center justify-center rounded-md border-2 border-emerald-600 bg-red-50 text-red-700 shadow-xs">
        <span className="text-lg font-black tracking-tight">CYM</span>
        <span className="text-[9px] font-bold text-emerald-700">WELSH</span>
      </div>
    );
  }
  if (s.includes("math")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-[#e83e8c] bg-pink-50 text-[#e83e8c] shadow-xs">
        <span className="text-2xl font-black tracking-tight">1+2</span>
      </div>
    );
  }
  if (s.includes("eng")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-sky-500 bg-sky-50 text-sky-600 shadow-xs">
        <span className="text-2xl font-black italic tracking-tighter">AA</span>
      </div>
    );
  }
  if (s.includes("computer")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-indigo-500 bg-indigo-50 text-indigo-700 shadow-xs">
        <span className="text-lg font-black tracking-tight">&lt;/&gt;</span>
      </div>
    );
  }
  if (s.includes("tech")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-orange-500 bg-orange-50 text-orange-700 shadow-xs">
        <span className="text-lg font-black tracking-tight">D&amp;T</span>
      </div>
    );
  }
  if (s.includes("french")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-blue-600 bg-blue-50 text-blue-700 shadow-xs">
        <span className="text-lg font-black tracking-tight">FR</span>
      </div>
    );
  }
  if (s.includes("religious")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-violet-500 bg-violet-50 text-violet-700 shadow-xs">
        <span className="text-lg font-black tracking-tight">RE</span>
      </div>
    );
  }
  if (s.includes("health") || s.includes("wellbeing")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-teal-500 bg-teal-50 text-teal-700 shadow-xs">
        <span className="text-sm font-black tracking-tight">HWB</span>
      </div>
    );
  }
  if (s === "pe" || s.includes("physical") || s.includes("core pe")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-lime-600 bg-lime-50 text-lime-700 shadow-xs">
        <span className="text-xl font-black tracking-tight">PE</span>
      </div>
    );
  }
  if (s.includes("geo") || s.includes("hist") || s.includes("hum")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-[#ff4757] bg-rose-50 text-[#ff4757] shadow-xs">
        <Briefcase className="h-8 w-8" />
      </div>
    );
  }
  if (s.includes("sci") || s.includes("bio") || s.includes("chem") || s.includes("phy")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-emerald-500 bg-emerald-50 text-emerald-600 shadow-xs">
        <span className="text-lg font-black tracking-tight">SCI</span>
      </div>
    );
  }
  if (s.includes("drama")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-fuchsia-500 bg-fuchsia-50 text-fuchsia-700 shadow-xs">
        <span className="text-sm font-black tracking-tight">DRA</span>
      </div>
    );
  }
  if (s.includes("music")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-cyan-600 bg-cyan-50 text-cyan-700 shadow-xs">
        <span className="text-sm font-black tracking-tight">MUS</span>
      </div>
    );
  }
  if (s.includes("art")) {
    return (
      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-amber-500 bg-amber-50 text-amber-700 shadow-xs">
        <span className="text-sm font-black tracking-tight">ART</span>
      </div>
    );
  }
  return (
    <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-primary/40 bg-primary/10 text-primary shadow-xs">
      <span className="text-sm font-black uppercase">
        {subject.slice(0, 4)}
      </span>
    </div>
  );
}

const TIMETABLE_SLOTS: TimetableSlot[] = [
  { time: "09:15 - 10:15", code: "10C1/Cy", room: "W1" },
  { time: "10:15 - 11:15", code: "11C1/Ge", room: "G1" },
  { time: "11:35 - 12:35", code: "9C1/Re", room: "H1" },
  { time: "12:35 - 13:35", code: "10H2/Ma", room: "M2" },
  { time: "14:30 - 15:30", code: "11C2/Cs", room: "IT2" },
];

const WEEKDAYS = [
  { day: 17, name: "MON" },
  { day: 18, name: "TUE" },
  { day: 19, name: "WED" },
  { day: 20, name: "THU" },
  { day: 21, name: "FRI" },
];

export function ClassesHub() {
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>(TIMETABLE_SLOTS);
  const [pinnedClassIds, setPinnedClassIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"mine" | "all">("mine");
  const [editTimetableOpen, setEditTimetableOpen] = useState(false);

  useEffect(() => {
    try {
      const savedSlots = localStorage.getItem("hargrave_timetable_slots");
      if (savedSlots) {
        const parsed = JSON.parse(savedSlots) as TimetableSlot[];
        if (Array.isArray(parsed)) setTimetableSlots(parsed);
      }
    } catch {
      // Ignore malformed saved timetable
    }
    try {
      const savedPins = localStorage.getItem(MY_CLASSES_STORAGE_KEY);
      if (savedPins) {
        const parsed = JSON.parse(savedPins) as string[];
        if (Array.isArray(parsed)) setPinnedClassIds(parsed);
      }
    } catch {
      // Ignore malformed saved pins
    }
  }, []);

  const { classes, pupils, pupilById, movePupilClass, staffName } = useClassCharts();
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("all");
  const [kindFilter, setKindFilter] = useState("all");
  const [bandFilter, setBandFilter] = useState("all");
  const [setFilter, setSetFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [selectedDay, setSelectedDay] = useState(20);
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [customDateInput, setCustomDateInput] = useState("20/2/2026");
  const [activeDateDisplay, setActiveDateDisplay] = useState("February 20 2026");

  // Move pupils between classes / sets modal state
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [moveSearch, setMoveSearch] = useState("");
  const [targetByPupil, setTargetByPupil] = useState<Record<string, string>>({});

  const pinnedSet = useMemo(() => new Set(pinnedClassIds), [pinnedClassIds]);

  const timetableCodeSet = useMemo(() => {
    return new Set(
      timetableSlots
        .map((s) => s.code.trim().toLowerCase())
        .filter(Boolean),
    );
  }, [timetableSlots]);

  const myClassIds = useMemo(() => {
    const ids = new Set<string>(pinnedClassIds);
    const normalizedStaff = staffName.trim().toLowerCase();
    for (const cls of classes) {
      const code = cls.code.trim().toLowerCase();
      const name = cls.name.trim().toLowerCase();
      if (timetableCodeSet.has(code) || timetableCodeSet.has(name)) {
        ids.add(cls.id);
      } else if (
        normalizedStaff &&
        normalizedStaff !== "staff member" &&
        cls.teacher.trim().toLowerCase() === normalizedStaff
      ) {
        ids.add(cls.id);
      }
    }
    return ids;
  }, [classes, pinnedClassIds, staffName, timetableCodeSet]);

  const togglePinnedClass = (cls: SchoolClass) => {
    setPinnedClassIds((prev) => {
      const exists = prev.includes(cls.id);
      const next = exists ? prev.filter((id) => id !== cls.id) : [...prev, cls.id];
      try {
        localStorage.setItem(MY_CLASSES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      toast.success(
        exists ? `Removed ${cls.code} from Your Classes` : `Added ${cls.code} to Your Classes`,
      );
      return next;
    });
  };

  const activeEditingClass = editingClass
    ? classes.find((c) => c.id === editingClass.id) ?? editingClass
    : null;

  const destinationClasses = useMemo(() => {
    if (!activeEditingClass || activeEditingClass.isForm || !activeEditingClass.subjectCode) {
      return [];
    }
    return classes
      .filter(
        (c) =>
          !c.isForm &&
          c.year === activeEditingClass.year &&
          c.subjectCode === activeEditingClass.subjectCode,
      )
      .sort((a, b) => {
        const aBand = a.band ? (a.band === "C" ? 0 : 1) : 2;
        const bBand = b.band ? (b.band === "C" ? 0 : 1) : 2;
        if (aBand !== bBand) return aBand - bBand;
        return (a.setNumber ?? 9) - (b.setNumber ?? 9);
      });
  }, [activeEditingClass, classes]);

  const editingPupils = useMemo(() => {
    if (!activeEditingClass) return [];
    const list = activeEditingClass.pupilIds
      .map((id) => pupilById.get(id))
      .filter((p): p is Pupil => Boolean(p));
    if (!moveSearch.trim()) return list;
    const q = moveSearch.toLowerCase();
    return list.filter(
      (p) =>
        `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
        p.form.toLowerCase().includes(q),
    );
  }, [activeEditingClass, moveSearch, pupilById]);

  const filtered = useMemo(() => {
    return classes
      .filter((c) => {
        if (activeTab === "mine" && !myClassIds.has(c.id)) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          if (
            !c.name.toLowerCase().includes(q) &&
            !c.code.toLowerCase().includes(q) &&
            !c.subject.toLowerCase().includes(q) &&
            !c.room.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        if (yearFilter !== "all" && String(c.year) !== yearFilter) return false;
        if (kindFilter === "forms" && !c.isForm) return false;
        if (kindFilter === "subjects" && c.isForm) return false;
        if (bandFilter !== "all" && c.band !== bandFilter) return false;
        if (setFilter !== "all" && String(c.setNumber ?? "") !== setFilter) return false;
        if (subjectFilter !== "all" && c.subjectCode !== subjectFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        if (a.isForm !== b.isForm) return a.isForm ? -1 : 1;
        if (a.subjectCode !== b.subjectCode) {
          return (a.subjectCode ?? "").localeCompare(b.subjectCode ?? "");
        }
        const aBand = a.band === "C" ? 0 : a.band === "H" ? 1 : 2;
        const bBand = b.band === "C" ? 0 : b.band === "H" ? 1 : 2;
        if (aBand !== bBand) return aBand - bBand;
        return (a.setNumber ?? 9) - (b.setNumber ?? 9);
      });
  }, [activeTab, bandFilter, classes, kindFilter, myClassIds, search, setFilter, subjectFilter, yearFilter]);

  const openEditClass = (cls: SchoolClass) => {
    setEditingClass(cls);
    setMoveSearch("");
    setTargetByPupil({});
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-4 space-y-4">
      {/* TIMETABLE HEADER SECTION */}
      <div className="rounded-lg border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={() => setDateModalOpen(true)}
              className="bg-[#ff8c00] hover:bg-[#e67e00] text-white font-bold text-xs h-9 px-3.5 shadow-xs"
            >
              <Calendar className="h-4 w-4 mr-1" />
              Date
            </Button>
            <span className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
              {activeDateDisplay}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {WEEKDAYS.map((w) => {
              const isActive = selectedDay === w.day;
              return (
                <button
                  key={w.day}
                  type="button"
                  onClick={() => {
                    setSelectedDay(w.day);
                    setActiveDateDisplay(`February ${w.day} 2026`);
                    setCustomDateInput(`${w.day}/2/2026`);
                  }}
                  className={`flex flex-col items-center justify-center w-11 h-11 rounded-md text-xs font-bold transition-all ${
                    isActive
                      ? "bg-[#007bff] text-white shadow-sm ring-2 ring-[#007bff]/40"
                      : "bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="text-[13px] leading-tight">{w.day}</span>
                  <span className="text-[9px] uppercase tracking-wider">{w.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border pt-4 overflow-x-auto mt-4">
          <div className="flex items-center gap-6 min-w-max">
            {timetableSlots.map((slot, idx) => (
              <div key={idx} className="flex flex-col text-center">
                <span className="text-[11px] font-semibold text-muted-foreground">
                  {slot.time}
                </span>
                <span className="text-sm font-bold text-foreground">{slot.code}</span>
                <span className="text-[11px] text-muted-foreground font-medium">
                  {slot.room}
                </span>
              </div>
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEditTimetableOpen(true)}
              className="text-xs font-bold text-muted-foreground hover:text-foreground h-8 px-2 self-center border border-dashed border-border"
            >
              Customise
            </Button>
          </div>
        </div>
      </div>

      {/* YOUR CLASSES / ALL CLASSES TABS */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border">
        <div className="flex items-center gap-1" role="tablist" aria-label="Class views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "mine"}
            onClick={() => setActiveTab("mine")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-bold transition-colors ${
              activeTab === "mine"
                ? "border-[#1e88e5] text-[#1e88e5]"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Star className={`h-4 w-4 ${activeTab === "mine" ? "fill-[#1e88e5]" : ""}`} />
            <span>Your Classes</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                activeTab === "mine"
                  ? "bg-[#1e88e5]/10 text-[#1e88e5]"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {myClassIds.size}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "all"}
            onClick={() => setActiveTab("all")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-bold transition-colors ${
              activeTab === "all"
                ? "border-[#1e88e5] text-[#1e88e5]"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="h-4 w-4" />
            <span>All Classes</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                activeTab === "all"
                  ? "bg-[#1e88e5]/10 text-[#1e88e5]"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {classes.length}
            </span>
          </button>
        </div>

        <p className="pb-2 text-xs text-muted-foreground">
          {activeTab === "mine"
            ? "Includes your timetable, classes assigned to you, and starred classes."
            : "Click the star on any class card to add it to Your Classes."}
        </p>
      </div>

      {/* BAND / SHARED-SET INFO STRIP */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-2 text-xs text-muted-foreground">
        <Link2 className="h-3.5 w-3.5 text-primary shrink-0" />
        <span>
          <strong className="text-foreground">Shared sets:</strong> History, Geography, RE, Computer Science, French &amp; Welsh move together.
        </span>
        <span className="hidden sm:inline text-border">·</span>
        <span>
          <strong className="text-foreground">Years 7–9:</strong> C &amp; H bands randomised (3 sets each).
        </span>
        <span className="hidden sm:inline text-border">·</span>
        <span>
          <strong className="text-foreground">Years 10–11 (GCSE):</strong> C band is <strong className="text-foreground">Higher</strong>, H band is <strong className="text-foreground">Foundation</strong>.
        </span>
      </div>

      {/* QUICK-ACTION BAR & FILTERS */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => toast.info("3 pastoral announcements active")}
            className="gap-1.5 text-xs font-bold"
          >
            <Bell className="h-3.5 w-3.5 text-amber-500" />
            Announcements (3)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => toast.info("5 parent absences logged today")}
            className="gap-1.5 text-xs font-bold"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
            Parent Absences (5)
          </Button>
          {pupils.length > 0 && (
            <Link
              to="/pupils"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50/70 px-3 text-xs font-bold text-amber-800 hover:bg-amber-100"
            >
              <ClipboardList className="h-3.5 w-3.5 text-amber-600" />
              On-Report Card
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-44">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search classes..."
              className="h-8 pl-8 text-xs"
            />
          </div>
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="h-8 rounded-md border border-border bg-background px-2 text-xs font-semibold"
          >
            <option value="all">All Years</option>
            <option value="7">Year 7</option>
            <option value="8">Year 8</option>
            <option value="9">Year 9</option>
            <option value="10">Year 10 (GCSE)</option>
            <option value="11">Year 11 (GCSE)</option>
          </select>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="h-8 rounded-md border border-border bg-background px-2 text-xs font-semibold"
          >
            <option value="all">All Subjects</option>
            {SUBJECT_DEFS.map((s) => (
              <option key={s.code} value={s.code}>
                {s.ks3Name}
                {s.sharedSetGroup ? " (Shared)" : ""}
              </option>
            ))}
          </select>
          <select
            value={bandFilter}
            onChange={(e) => setBandFilter(e.target.value)}
            className="h-8 rounded-md border border-border bg-background px-2 text-xs font-semibold"
          >
            <option value="all">All Bands</option>
            <option value="C">C Band (Y10+ Higher)</option>
            <option value="H">H Band (Y10+ Foundation)</option>
          </select>
          <select
            value={setFilter}
            onChange={(e) => setSetFilter(e.target.value)}
            className="h-8 rounded-md border border-border bg-background px-2 text-xs font-semibold"
          >
            <option value="all">All Sets</option>
            <option value="1">Set 1</option>
            <option value="2">Set 2</option>
            <option value="3">Set 3</option>
          </select>
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
            className="h-8 rounded-md border border-border bg-background px-2 text-xs font-semibold"
          >
            <option value="all">All Classes</option>
            <option value="forms">Form Groups</option>
            <option value="subjects">Subject Classes</option>
          </select>
        </div>
      </div>

      {/* CLASS CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* ALL PUPILS SPECIAL CARD */}
        <div className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md border-2 border-emerald-500 bg-emerald-50 text-emerald-600 shadow-xs">
              <Users className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold italic text-foreground tracking-tight">
                All pupils
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Pupils: {pupils.length}
              </p>
              <p className="text-xs text-muted-foreground">
                Showing {filtered.length} of{" "}
                {activeTab === "mine" ? myClassIds.size : classes.length}{" "}
                {activeTab === "mine" ? "your classes" : "classes"}
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
            <div className="flex items-center gap-2">
              <Link
                to="/pupils"
                className="inline-flex items-center rounded bg-[#28a745] hover:bg-[#218838] text-white px-3 py-1.5 text-xs font-bold shadow-2xs transition-colors"
              >
                Display
              </Link>
              <Link
                to="/analytics"
                className="inline-flex items-center rounded bg-[#007bff] hover:bg-[#0069d9] text-white px-3 py-1.5 text-xs font-bold shadow-2xs transition-colors"
              >
                Reports
              </Link>
            </div>
          </div>
        </div>

        {/* EMPTY STATE FOR YOUR CLASSES */}
        {activeTab === "mine" && filtered.length === 0 && (
          <div className="md:col-span-2 lg:col-span-2 flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 p-8 text-center">
            <Star className="h-8 w-8 text-muted-foreground mb-2" />
            <h3 className="text-sm font-bold text-foreground">No classes in Your Classes yet</h3>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Browse All Classes and click the star on any class to pin it here, or add class codes to your timetable above.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => setActiveTab("all")}
              className="mt-4 bg-[#1e88e5] hover:bg-[#1565c0] text-white text-xs font-bold"
            >
              Browse All Classes
            </Button>
          </div>
        )}

        {/* REGULAR CLASS CARDS */}
        {filtered.map((cls) => {
          const isPinned = pinnedSet.has(cls.id);
          const inTimetable =
            timetableCodeSet.has(cls.code.trim().toLowerCase()) ||
            timetableCodeSet.has(cls.name.trim().toLowerCase());
          return (
            <div
              key={cls.id}
              className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 shadow-xs hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-4">
                <SubjectBadge subject={cls.subject} isForm={cls.isForm} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-foreground leading-tight line-clamp-2">
                      {cls.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => togglePinnedClass(cls)}
                      title={isPinned ? "Remove from Your Classes" : "Pin to Your Classes"}
                      aria-label={isPinned ? `Remove ${cls.code} from Your Classes` : `Pin ${cls.code} to Your Classes`}
                      className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-amber-500 transition-colors"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          isPinned ? "fill-amber-400 text-amber-500" : ""
                        }`}
                      />
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Pupils: {cls.pupilIds.length} · Room: {cls.room}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {inTimetable && (
                      <span className="inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        On timetable
                      </span>
                    )}
                    {!cls.isForm && cls.band && cls.setNumber && (
                      <span
                        className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          cls.bandTier === "Higher"
                            ? "bg-indigo-100 text-indigo-800"
                            : cls.bandTier === "Foundation"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-muted text-foreground"
                        }`}
                      >
                        {cls.band} Band · Set {cls.setNumber}
                        {cls.bandTier ? ` (${cls.bandTier})` : ""}
                      </span>
                    )}
                    {!cls.isForm && cls.isGcse && (
                      <span className="inline-flex items-center rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        GCSE
                      </span>
                    )}
                    {!cls.isForm && cls.sharedSetGroup && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800">
                        <Link2 className="h-2.5 w-2.5" />
                        Shared set
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
                <div className="flex items-center gap-2">
                  <Link
                    to="/classes/$classId"
                    params={{ classId: cls.id }}
                    className="inline-flex items-center rounded bg-[#28a745] hover:bg-[#218838] text-white px-4 py-1.5 text-xs font-bold shadow-2xs transition-colors"
                  >
                    Start
                  </Link>
                  <Link
                    to="/analytics"
                    className="inline-flex items-center rounded bg-[#007bff] hover:bg-[#0069d9] text-white px-3 py-1.5 text-xs font-bold shadow-2xs transition-colors"
                  >
                    Reports
                  </Link>
                </div>
                {!cls.isForm && (
                  <button
                    type="button"
                    onClick={() => openEditClass(cls)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                  >
                    <ArrowRightLeft className="h-3 w-3" />
                    Edit class
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* MOVE PUPILS BETWEEN CLASSES / SETS DIALOG */}
      <Dialog open={Boolean(activeEditingClass)} onOpenChange={(open) => !open && setEditingClass(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Manage Set — {activeEditingClass?.name}
            </DialogTitle>
          </DialogHeader>

          {activeEditingClass?.sharedSetGroup && (
            <div className="flex items-start gap-2 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
              <Link2 className="h-4 w-4 shrink-0 text-sky-600 mt-0.5" />
              <p>
                <strong>Shared set group:</strong> Moving a pupil here automatically moves them in{" "}
                <strong>History, Geography, RE, Computer Science, French, and Welsh</strong> to the matching band and set.
              </p>
            </div>
          )}

          {activeEditingClass?.isGcse && (
            <p className="text-xs text-muted-foreground">
              Year {activeEditingClass.year} GCSE banding: <strong>C Band (C1–C3) is Higher</strong>,{" "}
              <strong>H Band (H1–H3) is Foundation</strong>.
            </p>
          )}

          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={moveSearch}
              onChange={(e) => setMoveSearch(e.target.value)}
              placeholder="Search pupils in this class..."
              className="h-8 pl-8 text-xs"
            />
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border rounded-md border border-border">
            {editingPupils.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted-foreground">
                No pupils match your search.
              </p>
            ) : (
              editingPupils.map((pupil) => {
                const options = destinationClasses.filter((d) => d.id !== activeEditingClass?.id);
                const selectedTarget = targetByPupil[pupil.id] ?? options[0]?.id ?? "";
                return (
                  <div
                    key={pupil.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-foreground">
                        {pupil.firstName} {pupil.lastName}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Form {pupil.form} · Target {pupil.targetLevel}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedTarget}
                        onChange={(e) =>
                          setTargetByPupil((prev) => ({
                            ...prev,
                            [pupil.id]: e.target.value,
                          }))
                        }
                        className="h-8 rounded-md border border-border bg-background px-2 text-xs font-semibold"
                      >
                        {options.map((dest) => (
                          <option key={dest.id} value={dest.id}>
                            {dest.code}
                            {dest.bandTier ? ` (${dest.bandTier})` : ""} · {dest.pupilIds.length} pupils
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 text-xs font-bold"
                        disabled={!selectedTarget || !activeEditingClass}
                        onClick={() => {
                          if (!activeEditingClass || !selectedTarget) return;
                          movePupilClass(pupil.id, activeEditingClass.id, selectedTarget);
                        }}
                      >
                        Move
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex justify-end pt-2">
            <Button size="sm" variant="outline" onClick={() => setEditingClass(null)} className="text-xs font-bold">
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* TIMETABLE CUSTOMISATION DIALOG */}
      <Dialog open={editTimetableOpen} onOpenChange={setEditTimetableOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Customise Your Timetable</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 max-h-[60vh] overflow-y-auto">
            {timetableSlots.map((slot, idx) => (
              <div key={idx} className="flex items-center gap-2 p-2 border border-border rounded-lg bg-muted/20">
                <div className="flex-1 space-y-1">
                  <Input
                    value={slot.time}
                    placeholder="09:15 - 10:15"
                    className="h-8 text-xs font-mono"
                    onChange={(e) => {
                      const updated = [...timetableSlots];
                      const current = updated[idx];
                      if (!current) return;
                      updated[idx] = { ...current, time: e.target.value };
                      setTimetableSlots(updated);
                      localStorage.setItem("hargrave_timetable_slots", JSON.stringify(updated));
                    }}
                  />
                  <div className="flex gap-2">
                    <Input
                      value={slot.code}
                      placeholder="Class (e.g. 10C1/Cy)"
                      className="h-8 text-xs font-bold flex-1"
                      onChange={(e) => {
                        const updated = [...timetableSlots];
                        const current = updated[idx];
                        if (!current) return;
                        updated[idx] = { ...current, code: e.target.value };
                        setTimetableSlots(updated);
                        localStorage.setItem("hargrave_timetable_slots", JSON.stringify(updated));
                      }}
                    />
                    <Input
                      value={slot.room}
                      placeholder="Room (e.g. W1)"
                      className="h-8 text-xs w-24"
                      onChange={(e) => {
                        const updated = [...timetableSlots];
                        const current = updated[idx];
                        if (!current) return;
                        updated[idx] = { ...current, room: e.target.value };
                        setTimetableSlots(updated);
                        localStorage.setItem("hargrave_timetable_slots", JSON.stringify(updated));
                      }}
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-rose-600 hover:text-rose-700 h-8 w-8 p-0"
                  onClick={() => {
                    const updated = timetableSlots.filter((_, i) => i !== idx);
                    setTimetableSlots(updated);
                    localStorage.setItem("hargrave_timetable_slots", JSON.stringify(updated));
                  }}
                >
                  ✕
                </Button>
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full text-xs font-bold"
              onClick={() => {
                const updated = [...timetableSlots, { time: "15:30 - 16:30", code: "Form 7A", room: "T71" }];
                setTimetableSlots(updated);
                localStorage.setItem("hargrave_timetable_slots", JSON.stringify(updated));
              }}
            >
              + Add Timetable Period
            </Button>
          </div>
          <div className="flex justify-end pt-2">
            <Button size="sm" onClick={() => setEditTimetableOpen(false)} className="text-xs font-bold">
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* CHOOSE A DATE DIALOG */}
      <Dialog open={dateModalOpen} onOpenChange={setDateModalOpen}>
        <DialogContent className="max-w-sm p-0 overflow-hidden">
          <div className="bg-[#007bff] text-white px-4 py-3 flex items-center justify-between">
            <span className="font-bold text-sm">Choose a date</span>
            <button
              type="button"
              onClick={() => setDateModalOpen(false)}
              className="rounded p-1 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-4 space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Date:</label>
              <Input
                value={customDateInput}
                onChange={(e) => setCustomDateInput(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div className="rounded border border-border p-2 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold px-1">
                <span className="text-foreground">February 2026</span>
              </div>
              <div className="grid grid-cols-7 text-center text-[11px] text-muted-foreground font-semibold">
                <span>M</span>
                <span>T</span>
                <span>W</span>
                <span>T</span>
                <span>F</span>
                <span>S</span>
                <span>S</span>
              </div>
              <div className="grid grid-cols-7 text-center text-xs gap-1">
                {[16, 17, 18, 19].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setCustomDateInput(`${d}/2/2026`);
                      setSelectedDay(d);
                    }}
                    className="py-1 hover:bg-muted rounded transition-colors"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setCustomDateInput("20/2/2026");
                    setSelectedDay(20);
                  }}
                  className="py-1 rounded bg-[#007bff] text-white font-bold shadow-xs"
                >
                  20
                </button>
                {[21, 22, 23, 24, 25, 26, 27, 28].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setCustomDateInput(`${d}/2/2026`);
                      setSelectedDay(d);
                    }}
                    className="py-1 hover:bg-muted rounded transition-colors"
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                onClick={() => {
                  setActiveDateDisplay(`February ${selectedDay} 2026`);
                  setDateModalOpen(false);
                  toast.success(`Active timetable date changed to ${customDateInput}`);
                }}
                className="bg-[#007bff] hover:bg-[#0069d9] text-white font-bold px-5 h-9"
              >
                OK
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDateModalOpen(false)}
                className="font-semibold px-4 h-9"
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
