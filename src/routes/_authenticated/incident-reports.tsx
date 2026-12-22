import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, GraduationCap, Printer, ShieldAlert, Trash2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import {
  IncidentPrintStyles,
  IncidentReportForm,
  PrintableIncidentSheet,
  loadIncidentReports,
  printIncidentSheet,
  saveIncidentReports,
  sendReportToMyConcern,
  type IncidentReport,
  type IncidentReportKind,
} from "@/components/classcharts/IncidentReportForm";

export const Route = createFileRoute("/_authenticated/incident-reports")({
  head: () => ({
    meta: [
      { title: "Incident Reports · Hargrave Secondary School" },
      { name: "description", content: "Student and staff incident report forms that can be completed on screen or printed." },
      { property: "og:title", content: "Incident Reports · Hargrave Secondary School" },
      { property: "og:description", content: "Record student and staff statements about incidents at Hargrave Secondary School." },
    ],
  }),
  component: IncidentReportsPage,
});

function IncidentReportsPage() {
  const [kind, setKind] = useState<IncidentReportKind | null>(null);
  const [reports, setReports] = useState<IncidentReport[]>(() => loadIncidentReports());
  const [filter, setFilter] = useState<"all" | IncidentReportKind>("all");
  const [printTarget, setPrintTarget] = useState<{ kind: IncidentReportKind; report: IncidentReport | null }>({
    kind: "student",
    report: null,
  });

  const print = (k: IncidentReportKind, report: IncidentReport | null) =>
    printIncidentSheet(() => setPrintTarget({ kind: k, report }));

  const visible = reports.filter((r) => filter === "all" || r.kind === filter);

  const remove = (id: string) => {
    const next = reports.filter((r) => r.id !== id);
    setReports(next);
    saveIncidentReports(next);
    toast.success("Report deleted.");
  };

  const sendLater = (report: IncidentReport) => {
    const caseId = sendReportToMyConcern(report);
    if (!caseId) return;
    const next = reports.map((r) => (r.id === report.id ? { ...r, isSafeguarding: true, linkedCaseId: caseId } : r));
    setReports(next);
    saveIncidentReports(next);
    toast.success(`Sent to MyConcern as case ${caseId}.`);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <IncidentPrintStyles />
      <PrintableIncidentSheet kind={printTarget.kind} report={printTarget.report} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="cc-heading text-3xl">Incident Reports</h1>
          <p className="text-sm text-slate-500">Fill in a statement on screen, or print a paper sheet to complete by hand.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => print("student", null)}
            className="flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" /> Blank student sheet
          </button>
          <button
            type="button"
            onClick={() => print("staff", null)}
            className="flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" /> Blank staff sheet
          </button>
        </div>
      </div>

      {!kind ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setKind("student")}
            className="rounded-lg border border-slate-200 bg-white p-5 text-left shadow-sm hover:border-[#1e88e5]"
          >
            <GraduationCap className="mb-2 h-7 w-7 text-[#1e88e5]" />
            <div className="text-base font-bold text-slate-800">Student statement</div>
            <p className="text-xs text-slate-500">A pupil describes what happened in their own words.</p>
          </button>
          <button
            type="button"
            onClick={() => setKind("staff")}
            className="rounded-lg border border-slate-200 bg-white p-5 text-left shadow-sm hover:border-[#1e88e5]"
          >
            <UserCheck className="mb-2 h-7 w-7 text-[#1e88e5]" />
            <div className="text-base font-bold text-slate-800">Staff statement</div>
            <p className="text-xs text-slate-500">For staff who dealt with the situation or saw it happen.</p>
          </button>
        </div>
      ) : (
        <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between rounded-t-lg bg-[#1e88e5] px-4 py-2.5 text-white">
            <span className="font-bold">{kind === "student" ? "Student statement" : "Staff statement (dealt with / witnessed)"}</span>
            <button type="button" onClick={() => setKind(null)} className="text-xs font-semibold hover:underline">
              Cancel
            </button>
          </div>
          <div className="p-4">
            <IncidentReportForm
              key={kind}
              kind={kind}
              onPrint={() => print(kind, null)}
              onSaved={(r) => {
                setReports((prev) => [r, ...prev]);
                setKind(null);
              }}
            />
          </div>
        </section>
      )}

      <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5">
          <span className="flex items-center gap-2 font-bold text-slate-800">
            <FileText className="h-4 w-4" /> Saved reports ({visible.length})
          </span>
          <div className="flex gap-1 text-xs">
            {(["all", "student", "staff"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded px-2.5 py-1 font-semibold ${filter === f ? "bg-[#1e88e5] text-white" : "bg-slate-100 text-slate-700"}`}
              >
                {f === "all" ? "All" : f === "student" ? "Student" : "Staff"}
              </button>
            ))}
          </div>
        </div>
        {visible.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">No incident reports yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-800">{r.pupilName}</span>
                    <span className="text-slate-500">
                      Year {r.year} · {r.form}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600">
                      {r.kind === "student" ? "Student statement" : `Staff · ${r.staffInvolvement}`}
                    </span>
                    {r.linkedCaseId && (
                      <Link
                        to="/myconcern/dashboard"
                        className="flex items-center gap-1 rounded bg-[#e6f6f7] px-1.5 py-0.5 font-semibold text-[#00646e] hover:underline"
                      >
                        <ShieldAlert className="h-3 w-3" /> MyConcern {r.linkedCaseId}
                      </Link>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-slate-600">{r.whatHappened}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {r.incidentDate} {r.incidentTime} · {r.location} · by {r.authorName}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {!r.linkedCaseId && (
                    <button
                      type="button"
                      onClick={() => sendLater(r)}
                      className="flex items-center gap-1 rounded border border-[#008b99] px-2 py-1 font-semibold text-[#008b99] hover:bg-[#e6f6f7]"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" /> Send to MyConcern
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => print(r.kind, r)}
                    className="flex items-center gap-1 rounded border border-slate-300 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(r.id)}
                    aria-label="Delete report"
                    className="rounded border border-slate-300 px-2 py-1 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
