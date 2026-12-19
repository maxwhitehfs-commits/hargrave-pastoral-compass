import { useState, useMemo } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ShieldAlert,
  Plus,
  Search,
  Clock,
  LogOut,
  ExternalLink,
  AlertOctagon,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useClassCharts } from "@/context/ClassChartsContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export const Route = createFileRoute("/myconcern/dashboard")({
  head: () => ({
    meta: [
      { title: "Concerns Dashboard · Hargrave MyConcern" },
      {
        name: "description",
        content: "Designated Safeguarding Lead chronology and confidential child protection case management portal.",
      },
    ],
  }),
  component: MyConcernDashboardPage,
});

interface SafeguardingConcern {
  id: string;
  summary: string;
  caseOwner: string;
  pupilName: string;
  pupilId: string;
  tutorGroup: string;
  categories: string[];
  location: string;
  reportedBy: string;
  reportedAt: string;
  occurredAt: string;
  associatedPeople: string;
  lastUpdated: string;
  status: "Open" | "Under Review" | "Referred to MASH" | "Monitored" | "Closed";
  riskLevel: "Low" | "Medium" | "High" | "Critical";
  bodyMap?: boolean;
}

const INITIAL_CONCERNS: SafeguardingConcern[] = [
  {
    id: "2026:104",
    summary: "Pupil disclosed significant domestic conflict over the weekend. Visible fatigue and distress during registration.",
    caseOwner: "Patrick Stewart (DSL)",
    pupilName: "Bradley Adams",
    pupilId: "p-1",
    tutorGroup: "7A",
    categories: ["Domestic Abuse Witness", "Emotional Well-being"],
    location: "Form Room 102",
    reportedBy: "Sarah Jenkins",
    reportedAt: "18/12/2026 08:45",
    occurredAt: "17/12/2026 21:00",
    associatedPeople: "Mother, Stepfather",
    lastUpdated: "18/12/2026 11:20",
    status: "Referred to MASH",
    riskLevel: "High",
  },
  {
    id: "2026:103",
    summary: "Unexplained bruising observed on upper forearm. Pupil stated they 'fell off bicycle' but became evasive when asked.",
    caseOwner: "Tom Cruise (Lead DSL)",
    pupilName: "Chloe Bennett",
    pupilId: "p-2",
    tutorGroup: "8B",
    categories: ["Physical Injury", "Neglect / Fabricated"],
    location: "PE Changing Rooms",
    reportedBy: "David Cummings",
    reportedAt: "17/12/2026 14:10",
    occurredAt: "17/12/2026 13:30",
    associatedPeople: "Older sibling",
    lastUpdated: "18/12/2026 09:15",
    status: "Under Review",
    riskLevel: "Medium",
    bodyMap: true,
  },
  {
    id: "2026:102",
    summary: "Repeated online bullying reports via anonymous Instagram group targeting pupil with threatening language.",
    caseOwner: "Patrick Stewart (DSL)",
    pupilName: "Ethan Davis",
    pupilId: "p-3",
    tutorGroup: "9C",
    categories: ["Online Safety / Cyberbullying", "Peer-on-Peer Abuse"],
    location: "Off-site / Social Media",
    reportedBy: "Jane Eyre",
    reportedAt: "16/12/2026 16:30",
    occurredAt: "16/12/2026 20:00",
    associatedPeople: "Multiple Year 9 pupils",
    lastUpdated: "17/12/2026 10:00",
    status: "Monitored",
    riskLevel: "Medium",
  },
  {
    id: "2026:101",
    summary: "Pupil arrived with inadequate winter clothing, untreated dental pain, and reported no food available at home.",
    caseOwner: "Ian McKellen (DSL)",
    pupilName: "Grace Evans",
    pupilId: "p-4",
    tutorGroup: "7B",
    categories: ["Neglect", "Physical Care / Hygiene"],
    location: "Dining Hall",
    reportedBy: "Mark Rylance",
    reportedAt: "15/12/2026 08:30",
    occurredAt: "15/12/2026 08:15",
    associatedPeople: "Mother",
    lastUpdated: "16/12/2026 14:00",
    status: "Referred to MASH",
    riskLevel: "Critical",
  },
];

function MyConcernDashboardPage() {
  const { currentStaff, signOut } = useAuth();
  const { pupils } = useClassCharts();
  const navigate = useNavigate();

  const [concerns, setConcerns] = useState<SafeguardingConcern[]>(INITIAL_CONCERNS);
  const [activeTab, setActiveTab] = useState<"overview" | "dashboard">("dashboard");
  const [dashboardFilter, setDashboardFilter] = useState<"Mine" | "Team" | "Total">("Total");
  const [searchQuery, setSearchQuery] = useState("");
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [selectedConcern, setSelectedConcern] = useState<SafeguardingConcern | null>(null);

  // Form State
  const [selectedPupilId, setSelectedPupilId] = useState("");
  const [category, setCategory] = useState("Neglect");
  const [riskLevel, setRiskLevel] = useState<"Low" | "Medium" | "High" | "Critical">("Medium");
  const [location, setLocation] = useState("Main School Building");
  const [summary, setSummary] = useState("");
  const [actionsTaken, setActionsTaken] = useState("");
  const [bodyMap, setBodyMap] = useState(false);

  const filteredConcerns = useMemo(() => {
    return concerns.filter((c) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const match =
          c.id.toLowerCase().includes(q) ||
          c.summary.toLowerCase().includes(q) ||
          c.pupilName.toLowerCase().includes(q) ||
          c.categories.some((cat) => cat.toLowerCase().includes(q)) ||
          c.location.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (dashboardFilter === "Mine") {
        return c.caseOwner.toLowerCase().includes("patrick") || c.reportedBy.toLowerCase().includes("patrick");
      }
      return true;
    });
  }, [concerns, searchQuery, dashboardFilter]);

  const handleCreateConcern = (e: React.FormEvent) => {
    e.preventDefault();
    const pupil = pupils.find((p) => p.id === selectedPupilId);
    if (!pupil && !selectedPupilId) {
      toast.error("Please select a pupil");
      return;
    }

    const newId = `2026:${105 + concerns.length}`;
    const now = new Date();
    const formattedDate = `${now.getDate().toString().padStart(2, "0")}/${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    const newEntry: SafeguardingConcern = {
      id: newId,
      summary,
      caseOwner: currentStaff?.displayName || "Patrick Stewart (DSL)",
      pupilName: pupil ? `${pupil.firstName} ${pupil.lastName}` : "Bradley Adams",
      pupilId: selectedPupilId || "p-1",
      tutorGroup: pupil ? pupil.formGroup : "7A",
      categories: [category],
      location,
      reportedBy: currentStaff?.displayName || "Patrick Stewart (DSL)",
      reportedAt: formattedDate,
      occurredAt: formattedDate,
      associatedPeople: "Family / Guardians",
      lastUpdated: formattedDate,
      status: "Open",
      riskLevel,
      bodyMap,
    };

    setConcerns([newEntry, ...concerns]);
    setReportModalOpen(false);
    setSummary("");
    setActionsTaken("");
    toast.success(`Safeguarding Concern ${newId} logged and notified to DSL team`);
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out of MyConcern");
    navigate({ to: "/myconcern/login" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f0f4f7] font-sans text-slate-800">
      {/* Top Teal Header */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between bg-[#008b99] px-4 sm:px-6 text-white shadow-md">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 rounded bg-white px-2.5 py-1 text-[#008b99] font-black text-lg tracking-tight shadow-sm">
            <span>myconcern</span>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#008b99] text-xs font-black text-white">!</span>
          </div>
          <span className="hidden sm:inline text-xs tracking-wide text-teal-100 font-medium">
            Hargrave Secondary School (000001)
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded bg-teal-800/30 px-2.5 py-1 text-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
            <span className="font-semibold">{currentStaff?.displayName || "Patrick Stewart (DSL)"}</span>
            <span className="rounded bg-[#007a87] px-1.5 py-0.5 text-[10px] uppercase font-bold tracking-wider">
              {currentStaff?.roleSlug === "admin" ? "ADMIN" : "LEAD DSL"}
            </span>
          </div>

          <Link
            to="/classes"
            className="hidden sm:flex items-center gap-1 rounded border border-teal-400/40 bg-teal-900/30 px-2.5 py-1 text-xs font-medium text-teal-100 hover:bg-teal-900/50"
            title="Return to ClassCharts"
          >
            <span>ClassCharts</span>
            <ExternalLink className="h-3 w-3" />
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1 rounded bg-teal-900/50 p-1.5 text-teal-200 hover:bg-teal-900 hover:text-white"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Sub-navigation Bar */}
      <nav className="flex flex-wrap items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 py-2 shadow-xs">
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("dashboard")}
            className={`rounded px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "dashboard" ? "bg-[#008b99] text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Dashboards
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`rounded px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "overview" ? "bg-[#008b99] text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Welcome & Leads
          </button>
          <span className="text-xs text-slate-400 px-1 hidden md:inline">|</span>
          <span className="text-xs text-slate-500 font-medium px-2 hidden md:inline">Profiles</span>
          <span className="text-xs text-slate-500 font-medium px-2 hidden md:inline">Audit Trail</span>
          <span className="text-xs text-slate-500 font-medium px-2 hidden md:inline">Resources</span>
          <span className="text-xs text-slate-500 font-medium px-2 hidden md:inline">Help</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (concerns.length > 0) setSelectedConcern(concerns[0]);
            }}
            className="rounded border border-emerald-600 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            Update a Concern
          </button>
          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="flex items-center gap-1.5 rounded bg-[#e53935] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#d32f2f]"
          >
            <Plus className="h-4 w-4" />
            <span>Report a Concern</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 max-w-7xl mx-auto w-full">
        {activeTab === "overview" ? (
          /* Welcome & Safeguarding Leads Layout */
          <div className="space-y-6">
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
              <h1 className="text-2xl font-bold text-slate-900">Welcome to MyConcern</h1>
              <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5" />
                <span>Your last login was on 19 December 2026 at 09:14</span>
              </div>
              <p className="mt-3 text-sm text-slate-600 max-w-3xl leading-relaxed">
                MyConcern enables you to report any safeguarding concern and provides access to relevant guidance and local
                statutory child protection policies. All entries form an immutable Section 175 audit trail.
              </p>
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  className="rounded bg-[#e53935] px-4 py-2 text-xs font-bold text-white hover:bg-[#d32f2f]"
                >
                  Report a Concern
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("dashboard")}
                  className="rounded border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  View Active Concerns ({concerns.length})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Safeguarding Leads */}
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Safeguarding Leads</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    The Designated Safeguarding Leads for Hargrave Secondary School are:
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-700">
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#008b99]" />
                      <strong>Patrick Stewart</strong> — Pastoral Lead & Lead DSL
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#008b99]" />
                      <strong>Tom Cruise</strong> — Assistant Headteacher & Deputy DSL
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#008b99]" />
                      <strong>Troy McClure</strong> — Head of Mathematics & DDSL
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#008b99]" />
                      <strong>Ian McKellen</strong> — SENCO & Child Protection Officer
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#008b99]" />
                      <strong>Dave Batista</strong> — Head of Year 11 & Safe Schools Coordinator
                    </li>
                  </ul>
                </div>

                <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2">
                  <AlertOctagon className="h-4 w-4 flex-shrink-0 text-red-600 mt-0.5" />
                  <span>
                    <strong>Emergency Warning:</strong> If, at any point, there is a risk of immediate serious harm to a Pupil,
                    you must inform your Safeguarding Lead(s) IMMEDIATELY and contact MASH / Emergency Services on 999.
                  </span>
                </div>
              </div>

              {/* Recent Concerns */}
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">Recent Chronology Entries</h2>
                <div className="mt-4 space-y-3">
                  {concerns.slice(0, 4).map((c) => (
                    <div
                      key={c.id}
                      onClick={() => setSelectedConcern(c)}
                      className="cursor-pointer rounded border border-slate-100 bg-slate-50/60 p-3 text-xs hover:border-teal-200 hover:bg-teal-50/30 transition"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#008b99]">Concern {c.id}</span>
                        <span className="text-[10px] text-slate-400">{c.reportedAt}</span>
                      </div>
                      <p className="mt-1 line-clamp-1 font-medium text-slate-800">{c.summary}</p>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Pupil: <strong>{c.pupilName}</strong> ({c.tutorGroup})</span>
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          c.riskLevel === "Critical" ? "bg-red-100 text-red-800" :
                          c.riskLevel === "High" ? "bg-amber-100 text-amber-800" :
                          "bg-slate-200 text-slate-700"
                        }`}>{c.riskLevel}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* High-Security Chronology Concerns Dashboard */
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Concerns Dashboard</h1>
                <p className="text-xs text-slate-500">
                  Comprehensive Section 175 pupil child protection chronology & statutory case owner records
                </p>
              </div>

              <div className="flex items-center gap-1 rounded bg-slate-200 p-1 text-xs">
                {(["Mine", "Team", "Total"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setDashboardFilter(tab)}
                    className={`rounded px-3 py-1 font-bold transition ${
                      dashboardFilter === tab ? "bg-[#008b99] text-white shadow-xs" : "text-slate-700 hover:text-slate-900"
                    }`}
                  >
                    {tab} ({tab === "Mine" ? concerns.filter(c => c.caseOwner.includes("Patrick")).length : concerns.length})
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded border border-slate-200 bg-white p-3 shadow-xs">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by pupil, concern ID, category or location..."
                  className="w-full rounded border border-slate-300 pl-8 pr-3 py-1.5 text-xs focus:border-[#008b99] focus:outline-none"
                />
              </div>

              <div className="text-xs text-slate-500 font-medium">
                Showing <strong>{filteredConcerns.length}</strong> recorded concern{filteredConcerns.length === 1 ? "" : "s"}
              </div>
            </div>

            {/* Dark Navy Header Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white shadow-xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#1f2244] text-white uppercase tracking-wider text-[11px]">
                    <th className="p-3 font-semibold">Concern ID</th>
                    <th className="p-3 font-semibold">Concern Summary</th>
                    <th className="p-3 font-semibold">Case Owner</th>
                    <th className="p-3 font-semibold">Pupil</th>
                    <th className="p-3 font-semibold">Categories</th>
                    <th className="p-3 font-semibold">Location</th>
                    <th className="p-3 font-semibold">Reported By</th>
                    <th className="p-3 font-semibold">Reported At</th>
                    <th className="p-3 font-semibold">Status</th>
                    <th className="p-3 font-semibold text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {filteredConcerns.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-400">
                        No safeguarding concerns found matching your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredConcerns.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 font-bold text-[#008b99] whitespace-nowrap">{c.id}</td>
                        <td className="p-3 max-w-xs truncate" title={c.summary}>
                          <span className="font-medium text-slate-900">{c.summary}</span>
                        </td>
                        <td className="p-3 whitespace-nowrap text-slate-600">{c.caseOwner}</td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="font-bold text-slate-900">{c.pupilName}</span>
                          <span className="ml-1 text-[11px] text-slate-400">({c.tutorGroup})</span>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1">
                            {c.categories.map((cat, idx) => (
                              <span
                                key={idx}
                                className="rounded bg-teal-50 border border-teal-200 px-1.5 py-0.5 text-[10px] font-semibold text-[#007a87]"
                              >
                                {cat}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-3 text-slate-500 whitespace-nowrap">{c.location}</td>
                        <td className="p-3 text-slate-600 whitespace-nowrap">{c.reportedBy}</td>
                        <td className="p-3 text-slate-500 whitespace-nowrap">{c.reportedAt}</td>
                        <td className="p-3 whitespace-nowrap">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                              c.status === "Referred to MASH"
                                ? "bg-red-100 text-red-800 border border-red-200"
                                : c.status === "Under Review"
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : "bg-blue-50 text-blue-700 border border-blue-200"
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="p-3 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedConcern(c)}
                            className="rounded bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-[#008b99] hover:text-white transition"
                          >
                            View Case
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Report a Concern Dialog Modal */}
      <Dialog open={reportModalOpen} onOpenChange={setReportModalOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto font-sans">
          <DialogHeader className="border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-[#e53935]">
              <ShieldAlert className="h-5 w-5" />
              <DialogTitle className="text-lg font-bold text-slate-900">Record Safeguarding Concern (MyConcern)</DialogTitle>
            </div>
            <p className="text-xs text-slate-500">
              Confidential child protection record. Document facts objectively using child's verbatim words.
            </p>
          </DialogHeader>

          <form onSubmit={handleCreateConcern} className="space-y-4 py-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">Pupil</label>
                <select
                  value={selectedPupilId}
                  onChange={(e) => setSelectedPupilId(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-none"
                  required
                >
                  <option value="">Select Pupil...</option>
                  {pupils.slice(0, 30).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.firstName} {p.lastName} ({p.formGroup})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">Primary Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-none"
                >
                  <option>Physical Abuse / Injury</option>
                  <option>Emotional Abuse</option>
                  <option>Sexual Abuse / Harmful Sexual Behaviour</option>
                  <option>Neglect / Inadequate Provision</option>
                  <option>Domestic Abuse Witness</option>
                  <option>Mental Health / Self Harm</option>
                  <option>Online Safety / Cyberbullying</option>
                  <option>Peer-on-Peer Abuse</option>
                  <option>Radicalisation / Prevent</option>
                  <option>Substance Misuse</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">Risk Assessment</label>
                <select
                  value={riskLevel}
                  onChange={(e) => setRiskLevel(e.target.value as any)}
                  className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-none"
                >
                  <option value="Low">Low - Monitored internally</option>
                  <option value="Medium">Medium - Pastoral & DDSL review</option>
                  <option value="High">High - Lead DSL escalated</option>
                  <option value="Critical">Critical - Immediate MASH / Police escalation</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">Location of Incident</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Science corridor, Off-site, Online"
                  className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Factual Account of Concern (Include verbatim quotes where available)
              </label>
              <textarea
                rows={4}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="State clearly: Who, What, Where, When. Distinguish between what you observed and what was said to you."
                className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">Immediate Actions Taken</label>
              <input
                type="text"
                value={actionsTaken}
                onChange={(e) => setActionsTaken(e.target.value)}
                placeholder="e.g. Spoke with DSL Patrick Stewart; pupil offered quiet room; first aid triage."
                className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="bodymap"
                checked={bodyMap}
                onChange={(e) => setBodyMap(e.target.checked)}
                className="h-4 w-4 rounded text-[#008b99] focus:ring-[#008b99]"
              />
              <label htmlFor="bodymap" className="text-xs text-slate-700 font-medium">
                Visible mark or injury observed (Requires Physical Injury Body Map entry)
              </label>
            </div>

            <DialogFooter className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-[#e53935] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#d32f2f]"
              >
                Submit Concern to DSL Team
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Concern Details Modal */}
      {selectedConcern && (
        <Dialog open={Boolean(selectedConcern)} onOpenChange={() => setSelectedConcern(null)}>
          <DialogContent className="max-w-lg font-sans">
            <DialogHeader className="border-b border-slate-100 pb-2">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-[#008b99]">Concern ID {selectedConcern.id}</span>
                <span className="rounded bg-teal-50 px-2 py-0.5 text-xs font-bold text-[#007a87]">
                  {selectedConcern.status}
                </span>
              </div>
              <DialogTitle className="text-sm font-semibold text-slate-700">
                Pupil: {selectedConcern.pupilName} (Form {selectedConcern.tutorGroup})
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-3 py-2 text-xs text-slate-700">
              <div className="rounded bg-slate-50 p-3 border border-slate-200">
                <p className="font-semibold text-slate-900 mb-1">Incident Summary:</p>
                <p className="leading-relaxed">{selectedConcern.summary}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-400">Case Owner:</span> <br />
                  <strong>{selectedConcern.caseOwner}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Reported By:</span> <br />
                  <strong>{selectedConcern.reportedBy}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Reported Date & Time:</span> <br />
                  <span>{selectedConcern.reportedAt}</span>
                </div>
                <div>
                  <span className="text-slate-400">Location:</span> <br />
                  <span>{selectedConcern.location}</span>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-2">
                <p className="font-semibold text-slate-900 mb-1">Categories:</p>
                <div className="flex flex-wrap gap-1">
                  {selectedConcern.categories.map((c, i) => (
                    <span key={i} className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter className="border-t border-slate-100 pt-2">
              <button
                type="button"
                onClick={() => setSelectedConcern(null)}
                className="rounded bg-[#008b99] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#007a87]"
              >
                Close Case Record
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
