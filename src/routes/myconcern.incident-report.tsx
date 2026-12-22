import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, GraduationCap, Printer, UserCheck } from "lucide-react";
import {
  IncidentPrintStyles,
  IncidentReportForm,
  PrintableIncidentSheet,
  loadMyConcernCases,
  printIncidentSheet,
  type IncidentReportKind,
} from "@/components/classcharts/IncidentReportForm";

export const Route = createFileRoute("/myconcern/incident-report")({
  validateSearch: (search: Record<string, unknown>): { caseId?: string | undefined } => ({
    caseId: typeof search["caseId"] === "string" ? search["caseId"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Incident Report · Hargrave MyConcern" },
      { name: "description", content: "Add a student or staff incident report to a MyConcern safeguarding case." },
    ],
  }),
  component: MyConcernIncidentReportPage,
});

function MyConcernIncidentReportPage() {
  const { caseId: initialCaseId } = Route.useSearch();
  const navigate = useNavigate();
  const cases = useMemo(() => loadMyConcernCases(), []);
  const [caseId, setCaseId] = useState(initialCaseId ?? "");
  const [kind, setKind] = useState<IncidentReportKind>("staff");
  const [printKind, setPrintKind] = useState<IncidentReportKind>("staff");

  const selectedCase = cases.find((c) => c.id === caseId);

  return (
    <div className="min-h-screen bg-[#f0f4f7]">
      <IncidentPrintStyles />
      <PrintableIncidentSheet kind={printKind} report={null} />

      <header className="bg-[#008b99] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <span className="text-2xl font-black tracking-tight">
            myconcern <span className="text-white/80">!</span>
          </span>
          <Link to="/myconcern/dashboard" className="flex items-center gap-1 text-sm font-semibold hover:underline">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 py-6">
        <h1 className="text-xl font-bold text-[#1f2244]">Incident Report Form</h1>

        <section className="rounded border border-slate-200 bg-white p-4 text-xs shadow-sm">
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-600">Attach to case</label>
          <select
            value={caseId}
            onChange={(e) => setCaseId(e.target.value)}
            className="w-full rounded border border-slate-300 p-2 focus:outline-hidden"
          >
            <option value="">— New case (report creates a new concern) —</option>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} · {c.pupilName} ({c.tutorGroup}) · {c.status}
              </option>
            ))}
          </select>
          {selectedCase && <p className="mt-2 line-clamp-2 text-slate-600">{selectedCase.summary}</p>}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2 text-xs">
            {(
              [
                ["staff", "Staff statement (dealt with / witnessed)", UserCheck],
                ["student", "Student statement", GraduationCap],
              ] as const
            ).map(([k, label, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`flex items-center gap-1.5 rounded px-3 py-2 font-bold ${
                  kind === k ? "bg-[#1f2244] text-white" : "bg-white text-slate-700 border border-slate-300"
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => printIncidentSheet(() => setPrintKind(kind))}
            className="flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <Printer className="h-4 w-4" /> Print blank sheet
          </button>
        </div>

        <section className="rounded border border-slate-200 bg-white p-4 shadow-sm">
          <IncidentReportForm
            key={`${kind}-${caseId}`}
            kind={kind}
            linkedCaseId={caseId}
            accent="#008b99"
            alwaysSendToMyConcern
            onPrint={() => printIncidentSheet(() => setPrintKind(kind))}
            onSaved={() => navigate({ to: "/myconcern/dashboard" })}
          />
        </section>
      </main>
    </div>
  );
}
