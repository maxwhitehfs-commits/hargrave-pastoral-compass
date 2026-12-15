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
        <Briefcase className="h-8 w-8" />
      </div>
    );
  }
  if (s.includes("sci") || s.includes("bio") || s.includes("chem") || s.includes("phy")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-emerald-500 bg-emerald-50 text-emerald-600 shadow-xs">
        <span className="text-2xl">⚗️</span>
      </div>
    );
  }
  if (s.includes("art") || s.includes("mus") || s.includes("dra")) {
    return (
      <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-amber-500 bg-amber-50 text-amber-600 shadow-xs">
        <span className="text-2xl">🎨</span>
      </div>
    );
  }
  return (
    <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-primary/40 bg-primary/10 text-primary shadow-xs">
      <span className="text-sm font-black uppercase">
        {subject.slice(0, 4)}
      </span>
    </div>
  );
}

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
  const [timetableSlots, setTimetableSlots] = useState(() => {
    try {
      const saved = localStorage.getItem("hargrave_timetable_slots");
      if (saved) return JSON.parse(saved);
    } catch {}
    return TIMETABLE_SLOTS;
  });
  const [editTimetableOpen, setEditTimetableOpen] = useState(false);

  const { classes, pupils } = useClassCharts();
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("all");
  const [kindFilter, setKindFilter] = useState("all");
  const [selectedDay, setSelectedDay] = useState(20);
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [customDateInput, setCustomDateInput] = useState("20/2/2026");
  const [activeDateDisplay, setActiveDateDisplay] = useState("February 20 2026");

  const [announcementsOpen, setAnnouncementsOpen] = useState(false);
  const [absenceOpen, setAbsenceOpen] = useState(false);
  const [onReportPupil, setOnReportPupil] = useState<Pupil | null>(null);

  const filtered = useMemo(() => {
    return classes.filter((c) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!c.name.toLowerCase().includes(q) && !c.subject.toLowerCase().includes(q) && !c.room.toLowerCase().includes(q)) {
          return false;
        }
      }
      if (yearFilter !== "all" && String(c.year) !== yearFilter) return false;
      if (kindFilter === "forms" && !c.isFormGroup) return false;
      if (kindFilter === "subjects" && c.isFormGroup) return false;
      return true;
    });
  }, [classes, search, yearFilter, kindFilter]);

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

        <div className="border-t lg:border-t-0 lg:border-l border-border pt-4 lg:pt-0 lg:pl-6 overflow-x-auto mt-4">
          <div className="flex items-center gap-6 min-w-max">
            {timetableSlots.map((slot: any, idx: number) => (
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
              ⚙️ Customise
            </Button>
          </div>
        </div>
      </div>

      {/* QUICK-ACTION BAR */}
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
            <option value="10">Year 10</option>
            <option value="11">Year 11</option>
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
            <div className="flex h-16 w-20 items-center justify-center rounded-md border-2 border-emerald-500 bg-emerald-50 text-emerald-600 shadow-xs">
              <Users className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold italic text-foreground tracking-tight">
                All pupils
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Pupils: {pupils.length}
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

        {/* REGULAR CLASS CARDS */}
        {filtered.map((cls) => (
          <div
            key={cls.id}
            className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 shadow-xs hover:shadow-md transition-shadow"
          >
            <div className="flex items-start gap-4">
              <SubjectBadge subject={cls.subject} isForm={cls.isFormGroup} />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold text-foreground leading-tight truncate">
                  {cls.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pupils: {cls.pupilIds.length}/0
                </p>
                <p className="text-xs text-muted-foreground">
                  Room: {cls.room}
                </p>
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
              <button
                type="button"
                onClick={() => toast.info(`Managing ${cls.name} settings`)}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700"
              >
                Edit class
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* TIMETABLE CUSTOMISATION DIALOG */}
      <Dialog open={editTimetableOpen} onOpenChange={setEditTimetableOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Customise Your Timetable</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 max-h-[60vh] overflow-y-auto">
            {timetableSlots.map((slot: any, idx: number) => (
              <div key={idx} className="flex items-center gap-2 p-2 border border-border rounded-lg bg-muted/20">
                <div className="flex-1 space-y-1">
                  <Input
                    value={slot.time}
                    placeholder="09:15 - 10:15"
                    className="h-8 text-xs font-mono"
                    onChange={(e) => {
                      const updated = [...timetableSlots];
                      updated[idx] = { ...updated[idx], time: e.target.value };
                      setTimetableSlots(updated);
                      localStorage.setItem("hargrave_timetable_slots", JSON.stringify(updated));
                    }}
                  />
                  <div className="flex gap-2">
                    <Input
                      value={slot.code}
                      placeholder="Class (e.g. 11C/Gg1)"
                      className="h-8 text-xs font-bold flex-1"
                      onChange={(e) => {
                        const updated = [...timetableSlots];
                        updated[idx] = { ...updated[idx], code: e.target.value };
                        setTimetableSlots(updated);
                        localStorage.setItem("hargrave_timetable_slots", JSON.stringify(updated));
                      }}
                    />
                    <Input
                      value={slot.room}
                      placeholder="Room (e.g. H1)"
                      className="h-8 text-xs w-24"
                      onChange={(e) => {
                        const updated = [...timetableSlots];
                        updated[idx] = { ...updated[idx], room: e.target.value };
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
                    const updated = timetableSlots.filter((_: any, i: number) => i !== idx);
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
                const updated = [...timetableSlots, { time: "15:30 - 16:30", code: "Form 7A", room: "H1" }];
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
