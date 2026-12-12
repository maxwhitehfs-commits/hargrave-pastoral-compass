import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Bell,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Home,
  Search,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useClassCharts } from "@/context/ClassChartsContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Pupil } from "@/types/classcharts";

// Authentic ClassCharts Subject Badges from image-4.png & guide
function SubjectBadge({ subject, isForm }: { subject: string; isForm: boolean }) {
  const s = subject.toLowerCase();

  if (isForm) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-cc-blue bg-cc-blue-soft/30 text-cc-blue shadow-xs">
        <span className="text-base font-black tracking-wider">FORM</span>
      </div>
    );
  }

  if (s.includes("math")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-[#e83e8c] bg-pink-50 text-[#e83e8c] shadow-xs">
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

  if (s.includes("geo") || s.includes("hist") || s.includes("hum") || s.includes("ps")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-[#ff4757] bg-rose-50 text-[#ff4757] shadow-xs">
        <Briefcase className="h-8 w-8 stroke-[2.5]" />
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

  return (
    <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-cc-blue bg-cc-blue-soft/30 text-cc-blue shadow-xs">
      <span className="text-base font-bold">{subject.slice(0, 4)}</span>
    </div>
  );
}

// Timetable periods matching image-4.png
const TIMETABLE_SLOTS = [
  { time: "09:15 - 10:15", code: "11C/Gg1", room: "H1" },
  { time: "10:15 - 11:15", code: "10C/Gg1", room: "H2" },
  { time: "11:35 - 12:35", code: "11B/Hi1", room: "H1" },
  { time: "12:35 - 13:35", code: "11B/Hi1", room: "H1" },
  { time: "14:30 - 15:30", code: "9B/Ps", room: "H4" },
];

const WEEKDAYS = [
  { day: 17, name: "MON" },
  { day: 18, name: "TUE" },
  { day: 19, name: "WED" },
  { day: 20, name: "THU" },
  { day: 21, name: "FRI" },
];

export function ClassesHub() {
  const { classes, pupils } = useClassCharts();
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<"all" | "form" | "subject">("all");

  // Date controls matching image-4.png and image-5.png
  const [selectedDay, setSelectedDay] = useState<number>(20);
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [customDateInput, setCustomDateInput] = useState("20/2/2026");
  const [activeDateDisplay, setActiveDateDisplay] = useState("February 20 2026");

  // Feature Modals
  const [reportClassId, setReportClassId] = useState<string | null>(null);
  const [announcementsOpen, setAnnouncementsOpen] = useState(false);
  const [absenceOpen, setAbsenceOpen] = useState(false);
  const [onReportPupil, setOnReportPupil] = useState<Pupil | null>(null);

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

  const activeReportClass = reportClassId ? classes.find((c) => c.id === reportClassId) : null;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      {/* 1. TOP HEADER & TIMETABLE (IMAGE-4.PNG) */}
      <div className="bg-card rounded-lg border border-border p-5 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6">
        <div className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            {activeDateDisplay}
          </h2>

          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Orange Date Button (image-4.png) */}
            <button
              type="button"
              onClick={() => setDateModalOpen(true)}
              className="flex items-center gap-1.5 rounded-md bg-[#ff8c00] hover:bg-[#e67e00] px-3 py-2 text-white font-bold text-xs shadow-xs transition-colors"
            >
              <Calendar className="h-4 w-4 stroke-[2.5]" />
              <span>Date</span>
            </button>

            {/* Weekdays pills (image-4.png) */}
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

        {/* Timetable Period Slots (image-4.png) */}
        <div className="border-t lg:border-t-0 lg:border-l border-border pt-4 lg:pt-0 lg:pl-6 overflow-x-auto">
          <div className="flex items-center gap-6 min-w-max">
            {TIMETABLE_SLOTS.map((slot, idx) => (
              <div key={idx} className="flex flex-col text-center">
                <span className="text-[11px] font-semibold text-muted-foreground">
                  {slot.time}
                </span>
                <span className="text-sm font-bold text-foreground">
                  {slot.code}
                </span>
                <span className="text-[11px] text-muted-foreground font-medium">
                  {slot.room}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAnnouncementsOpen(true)}
            className="gap-1.5 text-xs font-bold"
          >
            <Bell className="h-3.5 w-3.5 text-amber-500" />
            Announcements (3)
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setAbsenceOpen(true)}
            className="gap-1.5 text-xs font-bold"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
            Parent Absences (5)
          </Button>

          {pupils.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOnReportPupil(pupils[0] ?? null)}
              className="gap-1.5 text-xs font-bold text-amber-800 bg-amber-50/70 border-amber-300"
            >
              <ClipboardList className="h-3.5 w-3.5 text-amber-600" />
              On-Report Card
            </Button>
          )}
        </div>

        {/* Filters */}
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
            className="h-8 rounded-md border border-input bg-background px-2 text-xs font-medium"
          >
            <option value="all">All Years</option>
            <option value="7">Year 7</option>
            <option value="8">Year 8</option>
            <option value="9">Year 9</option>
            <option value="10">Year 10</option>
            <option value="11">Year 11</option>
          </select>

          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as any)}
            className="h-8 rounded-md border border-input bg-background px-2 text-xs font-medium"
          >
            <option value="all">All Classes</option>
            <option value="form">Form Groups</option>
            <option value="subject">Subject Classes</option>
          </select>
        </div>
      </div>

      {/* 2. CARDS GRID (IMAGE-4.PNG) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        {/* "All pupils" Card */}
        <div className="bg-card rounded-lg border border-border shadow-xs overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="border-b border-border/60 px-4 py-2.5 bg-muted/20">
            <span className="text-sm italic font-medium text-muted-foreground">
              All pupils
            </span>
          </div>

          <div className="p-6 flex flex-col items-center justify-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground">
              <Users className="h-9 w-9 stroke-[1.8]" />
            </div>
            <div className="text-4xl font-extrabold text-foreground tracking-tight">
              {pupils.length || 944}
            </div>
          </div>

          <div className="p-4 pt-0 grid grid-cols-2 gap-2">
            <Link
              to="/_authenticated/pupils/"
              className="flex items-center justify-center rounded-md bg-[#28a745] hover:bg-[#218838] py-2 text-xs font-bold text-white shadow-xs transition-colors"
            >
              Display
            </Link>
            <Link
              to="/_authenticated/analytics"
              className="flex items-center justify-center rounded-md bg-[#007bff] hover:bg-[#0069d9] py-2 text-xs font-bold text-white shadow-xs transition-colors"
            >
              Reports
            </Link>
          </div>
        </div>

        {/* Class Cards */}
        {filtered.map((cls) => (
          <div
            key={cls.id}
            className="bg-card rounded-lg border border-border shadow-xs overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
          >
            <div className="border-b border-border/60 px-4 py-2.5 bg-muted/20">
              <span className="text-base font-bold text-foreground">
                {cls.code}
              </span>
            </div>

            <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <div>
                    Pupils: <span className="font-semibold text-foreground">{cls.pupilCount}/0</span>
                  </div>
                  <div>
                    Room: <span className="font-semibold text-foreground">{cls.room}</span>
                  </div>
                </div>

                <SubjectBadge subject={cls.subject} isForm={cls.isForm} />
              </div>

              <div className="pt-2">
                <span className="text-xs font-medium text-muted-foreground truncate block">
                  {cls.name} · {cls.teacher}
                </span>
              </div>
            </div>

            <div className="p-4 pt-0 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/_authenticated/classes/$classId"
                  params={{ classId: cls.id }}
                  className="flex items-center justify-center rounded-md bg-[#28a745] hover:bg-[#218838] py-2 text-xs font-bold text-white shadow-xs transition-colors"
                >
                  Start
                </Link>

                <button
                  type="button"
                  onClick={() => setReportClassId(cls.id)}
                  className="flex items-center justify-center rounded-md bg-[#007bff] hover:bg-[#0069d9] py-2 text-xs font-bold text-white shadow-xs transition-colors"
                >
                  Reports
                </button>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => toast(`Editing class ${cls.code} (${cls.room})`)}
                  className="text-xs font-medium text-[#ff4757] hover:underline"
                >
                  Edit class
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 3. CHOOSE A DATE MODAL (IMAGE-5.PNG) */}
      <Dialog open={dateModalOpen} onOpenChange={setDateModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden border-none shadow-2xl">
          <div className="bg-[#007bff] px-4 py-3 flex items-center justify-between text-white">
            <h3 className="font-bold text-base tracking-tight">Choose a date</h3>
            <button
              type="button"
              onClick={() => setDateModalOpen(false)}
              className="text-white/80 hover:text-white p-1 rounded"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-5 space-y-4 bg-background">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                Choose a date:
              </label>
              <Input
                value={customDateInput}
                onChange={(e) => setCustomDateInput(e.target.value)}
                placeholder="19/2/2026"
                className="h-9 text-sm font-medium border-border"
              />
            </div>

            {/* Calendar widget (image-5.png) */}
            <div className="rounded border border-border p-3 bg-card shadow-xs">
              <div className="flex items-center justify-between border-b border-border pb-2 mb-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => toast("Previous month")}
                  className="p-1 hover:bg-muted rounded"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-1.5 text-foreground">
                  <Home className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>February 2026</span>
                </div>

                <button
                  type="button"
                  onClick={() => toast("Next month")}
                  className="p-1 hover:bg-muted rounded"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-muted-foreground mb-1">
                <span>Sun</span>
                <span>Mon</span>
                <span>Tue</span>
                <span>Wed</span>
                <span>Thu</span>
                <span>Fri</span>
                <span>Sat</span>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                <span className="text-muted-foreground/30 py-1">26</span>
                <span className="text-muted-foreground/30 py-1">27</span>
                <span className="text-muted-foreground/30 py-1">28</span>
                <span className="text-muted-foreground/30 py-1">29</span>
                <span className="text-muted-foreground/30 py-1">30</span>
                <span className="text-muted-foreground/30 py-1">31</span>
                <span className="py-1 hover:bg-muted rounded">1</span>

                {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map((d) => (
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

      {/* Class Report Dialog */}
      {activeReportClass && (
        <Dialog open={Boolean(reportClassId)} onOpenChange={(o) => !o && setReportClassId(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">
                Class Report · {activeReportClass.code} ({activeReportClass.name})
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-border p-3 text-center">
                  <span className="text-xs text-muted-foreground">Pupils</span>
                  <p className="text-xl font-bold">{activeReportClass.pupilCount}</p>
                </div>
                <div className="rounded-lg border border-border p-3 text-center">
                  <span className="text-xs text-muted-foreground">Positives</span>
                  <p className="text-xl font-bold text-[#28a745]">
                    +{activeReportClass.positivePoints}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3 text-center">
                  <span className="text-xs text-muted-foreground">Negatives</span>
                  <p className="text-xl font-bold text-[#e83e8c]">
                    -{activeReportClass.negativePoints}
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={() => setReportClassId(null)}>Close</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Announcements Dialog */}
      <Dialog open={announcementsOpen} onOpenChange={setAnnouncementsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Staff Announcements</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <div className="rounded-lg border border-border p-3 bg-muted/20">
              <span className="text-xs font-bold text-foreground">Whole-school Assembly tomorrow</span>
              <p className="text-xs text-muted-foreground mt-1">Period 1 assembly for Year 7 and 8 in the main hall.</p>
            </div>
            <div className="rounded-lg border border-border p-3 bg-muted/20">
              <span className="text-xs font-bold text-foreground">Lockdown Drill Reminder</span>
              <p className="text-xs text-muted-foreground mt-1">Scheduled for Thursday 2:00 PM. Please brief all tutors.</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Parent Absences Dialog */}
      <Dialog open={absenceOpen} onOpenChange={setAbsenceOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Parent Absence Reports</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <div className="rounded-lg border border-border p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">Darcy Cooke (Year 7)</span>
                <span className="text-[10px] bg-rose-100 text-rose-800 px-2 py-0.5 rounded font-bold">Unwell</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Illness reported by parent Mrs Cooke. Absence authorized.</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* On-Report Pupil Dialog */}
      {onReportPupil && (
        <Dialog open={Boolean(onReportPupil)} onOpenChange={(o) => !o && setOnReportPupil(null)}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">
                Digital On-Report Card · {onReportPupil.firstName} {onReportPupil.lastName}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                <span className="font-bold">Active Pastoral Targets:</span>
                <ol className="list-decimal pl-4 mt-1 space-y-0.5">
                  <li>Settle to starter task in silence within 2 minutes.</li>
                  <li>Bring correct equipment (pen, ruler, planner).</li>
                  <li>Follow teacher instructions first time.</li>
                </ol>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </main>
  );
}
