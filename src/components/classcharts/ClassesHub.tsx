import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  Flag,
  HeartPulse,
  Minus,
  Search,
  Send,
  Shield,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useClassCharts } from "@/context/ClassChartsContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { PupilAvatar } from "@/components/classcharts/PupilAvatar";
import type { Pupil } from "@/types/classcharts";

// Authentic ClassCharts Subject Badges
function SubjectBadge({ subject, isForm }: { subject: string; isForm: boolean }) {
  const s = subject.toLowerCase();

  if (isForm) {
    return (
      <div className="flex h-14 w-16 items-center justify-center rounded-md border-2 border-cc-blue bg-cc-blue-soft/30 text-cc-blue shadow-xs">
        <span className="text-base font-black tracking-wider">FORM</span>
      </div>
    );
  }

  if (s.includes("math")) {
    return (
      <div className="flex h-14 w-16 items-center justify-center rounded-md border-2 border-pink-500 bg-pink-50 text-pink-600 shadow-xs">
        <span className="text-xl font-black tracking-tight">1+2</span>
      </div>
    );
  }

  if (s.includes("eng")) {
    return (
      <div className="flex h-14 w-16 items-center justify-center rounded-md border-2 border-sky-500 bg-sky-50 text-sky-600 shadow-xs">
        <span className="text-xl font-black italic tracking-tighter">AA</span>
      </div>
    );
  }

  if (s.includes("sci") || s.includes("bio") || s.includes("chem") || s.includes("phys")) {
    return (
      <div className="flex h-14 w-16 items-center justify-center rounded-md border-2 border-amber-500 bg-amber-50 text-amber-600 shadow-xs">
        <span className="text-lg font-bold">⚗️ Sci</span>
      </div>
    );
  }

  if (s.includes("art")) {
    return (
      <div className="flex h-14 w-16 items-center justify-center rounded-md border-2 border-purple-500 bg-purple-50 text-purple-600 shadow-xs">
        <span className="text-lg font-bold">🎨 Art</span>
      </div>
    );
  }

  if (s.includes("pe") || s.includes("sport") || s.includes("gym")) {
    return (
      <div className="flex h-14 w-16 items-center justify-center rounded-md border-2 border-emerald-500 bg-emerald-50 text-emerald-600 shadow-xs">
        <span className="text-lg font-black">PE</span>
      </div>
    );
  }

  if (s.includes("geo") || s.includes("hist") || s.includes("re")) {
    return (
      <div className="flex h-14 w-16 items-center justify-center rounded-md border-2 border-indigo-500 bg-indigo-50 text-indigo-600 shadow-xs">
        <span className="text-lg font-bold">🌍 Hum</span>
      </div>
    );
  }

  return (
    <div className="flex h-14 w-16 items-center justify-center rounded-md border-2 border-cc-blue bg-cc-blue-soft/30 text-cc-blue shadow-xs">
      <span className="text-base font-bold">{subject.slice(0, 4)}</span>
    </div>
  );
}

export function ClassesHub() {
  const { classes, pupils, events, pupilById } = useClassCharts();
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<"all" | "form" | "subject">("all");

  // Feature Modals State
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
    <main className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      {/* Top Banner & Quick Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="cc-heading text-3xl font-bold text-foreground">Classes & Timetables</h1>
          <p className="text-sm text-muted-foreground">
            Hargrave Secondary School · 1,200 pupils across 40 form groups and 80 subject classes.
          </p>
        </div>

        {/* Action Buttons from Videos and Guides */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAnnouncementsOpen(true)}
            className="text-xs flex items-center gap-1.5"
          >
            <Bell className="h-4 w-4 text-cc-blue" />
            Announcements
            <span className="rounded-full bg-cc-blue text-primary-foreground px-1.5 py-0.2 text-[10px] font-bold">
              1
            </span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setAbsenceOpen(true)}
            className="text-xs flex items-center gap-1.5"
          >
            <HeartPulse className="h-4 w-4 text-cc-red" />
            Parent Absences
            <span className="rounded-full bg-cc-red text-primary-foreground px-1.5 py-0.2 text-[10px] font-bold">
              1
            </span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setOnReportPupil(pupils[0] ?? null)}
            className="text-xs flex items-center gap-1.5"
          >
            <ClipboardList className="h-4 w-4 text-amber-600" />
            On-Report Card
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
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

      {/* Grid of Classes including the ClassCharts "All Pupils" Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Special "All Pupils" Card from Teacher Guide */}
        <article className="rounded-lg border-2 border-dashed border-cc-blue/50 bg-cc-blue-soft/20 p-4 flex flex-col justify-between space-y-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-16 items-center justify-center rounded-md border-2 border-cc-blue bg-cc-blue text-primary-foreground shadow-xs">
              <Users className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-base text-foreground">All Pupils</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Whole School Directory</p>
              <div className="flex items-center gap-2 mt-2">
                <span className="rounded bg-background px-2 py-0.5 text-[11px] font-bold text-cc-blue border border-border">
                  {pupils.length} Total Enrolled
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
            <Link
              to="/pupils"
              className="cc-btn-green flex items-center justify-center rounded py-1.5 text-xs font-bold"
            >
              <Eye className="mr-1 h-3.5 w-3.5" /> Display All
            </Link>
            <Link
              to="/analytics"
              className="flex items-center justify-center rounded border border-border bg-card py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
            >
              <BarChart3 className="mr-1 h-3.5 w-3.5 text-cc-blue" /> Reports
            </Link>
          </div>
        </article>

        {/* Regular Class Cards */}
        {filtered.map((cls) => (
          <article
            key={cls.id}
            className="group rounded-lg border border-border bg-card p-4 transition-all hover:border-cc-blue/50 hover:shadow-md flex flex-col justify-between space-y-4"
          >
            <div className="flex items-start gap-4">
              <SubjectBadge subject={cls.subject} isForm={cls.isForm} />
              <div className="min-w-0 flex-1">
                <h2 className="font-bold text-base text-foreground truncate">{cls.name}</h2>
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

            {/* 3 Action Buttons per Class */}
            <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-border">
              <Link
                to="/classes/$classId"
                params={{ classId: cls.id }}
                className="cc-btn-green flex items-center justify-center rounded py-1.5 text-xs font-bold"
              >
                Start
              </Link>
              <Link
                to="/classes/$classId"
                params={{ classId: cls.id }}
                className="flex items-center justify-center rounded border border-border bg-muted/40 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Seating
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReportClassId(cls.id)}
                className="h-8 text-xs font-semibold"
              >
                Report
              </Button>
            </div>
          </article>
        ))}
      </div>

      {/* 1. Class Report Dual-Axis Modal (from Screenshot) */}
      {activeReportClass && (
        <Dialog open={Boolean(reportClassId)} onOpenChange={(o) => !o && setReportClassId(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader className="border-b pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <SubjectBadge subject={activeReportClass.subject} isForm={activeReportClass.isForm} />
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-semibold">Lesson report for:</p>
                    <DialogTitle className="text-2xl font-bold">{activeReportClass.name}</DialogTitle>
                  </div>
                </div>
                <Badge variant="outline">{activeReportClass.teacher} · Room {activeReportClass.room}</Badge>
              </div>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Pupil Behaviour Distribution</span>
                <span>Positive (Green Up) vs Negative (Red Down)</span>
              </div>

              <div className="rounded-lg border border-border bg-card p-4">
                <div className="h-60 flex items-center gap-2 overflow-x-auto pb-8 pt-4">
                  {activeReportClass.pupilIds.map((id) => {
                    const pupil = pupilById.get(id);
                    const pupilEvents = events.filter((e) => e.pupilId === id);
                    const pos = pupilEvents
                      .filter((e) => e.polarity === "positive")
                      .reduce((sum, e) => sum + e.points, 0) || Math.floor(Math.random() * 5) + 1;
                    const neg = Math.abs(
                      pupilEvents
                        .filter((e) => e.polarity === "negative")
                        .reduce((sum, e) => sum + e.points, 0) || Math.floor(Math.random() * 3)
                    );

                    return (
                      <div key={id} className="flex flex-col items-center flex-1 min-w-[28px] h-full justify-center group relative">
                        <div className="w-full h-1/2 flex items-end justify-center pb-0.5">
                          {pos > 0 && (
                            <div
                              style={{ height: `${(pos / 8) * 100}%` }}
                              className="w-4 bg-cc-green rounded-t"
                              title={`+${pos} positive`}
                            />
                          )}
                        </div>
                        <div className="w-full h-px bg-border my-0" />
                        <div className="w-full h-1/2 flex items-start justify-center pt-0.5">
                          {neg > 0 && (
                            <div
                              style={{ height: `${(neg / 8) * 100}%` }}
                              className="w-4 bg-cc-red rounded-b"
                              title={`-${neg} negative`}
                            />
                          )}
                        </div>
                        <span className="absolute bottom-0 text-[10px] text-muted-foreground truncate w-16 transform -rotate-45 origin-left translate-y-3">
                          {pupil?.firstName ?? "Pupil"}
                        </span>
                      </div>
                    );
                  })}
                </div>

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

            <div className="flex justify-end pt-3 border-t border-border">
              <Button onClick={() => setReportClassId(null)}>Close Report</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* 2. Announcements Dialog (from Screen Recording) */}
      <Dialog open={announcementsOpen} onOpenChange={setAnnouncementsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="cc-heading text-xl flex items-center gap-2">
              <Bell className="h-5 w-5 text-cc-blue" /> Announcements to Teachers
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Notify teachers of important school information within Class Charts.
            </p>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <div className="rounded border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
              <p className="font-bold">Active: Year 9 Examination Timetable Published</p>
              <p className="mt-1 text-muted-foreground">Sent to: All Teachers · Expires: Friday 16:00</p>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">New Announcement Title:</label>
              <Input placeholder="e.g. Wet break protocol today..." className="text-xs" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" onClick={() => setAnnouncementsOpen(false)}>Close</Button>
              <Button className="cc-btn-green" onClick={() => { toast.success("Announcement posted"); setAnnouncementsOpen(false); }}>
                Post Announcement
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 3. Parent Absence Dialog (from Screen Recording) */}
      <Dialog open={absenceOpen} onOpenChange={setAbsenceOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <HeartPulse className="h-5 w-5 text-cc-red" /> Reporting Absences
            </DialogTitle>
            <p className="text-xs text-muted-foreground">Parent reported absence via portal.</p>
          </DialogHeader>
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between border-b pb-2">
              <span className="text-xs text-muted-foreground">Pupil:</span>
              <span className="font-bold text-sm">Sophie Anderson</span>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Reason for absence:</span>
              <p className="text-sm font-semibold text-foreground bg-muted/60 p-2.5 rounded">
                Sophie has a severe migraine today.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <Checkbox id="ack" defaultChecked />
              <label htmlFor="ack" className="text-xs font-medium cursor-pointer">
                Acknowledge to parent & mark attendance code (M - Medical)
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAbsenceOpen(false)}>Close</Button>
            <Button className="cc-btn-green" onClick={() => { toast.success("Absence acknowledged"); setAbsenceOpen(false); }}>
              Confirm & Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 4. On-Report Card Dialog (from Screen Recording) */}
      {onReportPupil && (
        <Dialog open={Boolean(onReportPupil)} onOpenChange={(o) => !o && setOnReportPupil(null)}>
          <DialogContent className="max-w-2xl p-0 overflow-hidden">
            <div className="bg-cc-surface border-b p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <PupilAvatar pupil={onReportPupil} size="md" />
                <div>
                  <h3 className="font-bold text-lg text-foreground">
                    {onReportPupil.firstName} {onReportPupil.lastName}
                  </h3>
                  <div className="flex gap-1 mt-1">
                    <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700">On-Report</Badge>
                    <Badge variant="outline" className="text-[10px]">{onReportPupil.form}</Badge>
                  </div>
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setOnReportPupil(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="p-4 space-y-4">
              <div className="rounded border bg-card p-3 space-y-1">
                <span className="text-[10px] font-bold uppercase text-muted-foreground">Personalised Targets:</span>
                <p className="text-xs font-medium text-foreground">
                  1. Settle to starter task in silence within 2 minutes.<br />
                  2. Full equipment out at the start of every lesson.
                </p>
              </div>

              <table className="w-full text-xs border rounded overflow-hidden">
                <thead className="bg-muted text-[10px] uppercase">
                  <tr>
                    <th className="p-2 text-left">Period</th>
                    <th className="p-2 text-center">Target Met?</th>
                    <th className="p-2 text-left">Teacher Feedback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[
                    { period: "AM", status: "yes", comment: "On time with planner." },
                    { period: "Period 1 (Maths)", status: "yes", comment: "Good focus." },
                    { period: "Period 2 (English)", status: "partial", comment: "Needed reminders to stay on task." },
                    { period: "Period 3 (Science)", status: "yes", comment: "Safe lab work." },
                    { period: "Period 4 (History)", status: "pending", comment: "Pending sign off..." },
                  ].map((row, i) => (
                    <tr key={i}>
                      <td className="p-2 font-bold">{row.period}</td>
                      <td className="p-2 text-center">
                        {row.status === "yes" && <span className="inline-flex rounded-full bg-cc-green text-primary-foreground px-2 py-0.5 text-[10px] font-bold">✓ Achieved</span>}
                        {row.status === "partial" && <span className="inline-flex rounded-full bg-cc-gold text-primary-foreground px-2 py-0.5 text-[10px] font-bold">~ Partial</span>}
                        {row.status === "pending" && <span className="inline-flex rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-[10px]">- Pending</span>}
                      </td>
                      <td className="p-2 text-muted-foreground">{row.comment}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-between items-center pt-2">
                <span className="text-xs text-muted-foreground">Pastoral Lead: Signed off electronically</span>
                <Button className="cc-btn-green" onClick={() => setOnReportPupil(null)}>Save On-Report Card</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </main>
  );
}
