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

  // Load initial + forwarded safeguarding concerns from ClassCharts
  const [concerns, setConcerns] = useState<SafeguardingConcern[]>(() => {
    if (typeof window === "undefined") return INITIAL_CONCERNS;
    try {
      const stored = localStorage.getItem("hargrave_myconcern_entries");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return [...parsed, ...INITIAL_CONCERNS];
        }
      }
    } catch (e) {
      console.error(e);
    }
    return INITIAL_CONCERNS;
  });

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
      tutorGroup: pupil ? pupil.form : "7A",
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
              {((currentStaff as any)?.roleSlug === "admin" || currentStaff?.role === "admin") ? "ADMIN" : "LEAD DSL"}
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
            className="flex items-center gap-1 rounded bg-teal-900/40 px-2.5 py-1 text-xs font-medium text-teal-100 hover:bg-teal-900/70"
            title="Sign out of MyConcern"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Sub-Nav White Bar */}
      <nav className="flex flex-wrap items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 py-2 shadow-xs gap-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("dashboard")}
            className={`rounded px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === "dashboard"
                ? "bg-[#008b99] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Dashboards
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`rounded px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === "overview"
                ? "bg-[#008b99] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Welcome &amp; Leads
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
              if (concerns.length > 0 && concerns[0]) setSelectedConcern(concerns[0]);
            }}
            className="rounded border border-emerald-600 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            Update a Concern
          </button>
          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="flex items-center gap-1.5 rounded bg-[#e53935] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#d32f2f]"
          >
            <Plus className="h-4 w-4" />
            <span>Report a Concern</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
        {activeTab === "overview" ? (
          <div className="space-y-6">
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-900 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertOctagon className="h-6 w-6 text-rose-600 shrink-0" />
                <div>
                  <h4 className="font-bold">IMMEDIATE RISK OF HARM PROTOCOL</h4>
                  <p className="text-[11px] text-rose-700">
                    If a pupil is in immediate danger or requires urgent medical attention, contact Emergency Services (999) and alert the Senior Leadership On-Call Lead immediately.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-3 border-b border-slate-100 pb-2">
                  Designated Safeguarding Leads (DSL)
                </h3>
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between p-2.5 rounded bg-teal-50 border border-teal-100">
                    <div>
                      <p className="font-bold text-slate-900">Tom Cruise</p>
                      <p className="text-[11px] text-slate-500">Assistant Headteacher / Lead DSL</p>
                    </div>
                    <span className="rounded bg-[#008b99] px-2 py-0.5 text-[10px] font-bold text-white">LEAD</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded bg-slate-50 border border-slate-100">
                    <div>
                      <p className="font-bold text-slate-900">Patrick Stewart</p>
                      <p className="text-[11px] text-slate-500">Deputy DSL / Pastoral Manager</p>
                    </div>
                    <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">DDSL</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded bg-slate-50 border border-slate-100">
                    <div>
                      <p className="font-bold text-slate-900">Ian McKellen</p>
                      <p className="text-[11px] text-slate-500">Head of Year 7 &amp; Safeguarding Officer</p>
                    </div>
                    <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">OFFICER</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-3 border-b border-slate-100 pb-2">
                  Recent Safeguarding Chronology
                </h3>
                <div className="space-y-2 text-xs">
                  {concerns.slice(0, 4).map((c) => (
                    <div
                      key={c.id}
                      onClick={() => setSelectedConcern(c)}
                      className="p-2.5 rounded border border-slate-100 hover:border-teal-300 hover:bg-teal-50/40 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-teal-800">{c.id} · {c.pupilName} ({c.tutorGroup})</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          c.riskLevel === "Critical" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                        }`}>
                          {c.riskLevel}
                        </span>
                      </div>
                      <p className="text-slate-600 line-clamp-1">{c.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Scope:</span>
                {(["Total", "Mine", "Team"] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setDashboardFilter(filter)}
                    className={`rounded px-3 py-1 text-xs font-bold transition-all ${
                      dashboardFilter === filter
                        ? "bg-[#008b99] text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search concern, pupil, or category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-[#008b99] focus:outline-hidden"
                />
              </div>
            </div>

            {/* Concerns Table */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#1f2244] text-white text-[11px] uppercase tracking-wider font-bold">
                    <tr>
                      <th className="py-3 px-4">Concern ID</th>
                      <th className="py-3 px-4">Summary</th>
                      <th className="py-3 px-4">Case Owner</th>
                      <th className="py-3 px-4">Pupil</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Risk</th>
                      <th className="py-3 px-4">Reported By</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredConcerns.map((concern) => (
                      <tr
                        key={concern.id}
                        onClick={() => setSelectedConcern(concern)}
                        className="hover:bg-teal-50/50 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-teal-800">
                          {concern.id}
                        </td>
                        <td className="py-3 px-4 max-w-xs truncate font-medium text-slate-900">
                          {concern.summary}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {concern.caseOwner}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {concern.pupilName} <span className="text-[10px] text-slate-400">({concern.tutorGroup})</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                            {concern.categories[0] || "General"}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              concern.riskLevel === "Critical"
                                ? "bg-red-100 text-red-800 border border-red-200"
                                : concern.riskLevel === "High"
                                ? "bg-orange-100 text-orange-800 border border-orange-200"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {concern.riskLevel}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500">
                          {concern.reportedBy}
                        </td>
                        <td className="py-3 px-4">
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            {concern.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Case Details Dialog */}
      <Dialog open={Boolean(selectedConcern)} onOpenChange={(open) => !open && setSelectedConcern(null)}>
        {selectedConcern && (
          <DialogContent className="max-w-2xl bg-white text-slate-800 font-sans">
            <DialogHeader className="border-b border-slate-100 pb-3">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-base font-bold text-teal-900 flex items-center gap-2">
                  <span>Case {selectedConcern.id}</span>
                  <span className="text-xs font-normal text-slate-500">· {selectedConcern.pupilName} ({selectedConcern.tutorGroup})</span>
                </DialogTitle>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  selectedConcern.riskLevel === "Critical" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                }`}>
                  {selectedConcern.riskLevel} Risk
                </span>
              </div>
            </DialogHeader>

            <div className="space-y-4 py-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                <p className="font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-1">Factual Incident Summary</p>
                <p className="text-slate-900 leading-relaxed">{selectedConcern.summary}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-slate-600">
                <div>
                  <span className="font-bold text-slate-700">Case Owner:</span> {selectedConcern.caseOwner}
                </div>
                <div>
                  <span className="font-bold text-slate-700">Status:</span> {selectedConcern.status}
                </div>
                <div>
                  <span className="font-bold text-slate-700">Reported At:</span> {selectedConcern.reportedAt}
                </div>
                <div>
                  <span className="font-bold text-slate-700">Location:</span> {selectedConcern.location}
                </div>
              </div>
            </div>

            <DialogFooter className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => {
                  toast.success(`Case ${selectedConcern.id} updated.`);
                  setSelectedConcern(null);
                }}
                className="rounded bg-[#008b99] px-4 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
              >
                Close Case Review
              </button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {/* Report A Concern Modal */}
      <Dialog open={reportModalOpen} onOpenChange={setReportModalOpen}>
        <DialogContent className="max-w-2xl bg-white text-slate-800 font-sans">
          <DialogHeader className="border-b border-slate-100 pb-3">
            <DialogTitle className="text-base font-bold text-[#008b99] flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-[#e53935]" />
              <span>Report a Safeguarding Concern (MyConcern Form)</span>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateConcern} className="space-y-4 py-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">Pupil</label>
                <select
                  value={selectedPupilId}
                  onChange={(e) => setSelectedPupilId(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-hidden"
                  required
                >
                  <option value="">Select Pupil...</option>
                  {pupils.slice(0, 30).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.firstName} {p.lastName} ({p.form})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">Primary Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-hidden"
                >
                  <option>Neglect</option>
                  <option>Physical Abuse / Injury</option>
                  <option>Emotional Abuse / Well-being</option>
                  <option>Sexual Harassment / Peer-on-Peer</option>
                  <option>Domestic Abuse Witness</option>
                  <option>Mental Health / Self-Harm</option>
                  <option>Online Safety / Cyberbullying</option>
                  <option>Prevent / Radicalisation</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">Risk Rating</label>
                <select
                  value={riskLevel}
                  onChange={(e) => setRiskLevel(e.target.value as any)}
                  className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-hidden"
                >
                  <option value="Low">Low Risk</option>
                  <option value="Medium">Medium Risk</option>
                  <option value="High">High Risk</option>
                  <option value="Critical">Critical (Immediate Danger)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Factual Account (Who, What, Where, When)
              </label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Record exact words spoken and observable facts without speculative opinions..."
                className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-hidden"
                required
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="bodymap"
                checked={bodyMap}
                onChange={(e) => setBodyMap(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <label htmlFor="bodymap" className="text-slate-700 font-medium">
                Observable marks, cuts or physical injuries present (Body-map required)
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
                Submit Confidential Concern
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
