import { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { Printer, Save, Search, ShieldAlert, X } from "lucide-react";
import { toast } from "sonner";
import { useClassCharts } from "@/context/ClassChartsContext";
import { useAuth } from "@/context/AuthContext";

export type IncidentReportKind = "student" | "staff";

export interface IncidentReport {
  id: string;
  kind: IncidentReportKind;
  pupilId: string;
  pupilName: string;
  form: string;
  year: number;
  incidentDate: string;
  incidentTime: string;
  location: string;
  whatHappened: string;
  peopleInvolved: string;
  witnesses: string;
  injuries: string;
  feelings: string;
  trustedAdult: string;
  staffInvolvement: "Dealt with it" | "Witnessed it" | "Dealt with and witnessed it" | "";
  actionsTaken: string;
  peopleInformed: string;
  isSafeguarding: boolean;
  linkedCaseId: string;
  authorName: string;
  signature: string;
  createdAt: string;
}

const REPORTS_KEY = "hargrave_incident_reports";
const CONCERNS_KEY = "hargrave_myconcern_entries";

export const INCIDENT_LOCATIONS = [
  "Classroom",
  "Corridor",
  "Canteen / Dining Hall",
  "Playground / Yard",
  "Sports Hall / Changing Rooms",
  "Toilets",
  "Library",
  "School Gate / Car Park",
  "School Bus / Journey",
  "Online / Social Media",
  "Off-site Trip",
  "Outside School",
  "Other",
];

export function loadIncidentReports(): IncidentReport[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(REPORTS_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveIncidentReports(reports: IncidentReport[]) {
  try {
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
  } catch (e) {
    console.error(e);
  }
}

export interface StoredConcernSummary {
  id: string;
  pupilName: string;
  pupilId: string;
  tutorGroup: string;
  status: string;
  summary: string;
}

export function loadMyConcernCases(): StoredConcernSummary[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(CONCERNS_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function reportToText(r: IncidentReport) {
  const lines = [
    `INCIDENT REPORT — ${r.kind === "student" ? "STUDENT STATEMENT" : "STAFF STATEMENT"}`,
    `Pupil: ${r.pupilName} (Year ${r.year}, ${r.form})`,
    `When: ${r.incidentDate} ${r.incidentTime}  ·  Where: ${r.location}`,
    `What happened: ${r.whatHappened}`,
    r.peopleInvolved && `People involved: ${r.peopleInvolved}`,
    r.witnesses && `Witnesses: ${r.witnesses}`,
    r.injuries && `Injuries / marks: ${r.injuries}`,
    r.kind === "student" && r.feelings && `How the pupil feels: ${r.feelings}`,
    r.kind === "student" && r.trustedAdult && `Trusted adult: ${r.trustedAdult}`,
    r.kind === "staff" && r.staffInvolvement && `Staff involvement: ${r.staffInvolvement}`,
    r.kind === "staff" && r.actionsTaken && `Actions taken: ${r.actionsTaken}`,
    r.kind === "staff" && r.peopleInformed && `People informed: ${r.peopleInformed}`,
    `Completed by: ${r.authorName}${r.signature ? ` (signed: ${r.signature})` : ""}`,
  ];
  return lines.filter(Boolean).join("\n");
}

/** Adds the report to an existing MyConcern case, or opens a new case when no case id is given. Returns the case id. */
export function sendReportToMyConcern(report: IncidentReport, caseId?: string): string | null {
  const cases = loadMyConcernCases() as unknown as Array<Record<string, unknown>>;
  const now = new Date().toISOString();
  const update = {
    id: `upd-${Date.now()}`,
    type: "Note",
    author: report.authorName,
    date: now,
    content: reportToText(report),
  };

  if (caseId) {
    const index = cases.findIndex((c) => c["id"] === caseId);
    const existing = cases[index];
    if (index === -1 || !existing) return null;
    const updates = Array.isArray(existing["updates"]) ? (existing["updates"] as unknown[]) : [];
    cases[index] = { ...existing, updates: [update, ...updates], lastUpdated: now };
    localStorage.setItem(CONCERNS_KEY, JSON.stringify(cases));
    return caseId;
  }

  const newId = `2026:${Math.floor(200 + Math.random() * 800)}`;
  const newCase = {
    id: newId,
    summary: report.whatHappened.slice(0, 300),
    exactWording: report.kind === "student" ? report.whatHappened : "",
    caseOwner: "Unassigned (DSL triage)",
    pupilName: report.pupilName,
    pupilId: report.pupilId,
    tutorGroup: report.form,
    categories: ["Incident Report"],
    location: report.location,
    reportedBy: report.authorName,
    reportedAt: now,
    occurredAt: `${report.incidentDate}T${report.incidentTime || "00:00"}`,
    associatedPeople: report.peopleInvolved,
    lastUpdated: now,
    status: "Open",
    riskLevel: "Medium",
    updates: [update],
  };
  localStorage.setItem(CONCERNS_KEY, JSON.stringify([newCase, ...cases]));
  return newId;
}

/* ------------------------------------------------------------------ */
/* Pupil picker: every pupil, every year, every form                   */
/* ------------------------------------------------------------------ */

export function PupilPicker({
  value,
  onChange,
  accent = "#1e88e5",
}: {
  value: string;
  onChange: (pupilId: string) => void;
  accent?: string;
}) {
  const { pupils } = useClassCharts();
  const [query, setQuery] = useState("");
  const [year, setYear] = useState<string>("all");
  const [form, setForm] = useState<string>("all");

  const forms = useMemo(() => {
    const set = new Set<string>();
    pupils.forEach((p) => {
      if (year === "all" || String(p.year) === year) set.add(p.form);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [pupils, year]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pupils
      .filter((p) => (year === "all" ? true : String(p.year) === year))
      .filter((p) => (form === "all" ? true : p.form === form))
      .filter((p) => (q ? `${p.firstName} ${p.lastName} ${p.form}`.toLowerCase().includes(q) : true))
      .sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName));
  }, [pupils, query, year, form]);

  const selected = pupils.find((p) => p.id === value);
  const shown = matches.slice(0, 60);

  if (selected) {
    return (
      <div className="flex items-center justify-between rounded border border-slate-300 bg-slate-50 px-3 py-2 text-xs">
        <span>
          <span className="font-bold text-slate-800">
            {selected.firstName} {selected.lastName}
          </span>{" "}
          <span className="text-slate-500">
            · Year {selected.year} · {selected.form}
          </span>
        </span>
        <button
          type="button"
          onClick={() => onChange("")}
          className="flex items-center gap-1 font-semibold hover:underline"
          style={{ color: accent }}
        >
          <X className="h-3.5 w-3.5" /> Change pupil
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded border border-slate-300 p-2 text-xs">
      <div className="relative">
        <Search className="absolute left-2 top-2 h-3.5 w-3.5 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search all ${pupils.length} pupils by name or form...`}
          className="w-full rounded border border-slate-300 py-1.5 pl-7 pr-2 focus:outline-hidden"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select
          value={year}
          onChange={(e) => {
            setYear(e.target.value);
            setForm("all");
          }}
          className="rounded border border-slate-300 p-1.5"
          aria-label="Year group"
        >
          <option value="all">All years</option>
          {[7, 8, 9, 10, 11].map((y) => (
            <option key={y} value={String(y)}>
              Year {y}
            </option>
          ))}
        </select>
        <select value={form} onChange={(e) => setForm(e.target.value)} className="rounded border border-slate-300 p-1.5" aria-label="Form group">
          <option value="all">All forms</option>
          {forms.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>
      <div className="max-h-48 overflow-y-auto rounded border border-slate-200">
        {shown.length === 0 ? (
          <p className="p-3 text-center text-slate-500">No pupils match.</p>
        ) : (
          shown.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange(p.id)}
              className="flex w-full items-center justify-between border-b border-slate-100 px-3 py-1.5 text-left last:border-0 hover:bg-slate-50"
            >
              <span className="font-semibold text-slate-800">
                {p.lastName}, {p.firstName}
              </span>
              <span className="text-slate-500">
                Year {p.year} · {p.form}
              </span>
            </button>
          ))
        )}
      </div>
      <p className="text-[10px] text-slate-500">
        {matches.length > shown.length
          ? `Showing ${shown.length} of ${matches.length} pupils — type a name or choose a year/form to narrow down.`
          : `${matches.length} pupil${matches.length === 1 ? "" : "s"}`}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Printable sheet (blank or completed)                                */
/* ------------------------------------------------------------------ */

const PRINT_STYLE = `
@media print {
  body * { visibility: hidden !important; }
  .incident-print-area, .incident-print-area * { visibility: visible !important; }
  .incident-print-area { position: absolute; left: 0; top: 0; width: 100%; display: block !important; }
  @page { size: A4; margin: 14mm; }
}`;

function SheetField({ label, value, lines = 1 }: { label: string; value?: string | undefined; lines?: number }) {
  return (
    <div style={{ marginBottom: 10, breakInside: "avoid" }}>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, color: "#334155" }}>{label}</div>
      {value ? (
        <div style={{ fontSize: 12, whiteSpace: "pre-wrap", borderBottom: "1px solid #94a3b8", padding: "4px 0", minHeight: 18 }}>{value}</div>
      ) : (
        Array.from({ length: lines }).map((_, i) => <div key={i} style={{ borderBottom: "1px solid #94a3b8", height: 22 }} />)
      )}
    </div>
  );
}

export function PrintableIncidentSheet({ kind, report }: { kind: IncidentReportKind; report?: IncidentReport | null }) {
  const r = report ?? null;
  return (
    <div className="incident-print-area hidden" style={{ fontFamily: "Arial, sans-serif", color: "#0f172a", background: "white" }}>
      <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "3px solid #1e88e5", paddingBottom: 8, marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Hargrave Secondary School</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#1e88e5" }}>
            Incident Report Form — {kind === "student" ? "Student Statement" : "Staff Statement (dealt with / witnessed)"}
          </div>
        </div>
        <div style={{ fontSize: 10, textAlign: "right", color: "#475569" }}>
          Reference: {r?.id ?? "________"}
          <br />
          {r?.linkedCaseId ? `MyConcern case: ${r.linkedCaseId}` : "MyConcern case: ________"}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 16 }}>
        <SheetField label="Pupil name" value={r?.pupilName} />
        <SheetField label="Year / Form" value={r ? `Year ${r.year} · ${r.form}` : undefined} />
        <SheetField label="Date of incident" value={r?.incidentDate} />
        <SheetField label="Time of incident" value={r?.incidentTime} />
      </div>
      <SheetField label="Where did it happen?" value={r?.location} />
      <SheetField
        label={kind === "student" ? "What happened? (in your own words)" : "Factual account of what happened (what you saw / heard)"}
        value={r?.whatHappened}
        lines={7}
      />
      <SheetField label="Who was involved?" value={r?.peopleInvolved} lines={2} />
      <SheetField label="Did anyone else see it?" value={r?.witnesses} lines={2} />
      <SheetField label="Any injuries or marks?" value={r?.injuries} lines={2} />

      {kind === "student" ? (
        <>
          <SheetField label="How do you feel about it now?" value={r?.feelings} lines={2} />
          <SheetField label="Which adult in school would you like to talk to?" value={r?.trustedAdult} />
        </>
      ) : (
        <>
          <SheetField label="Your involvement (dealt with it / witnessed it)" value={r?.staffInvolvement || undefined} />
          <SheetField label="Actions taken" value={r?.actionsTaken} lines={3} />
          <SheetField label="Who has been informed? (HOY, DSL, parent/carer, SLT...)" value={r?.peopleInformed} lines={2} />
        </>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "2fr 2fr 1fr", columnGap: 16, marginTop: 8 }}>
        <SheetField label={kind === "student" ? "Pupil name (print)" : "Staff name (print)"} value={r?.authorName} />
        <SheetField label="Signature" value={r?.signature} />
        <SheetField label="Date" value={r ? new Date(r.createdAt).toLocaleDateString("en-GB") : undefined} />
      </div>
      <div style={{ marginTop: 12, border: "1px solid #94a3b8", padding: 8, fontSize: 10 }}>
        <b>For office use:</b> Received by ____________________ &nbsp; Date ________ &nbsp; Safeguarding concern? Yes / No &nbsp; Passed to DSL? Yes / No
      </div>
    </div>
  );
}

export function printIncidentSheet(setTarget: () => void) {
  flushSync(setTarget);
  window.print();
}

export function IncidentPrintStyles() {
  return <style>{PRINT_STYLE}</style>;
}

/* ------------------------------------------------------------------ */
/* Fill-in form                                                        */
/* ------------------------------------------------------------------ */

const today = () => new Date().toISOString().slice(0, 10);

export function IncidentReportForm({
  kind,
  linkedCaseId = "",
  accent = "#1e88e5",
  alwaysSendToMyConcern = false,
  onSaved,
  onPrint,
}: {
  kind: IncidentReportKind;
  linkedCaseId?: string;
  alwaysSendToMyConcern?: boolean;
  accent?: string;
  onSaved?: (report: IncidentReport) => void;
  onPrint?: (report: IncidentReport | null) => void;
}) {
  const { pupils } = useClassCharts();
  const { currentStaff } = useAuth();
  const [pupilId, setPupilId] = useState("");
  const [incidentDate, setIncidentDate] = useState(today());
  const [incidentTime, setIncidentTime] = useState("");
  const [location, setLocation] = useState<string>("Classroom");
  const [whatHappened, setWhatHappened] = useState("");
  const [peopleInvolved, setPeopleInvolved] = useState("");
  const [witnesses, setWitnesses] = useState("");
  const [injuries, setInjuries] = useState("");
  const [feelings, setFeelings] = useState("");
  const [trustedAdult, setTrustedAdult] = useState("");
  const [staffInvolvement, setStaffInvolvement] = useState<IncidentReport["staffInvolvement"]>("Dealt with it");
  const [actionsTaken, setActionsTaken] = useState("");
  const [peopleInformed, setPeopleInformed] = useState("");
  const [isSafeguarding, setIsSafeguarding] = useState(Boolean(linkedCaseId) || alwaysSendToMyConcern);
  const [authorName, setAuthorName] = useState(kind === "staff" ? currentStaff?.displayName ?? "" : "");
  const [signature, setSignature] = useState("");

  const inputCls = "w-full rounded border border-slate-300 p-2 text-xs focus:outline-hidden";
  const labelCls = "mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-600";

  const build = (): IncidentReport | null => {
    const pupil = pupils.find((p) => p.id === pupilId);
    if (!pupil) {
      toast.error("Choose the pupil this report is about.");
      return null;
    }
    if (!whatHappened.trim()) {
      toast.error("Describe what happened.");
      return null;
    }
    if (!authorName.trim()) {
      toast.error(kind === "student" ? "Enter the pupil's name who is writing this statement." : "Enter the staff member's name.");
      return null;
    }
    return {
      id: `IR-${Date.now().toString().slice(-6)}`,
      kind,
      pupilId: pupil.id,
      pupilName: `${pupil.firstName} ${pupil.lastName}`,
      form: pupil.form,
      year: pupil.year,
      incidentDate,
      incidentTime,
      location,
      whatHappened: whatHappened.trim(),
      peopleInvolved: peopleInvolved.trim(),
      witnesses: witnesses.trim(),
      injuries: injuries.trim(),
      feelings: kind === "student" ? feelings.trim() : "",
      trustedAdult: kind === "student" ? trustedAdult.trim() : "",
      staffInvolvement: kind === "staff" ? staffInvolvement : "",
      actionsTaken: kind === "staff" ? actionsTaken.trim() : "",
      peopleInformed: kind === "staff" ? peopleInformed.trim() : "",
      isSafeguarding,
      linkedCaseId,
      authorName: authorName.trim(),
      signature: signature.trim(),
      createdAt: new Date().toISOString(),
    };
  };

  const handleSave = () => {
    const report = build();
    if (!report) return;
    if (linkedCaseId || isSafeguarding) {
      const caseId = sendReportToMyConcern(report, linkedCaseId || undefined);
      if (!caseId) {
        toast.error("That MyConcern case could not be found.");
        return;
      }
      report.linkedCaseId = caseId;
      toast.success(linkedCaseId ? `Report added to MyConcern case ${caseId}.` : `Sent to MyConcern as new case ${caseId}.`);
    } else {
      toast.success("Incident report saved.");
    }
    saveIncidentReports([report, ...loadIncidentReports()]);
    onSaved?.(report);
  };

  return (
    <div className="space-y-4 text-xs">
      <div>
        <label className={labelCls}>Pupil the incident is about</label>
        <PupilPicker value={pupilId} onChange={setPupilId} accent={accent} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className={labelCls}>Date</label>
          <input type="date" value={incidentDate} onChange={(e) => setIncidentDate(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Time</label>
          <input type="time" value={incidentTime} onChange={(e) => setIncidentTime(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Location</label>
          <select value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls}>
            {INCIDENT_LOCATIONS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className={labelCls}>
          {kind === "student" ? "What happened? (in your own words)" : "Factual account — what you saw or heard"}
        </label>
        <textarea rows={6} value={whatHappened} onChange={(e) => setWhatHappened(e.target.value)} className={inputCls} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Who was involved?</label>
          <textarea rows={2} value={peopleInvolved} onChange={(e) => setPeopleInvolved(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Did anyone else see it?</label>
          <textarea rows={2} value={witnesses} onChange={(e) => setWitnesses(e.target.value)} className={inputCls} />
        </div>
      </div>

      <div>
        <label className={labelCls}>Any injuries or marks?</label>
        <input value={injuries} onChange={(e) => setInjuries(e.target.value)} className={inputCls} placeholder="Leave blank if none" />
      </div>

      {kind === "student" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>How do you feel about it now?</label>
            <select value={feelings} onChange={(e) => setFeelings(e.target.value)} className={inputCls}>
              <option value="">Choose...</option>
              <option>OK now</option>
              <option>Worried</option>
              <option>Scared</option>
              <option>Upset / Sad</option>
              <option>Angry</option>
              <option>I need to speak to someone right away</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Adult you would like to talk to</label>
            <input value={trustedAdult} onChange={(e) => setTrustedAdult(e.target.value)} className={inputCls} />
          </div>
        </div>
      ) : (
        <>
          <div>
            <label className={labelCls}>Your involvement</label>
            <div className="flex flex-wrap gap-2">
              {(["Dealt with it", "Witnessed it", "Dealt with and witnessed it"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStaffInvolvement(opt)}
                  className="rounded border px-3 py-1.5 font-semibold"
                  style={
                    staffInvolvement === opt
                      ? { background: accent, borderColor: accent, color: "white" }
                      : { borderColor: "#cbd5e1", color: "#334155" }
                  }
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Actions taken</label>
              <textarea rows={3} value={actionsTaken} onChange={(e) => setActionsTaken(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Who has been informed?</label>
              <textarea
                rows={3}
                value={peopleInformed}
                onChange={(e) => setPeopleInformed(e.target.value)}
                className={inputCls}
                placeholder="HOY, DSL, parent/carer, SLT..."
              />
            </div>
          </div>
        </>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls}>{kind === "student" ? "Pupil writing this statement" : "Staff name"}</label>
          <input value={authorName} onChange={(e) => setAuthorName(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Signature (type full name)</label>
          <input value={signature} onChange={(e) => setSignature(e.target.value)} className={inputCls} />
        </div>
      </div>

      {linkedCaseId || alwaysSendToMyConcern ? (
        <p className="flex items-center gap-2 rounded border border-[#008b99] bg-[#e6f6f7] p-2 font-semibold text-[#00646e]">
          <ShieldAlert className="h-4 w-4" />{" "}
          {linkedCaseId ? `This report will be added to MyConcern case ${linkedCaseId}.` : "This report will open a new MyConcern case."}
        </p>
      ) : (
        <label className="flex items-center gap-2 rounded border border-slate-200 bg-slate-50 p-2 font-semibold text-slate-700">
          <input type="checkbox" checked={isSafeguarding} onChange={(e) => setIsSafeguarding(e.target.checked)} />
          <ShieldAlert className="h-4 w-4 text-[#008b99]" /> This is a safeguarding concern — send it to MyConcern
        </label>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => onPrint?.(null)}
          className="flex items-center gap-1.5 rounded border border-slate-300 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Printer className="h-4 w-4" /> Print blank sheet
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="flex items-center gap-1.5 rounded px-4 py-2 font-bold text-white"
          style={{ background: accent }}
        >
          <Save className="h-4 w-4" /> {linkedCaseId ? "Add to case" : isSafeguarding ? "Save & send to MyConcern" : "Save report"}
        </button>
      </div>
    </div>
  );
}
