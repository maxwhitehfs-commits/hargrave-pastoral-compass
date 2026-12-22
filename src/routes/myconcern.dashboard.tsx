import { useState, useMemo, useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ShieldAlert,
  Plus,
  Search,
  Clock,
  LogOut,
  ExternalLink,
  AlertOctagon,
  CheckCircle,
  FileText,
  Paperclip,
  Upload,
  UserPlus,
  Users,
  Calendar,
  MessageSquare,
  Lock,
  Unlock,
  AlertTriangle,
  Heart,
  X,
  Eye,
  FileDown,
  Activity,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useClassCharts } from "@/context/ClassChartsContext";
import { PupilPicker } from "@/components/classcharts/IncidentReportForm";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export const Route = createFileRoute("/myconcern/dashboard")({
  head: () => ({
    meta: [
      { title: "Concerns Dashboard · Hargrave MyConcern" },
      {
        name: "description",
        content: "Designated Safeguarding Lead chronology, student reporting, and confidential child protection case management portal.",
      },
    ],
  }),
  component: MyConcernDashboardPage,
});

interface CaseUpdate {
  id: string;
  type: "Note" | "Meeting" | "Phone Call" | "Agency Contact" | "Closure";
  author: string;
  date: string;
  content: string;
  attendees?: string;
  agreedActions?: string;
}

interface BodyMark {
  id: string;
  location: string;
  injuryType: string;
  description: string;
  colorSize: string;
  medicalAttention: boolean;
}

interface EvidenceFile {
  id: string;
  name: string;
  size: string;
  uploadedAt: string;
  uploadedBy: string;
}

interface StudentReport {
  id: string;
  pupilName: string;
  tutorGroup: string;
  submittedAt: string;
  whatHappened: string;
  whoWasInvolved: string;
  whereItHappened: string;
  whenItHappened: string;
  howDoYouFeel: string;
  adultSupportRequested: string;
  status: "Pending Review" | "Linked to Case" | "Resolved";
}

interface SafeguardingConcern {
  id: string;
  summary: string;
  exactWording?: string;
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
  bodyMarks?: BodyMark[];
  evidenceFiles?: EvidenceFile[];
  updates?: CaseUpdate[];
  closureDetails?: {
    closedBy: string;
    closedAt: string;
    outcomeCategory: string;
    rationale: string;
  };
}

const INITIAL_CONCERNS: SafeguardingConcern[] = [
  {
    id: "2026:104",
    summary: "Pupil disclosed significant domestic conflict over the weekend. Visible fatigue and distress during morning registration.",
    exactWording: "Pupil stated: 'There was lots of shouting all night and police came to the house. I had to look after my little brother.'",
    caseOwner: "Patrick Stewart (DSL)",
    pupilName: "Bradley Adams",
    pupilId: "p-1",
    tutorGroup: "7A",
    categories: ["Domestic Abuse Witness", "Emotional Well-being"],
    location: "Form Room 102",
    reportedBy: "Sarah Jenkins",
    reportedAt: "18/12/2026 08:45",
    occurredAt: "17/12/2026 21:00",
    associatedPeople: "Mother, Stepfather, Younger Brother",
    lastUpdated: "18/12/2026 11:20",
    status: "Referred to MASH",
    riskLevel: "High",
    updates: [
      {
        id: "u-1",
        type: "Agency Contact",
        author: "Patrick Stewart (DSL)",
        date: "18/12/2026 11:20",
        content: "MASH consultation completed. Multi-agency triage screening initiated.",
      },
    ],
  },
  {
    id: "2026:103",
    summary: "Unexplained bruising observed on upper forearm. Pupil stated they 'fell off bicycle' but became evasive when asked for details.",
    exactWording: "Pupil looked down and whispered: 'It was just an accident, please don't phone home.'",
    caseOwner: "Tom Cruise (Lead DSL)",
    pupilName: "Chloe Bennett",
    pupilId: "p-2",
    tutorGroup: "8B",
    categories: ["Physical Injury", "Neglect / Fabricated"],
    location: "PE Changing Rooms",
    reportedBy: "David Cummings",
    reportedAt: "17/12/2026 14:10",
    occurredAt: "17/12/2026 13:30",
    associatedPeople: "Older sibling (Year 11)",
    lastUpdated: "18/12/2026 09:15",
    status: "Under Review",
    riskLevel: "Medium",
    bodyMap: true,
    bodyMarks: [
      {
        id: "bm-1",
        location: "Left Forearm (Dorsal)",
        injuryType: "Bruise",
        description: "Clustered circular finger-tip shaped contusions",
        colorSize: "3cm x 2cm purplish/yellow mark",
        medicalAttention: false,
      },
    ],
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

const INITIAL_STUDENT_REPORTS: StudentReport[] = [
  {
    id: "SR-2026-01",
    pupilName: "Ethan Davis",
    tutorGroup: "9C",
    submittedAt: "19/12/2026 12:40",
    whatHappened: "Some boys in Year 9 made a fake account and posted nasty things about me. They said they would wait for me outside the gates.",
    whoWasInvolved: "Three Year 9 students",
    whereItHappened: "Instagram & Outside Gate 2",
    whenItHappened: "Yesterday evening and lunch time",
    howDoYouFeel: "Worried & Scared",
    adultSupportRequested: "Head of Year 9 or Pastoral Lead",
    status: "Pending Review",
  },
];

const SCHOOL_LOCATIONS = [
  "Classroom",
  "Corridors & Stairwells",
  "Dining Hall / Canteen",
  "Playground / Sports Field",
  "PE Changing Rooms",
  "Toilets & Washrooms",
  "School Library",
  "School Bus / Bus Stop",
  "Off-site / Community",
  "Online / Social Media / Messaging",
  "Home / Domestic Setting",
  "Other / Unknown",
];

const SAFEGUARDING_CATEGORIES = [
  "Neglect",
  "Physical Abuse / Unexplained Injury",
  "Emotional Abuse / Mental Well-being",
  "Sexual Harassment / Peer-on-Peer Violence",
  "Domestic Abuse Witness",
  "Child Sexual Exploitation (CSE)",
  "Child Criminal Exploitation (CCE) / County Lines",
  "Mental Health / Self-Harm",
  "Online Safety / Cyberbullying",
  "Substance / Alcohol Misuse",
  "Attendance / Missing in Education",
  "Prevent / Radicalisation",
  "Fabricated / Induced Illness",
  "FGM / Honour-Based Violence",
];

function MyConcernDashboardPage() {
  const { currentStaff, signOut } = useAuth();
  const { pupils } = useClassCharts();
  const navigate = useNavigate();

  // Load concerns from localStorage or fall back to initial mock
  const [concerns, setConcerns] = useState<SafeguardingConcern[]>(() => {
    if (typeof window === "undefined") return INITIAL_CONCERNS;
    try {
      const stored = localStorage.getItem("hargrave_myconcern_entries");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return INITIAL_CONCERNS;
  });

  // Student Voice submissions
  const [studentReports, setStudentReports] = useState<StudentReport[]>(() => {
    if (typeof window === "undefined") return INITIAL_STUDENT_REPORTS;
    try {
      const stored = localStorage.getItem("hargrave_myconcern_student_reports");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return INITIAL_STUDENT_REPORTS;
  });

  const saveConcerns = (updated: SafeguardingConcern[]) => {
    setConcerns(updated);
    try {
      localStorage.setItem("hargrave_myconcern_entries", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };
  // Keep MyConcern cases stored so incident report forms can attach to existing cases
  useEffect(() => {
    try {
      localStorage.setItem("hargrave_myconcern_entries", JSON.stringify(concerns));
    } catch (e) {
      console.error(e);
    }
  }, [concerns]);


  const saveStudentReports = (updated: StudentReport[]) => {
    setStudentReports(updated);
    try {
      localStorage.setItem("hargrave_myconcern_student_reports", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const [activeTab, setActiveTab] = useState<"overview" | "dashboard" | "studentReports">("dashboard");
  const [dashboardFilter, setDashboardFilter] = useState<"Total" | "Mine" | "Open" | "Closed">("Total");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [selectedConcern, setSelectedConcern] = useState<SafeguardingConcern | null>(null);
  const [concernTab, setConcernTab] = useState<"details" | "updates" | "meeting" | "bodymap" | "evidence" | "close">("details");

  // Case Details Form States
  const [newNoteText, setNewNoteText] = useState("");
  const [newNoteType, setNewNoteType] = useState<CaseUpdate["type"]>("Note");
  const [newPersonInvolved, setNewPersonInvolved] = useState("");

  // Meeting Form State
  const [meetingType, setMeetingType] = useState("Parent Pastoral Meeting");
  const [meetingDate, setMeetingDate] = useState("");
  const [meetingAttendees, setMeetingAttendees] = useState("");
  const [meetingNotes, setMeetingNotes] = useState("");
  const [meetingActions, setMeetingActions] = useState("");

  // Body Mark Form State
  const [bmLocation, setBmLocation] = useState("Left Forearm");
  const [bmType, setBmType] = useState("Bruise");
  const [bmSizeColor, setBmSizeColor] = useState("2cm circular dark mark");
  const [bmDesc, setBmDesc] = useState("");
  const [bmMedical, setBmMedical] = useState(false);

  // Closure Form State
  const [closureOutcome, setClosureOutcome] = useState("Resolved with Internal Pastoral Support Plan");
  const [closureRationale, setClosureRationale] = useState("");

  // New Concern Form State
  const [selectedPupilId, setSelectedPupilId] = useState("");
  const [category, setCategory] = useState(SAFEGUARDING_CATEGORIES[0]!);
  const [riskLevel, setRiskLevel] = useState<"Low" | "Medium" | "High" | "Critical">("Medium");
  const [location, setLocation] = useState(SCHOOL_LOCATIONS[0]!);
  const [summary, setSummary] = useState("");
  const [exactWording, setExactWording] = useState("");
  const [peopleInvolved, setPeopleInvolved] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [enableBodyMap, setEnableBodyMap] = useState(false);
  const [formBodyMarks, setFormBodyMarks] = useState<BodyMark[]>([]);

  // Student Report Form State
  const [studentPupilName, setStudentPupilName] = useState("");
  const [studentTutorGroup, setStudentTutorGroup] = useState("");
  const [studentWhat, setStudentWhat] = useState("");
  const [studentWho, setStudentWho] = useState("");
  const [studentWhere, setStudentWhere] = useState("");
  const [studentWhen, setStudentWhen] = useState("");
  const [studentFeeling, setStudentFeeling] = useState("Worried");
  const [studentStaffRequested, setStudentStaffRequested] = useState("Pastoral Lead");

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
      if (dashboardFilter === "Open") {
        return c.status !== "Closed";
      }
      if (dashboardFilter === "Closed") {
        return c.status === "Closed";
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
    const formattedNow = `${now.getDate().toString().padStart(2, "0")}/${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    const newEntry: SafeguardingConcern = {
      id: newId,
      summary,
      exactWording,
      caseOwner: currentStaff?.displayName || "Patrick Stewart (DSL)",
      pupilName: pupil ? `${pupil.firstName} ${pupil.lastName}` : "Bradley Adams",
      pupilId: selectedPupilId || "p-1",
      tutorGroup: pupil ? pupil.form : "7A",
      categories: [category],
      location,
      reportedBy: currentStaff?.displayName || "Patrick Stewart (DSL)",
      reportedAt: formattedNow,
      occurredAt: incidentDate || formattedNow,
      associatedPeople: peopleInvolved || "Undisclosed",
      lastUpdated: formattedNow,
      status: "Open",
      riskLevel,
      bodyMap: enableBodyMap || formBodyMarks.length > 0,
      bodyMarks: formBodyMarks,
      updates: [
        {
          id: `u-${Date.now()}`,
          type: "Note",
          author: currentStaff?.displayName || "Patrick Stewart (DSL)",
          date: formattedNow,
          content: "Initial safeguarding concern logged via MyConcern portal.",
        },
      ],
    };

    saveConcerns([newEntry, ...concerns]);
    setReportModalOpen(false);
    setSummary("");
    setExactWording("");
    setPeopleInvolved("");
    setIncidentDate("");
    setFormBodyMarks([]);
    setEnableBodyMap(false);
    toast.success(`Safeguarding Concern ${newId} logged and routed to DSL team`);
  };

  const handleCloseConcern = (concernId: string) => {
    if (!closureRationale.trim()) {
      toast.error("Please provide official closure rationale before closing this case.");
      return;
    }

    const now = new Date();
    const formattedNow = `${now.getDate().toString().padStart(2, "0")}/${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    const updated = concerns.map((c) => {
      if (c.id === concernId) {
        const closureUpdate: CaseUpdate = {
          id: `u-${Date.now()}`,
          type: "Closure",
          author: currentStaff?.displayName || "Patrick Stewart (DSL)",
          date: formattedNow,
          content: `CASE CLOSED - Outcome: ${closureOutcome}. Rationale: ${closureRationale}`,
        };
        return {
          ...c,
          status: "Closed" as const,
          lastUpdated: formattedNow,
          closureDetails: {
            closedBy: currentStaff?.displayName || "Patrick Stewart (DSL)",
            closedAt: formattedNow,
            outcomeCategory: closureOutcome,
            rationale: closureRationale,
          },
          updates: [closureUpdate, ...(c.updates || [])],
        };
      }
      return c;
    });

    saveConcerns(updated);
    const refreshed = updated.find((c) => c.id === concernId) || null;
    setSelectedConcern(refreshed);
    setClosureRationale("");
    toast.success(`Case ${concernId} has been successfully closed.`);
  };

  const handleReopenConcern = (concernId: string) => {
    const now = new Date();
    const formattedNow = `${now.getDate().toString().padStart(2, "0")}/${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${now.getFullYear()}`;

    const updated = concerns.map((c) => {
      if (c.id === concernId) {
        const reopenUpdate: CaseUpdate = {
          id: `u-${Date.now()}`,
          type: "Note",
          author: currentStaff?.displayName || "Patrick Stewart (DSL)",
          date: formattedNow,
          content: "Case re-opened by Designated Safeguarding Lead for further investigation.",
        };
        return {
          ...c,
          status: "Under Review" as const,
          lastUpdated: formattedNow,
          updates: [reopenUpdate, ...(c.updates || [])],
        };
      }
      return c;
    });

    saveConcerns(updated);
    setSelectedConcern(updated.find((c) => c.id === concernId) || null);
    toast.success(`Case ${concernId} re-opened and marked Under Review.`);
  };

  const handleAddUpdateNote = () => {
    if (!selectedConcern || !newNoteText.trim()) return;

    const now = new Date();
    const formattedNow = `${now.getDate().toString().padStart(2, "0")}/${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    const newUpdate: CaseUpdate = {
      id: `u-${Date.now()}`,
      type: newNoteType,
      author: currentStaff?.displayName || "Patrick Stewart (DSL)",
      date: formattedNow,
      content: newNoteText.trim(),
    };

    const updated = concerns.map((c) => {
      if (c.id === selectedConcern.id) {
        return {
          ...c,
          lastUpdated: formattedNow,
          updates: [newUpdate, ...(c.updates || [])],
        };
      }
      return c;
    });

    saveConcerns(updated);
    setSelectedConcern(updated.find((c) => c.id === selectedConcern.id) || null);
    setNewNoteText("");
    toast.success("Case update recorded in chronology.");
  };

  const handleLogMeeting = () => {
    if (!selectedConcern || !meetingNotes.trim()) {
      toast.error("Please enter meeting discussion points.");
      return;
    }

    const now = new Date();
    const formattedNow = `${now.getDate().toString().padStart(2, "0")}/${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${now.getFullYear()}`;

    const meetingUpdate: CaseUpdate = {
      id: `u-meet-${Date.now()}`,
      type: "Meeting",
      author: currentStaff?.displayName || "Patrick Stewart (DSL)",
      date: meetingDate || formattedNow,
      content: `[${meetingType}] Attendees: ${meetingAttendees || "Not recorded"}\n\nDiscussion: ${meetingNotes}`,
      attendees: meetingAttendees,
      agreedActions: meetingActions,
    };

    const updated = concerns.map((c) => {
      if (c.id === selectedConcern.id) {
        return {
          ...c,
          lastUpdated: formattedNow,
          updates: [meetingUpdate, ...(c.updates || [])],
        };
      }
      return c;
    });

    saveConcerns(updated);
    setSelectedConcern(updated.find((c) => c.id === selectedConcern.id) || null);
    setMeetingNotes("");
    setMeetingActions("");
    setMeetingAttendees("");
    setConcernTab("updates");
    toast.success("Meeting record attached to safeguarding file.");
  };

  const handleAddPersonInvolved = () => {
    if (!selectedConcern || !newPersonInvolved.trim()) return;

    const currentPeople = selectedConcern.associatedPeople || "";
    const updatedPeople = currentPeople ? `${currentPeople}, ${newPersonInvolved.trim()}` : newPersonInvolved.trim();

    const updated = concerns.map((c) => {
      if (c.id === selectedConcern.id) {
        return { ...c, associatedPeople: updatedPeople };
      }
      return c;
    });

    saveConcerns(updated);
    setSelectedConcern(updated.find((c) => c.id === selectedConcern.id) || null);
    setNewPersonInvolved("");
    toast.success("Added person involved to case file.");
  };

  const handleAddBodyMarkToCase = () => {
    if (!selectedConcern) return;

    const newMark: BodyMark = {
      id: `bm-${Date.now()}`,
      location: bmLocation,
      injuryType: bmType,
      colorSize: bmSizeColor,
      description: bmDesc || "Observed and mapped during safeguarding check.",
      medicalAttention: bmMedical,
    };

    const updatedMarks = [...(selectedConcern.bodyMarks || []), newMark];

    const updated = concerns.map((c) => {
      if (c.id === selectedConcern.id) {
        return { ...c, bodyMap: true, bodyMarks: updatedMarks };
      }
      return c;
    });

    saveConcerns(updated);
    setSelectedConcern(updated.find((c) => c.id === selectedConcern.id) || null);
    setBmDesc("");
    toast.success("Body map entry logged.");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedConcern || !e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0]!;

    // Max 35 MB validation
    const maxSize = 35 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("File exceeds maximum allowed size of 35 MB.");
      return;
    }

    const sizeStr = (file.size / (1024 * 1024)).toFixed(2) + " MB";
    const now = new Date();
    const formattedNow = `${now.getDate().toString().padStart(2, "0")}/${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    const newFile: EvidenceFile = {
      id: `ev-${Date.now()}`,
      name: file.name,
      size: sizeStr,
      uploadedAt: formattedNow,
      uploadedBy: currentStaff?.displayName || "Patrick Stewart (DSL)",
    };

    const updatedFiles = [...(selectedConcern.evidenceFiles || []), newFile];

    const updated = concerns.map((c) => {
      if (c.id === selectedConcern.id) {
        return { ...c, evidenceFiles: updatedFiles };
      }
      return c;
    });

    saveConcerns(updated);
    setSelectedConcern(updated.find((c) => c.id === selectedConcern.id) || null);
    toast.success(`Attached "${file.name}" to safeguarding evidence folder.`);
  };

  const handleSubmitStudentReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentWhat.trim()) {
      toast.error("Please describe what happened.");
      return;
    }

    const now = new Date();
    const formattedNow = `${now.getDate().toString().padStart(2, "0")}/${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    const newReport: StudentReport = {
      id: `SR-2026-${String(studentReports.length + 1).padStart(2, "0")}`,
      pupilName: studentPupilName || "Anonymous Student",
      tutorGroup: studentTutorGroup || "Year 8",
      submittedAt: formattedNow,
      whatHappened: studentWhat,
      whoWasInvolved: studentWho || "Not named",
      whereItHappened: studentWhere || "On school premises",
      whenItHappened: studentWhen || "Recently",
      howDoYouFeel: studentFeeling,
      adultSupportRequested: studentStaffRequested,
      status: "Pending Review",
    };

    saveStudentReports([newReport, ...studentReports]);
    setStudentModalOpen(false);
    setStudentWhat("");
    setStudentWho("");
    setStudentWhere("");
    setStudentWhen("");
    toast.success("Thank you. Your confidential report has been securely sent to our Designated Safeguarding Leads.");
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
          <div className="flex items-center gap-1.5 rounded bg-white px-2.5 py-1 text-[#008b99] font-black text-lg tracking-tight shadow-xs">
            <span>myconcern</span>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#008b99] text-xs font-black text-white">!</span>
          </div>
          <span className="hidden sm:inline text-xs tracking-wide text-teal-100 font-medium">
            Hargrave Secondary School (000001) · Child Protection Portal
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setStudentModalOpen(true)}
            className="flex items-center gap-1.5 rounded bg-teal-800/80 hover:bg-teal-900 border border-teal-300/40 px-2.5 py-1 text-xs font-bold text-amber-200 transition-colors shadow-xs"
            title="Open online pupil incident statement form"
          >
            <Heart className="h-3.5 w-3.5 text-rose-300" />
            <span className="hidden md:inline">Student Online Report</span>
          </button>

          <div className="flex items-center gap-2 rounded bg-teal-800/40 px-2.5 py-1 text-xs">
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
              activeTab === "dashboard" ? "bg-[#008b99] text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Concerns Chronology
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("studentReports")}
            className={`flex items-center gap-1 rounded px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === "studentReports" ? "bg-[#008b99] text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span>Student Voice Submissions</span>
            {studentReports.length > 0 && (
              <span className="rounded-full bg-rose-500 text-white px-1.5 py-0.2 text-[10px]">
                {studentReports.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`rounded px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === "overview" ? "bg-[#008b99] text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Welcome &amp; DSL Team
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStudentModalOpen(true)}
            className="rounded border border-amber-600 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
          >
            + New Student Statement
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

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
        {activeTab === "studentReports" ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <Heart className="h-4 w-4 text-rose-500" />
                    <span>Student Online Reports &amp; Statements</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Confidential reports submitted directly by pupils regarding bullying, safety, or concerns.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(true)}
                  className="rounded bg-[#008b99] px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
                >
                  Submit Statement as Pupil
                </button>
              </div>

              <div className="space-y-3">
                {studentReports.map((sr) => (
                  <div key={sr.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-teal-900">{sr.id}</span>
                        <span className="font-semibold text-slate-800">· {sr.pupilName} ({sr.tutorGroup})</span>
                        <span className="text-slate-400">· Submitted {sr.submittedAt}</span>
                      </div>
                      <span className="rounded bg-rose-100 text-rose-800 px-2 py-0.5 text-[10px] font-bold">
                        Feeling: {sr.howDoYouFeel}
                      </span>
                    </div>

                    <div className="rounded bg-white p-3 border border-slate-200 text-slate-800">
                      <p className="font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-1">Statement / What happened:</p>
                      <p className="leading-relaxed">{sr.whatHappened}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-slate-600 text-[11px]">
                      <div><strong className="text-slate-700">Where:</strong> {sr.whereItHappened}</div>
                      <div><strong className="text-slate-700">Who:</strong> {sr.whoWasInvolved}</div>
                      <div><strong className="text-slate-700">Adult Requested:</strong> {sr.adultSupportRequested}</div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPupilId("p-3");
                          setSummary(`[Student Statement ${sr.id}] ${sr.whatHappened}`);
                          setLocation(sr.whereItHappened || "School Grounds");
                          setPeopleInvolved(sr.whoWasInvolved);
                          setReportModalOpen(true);
                        }}
                        className="rounded bg-teal-600 text-white px-3 py-1 font-bold text-[11px] hover:bg-teal-700"
                      >
                        Convert to MyConcern Case
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : activeTab === "overview" ? (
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
                  Recent Case Chronology
                </h3>
                <div className="space-y-2 text-xs">
                  {concerns.slice(0, 4).map((c) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedConcern(c);
                        setConcernTab("details");
                      }}
                      className="p-2.5 rounded border border-slate-100 hover:border-teal-300 hover:bg-teal-50/40 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-teal-800">{c.id} · {c.pupilName} ({c.tutorGroup})</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          c.status === "Closed"
                            ? "bg-slate-200 text-slate-700"
                            : c.riskLevel === "Critical"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-800"
                        }`}>
                          {c.status === "Closed" ? "Closed" : c.riskLevel}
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
                <span className="text-xs font-semibold text-slate-500">Filter:</span>
                {(["Total", "Mine", "Open", "Closed"] as const).map((filter) => (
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
                  placeholder="Search case ID, pupil, or category..."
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
                      <th className="py-3 px-4">Pupil</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Risk</th>
                      <th className="py-3 px-4">Body Map</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredConcerns.map((concern) => (
                      <tr
                        key={concern.id}
                        onClick={() => {
                          setSelectedConcern(concern);
                          setConcernTab("details");
                        }}
                        className={`hover:bg-teal-50/50 cursor-pointer transition-colors ${
                          concern.status === "Closed" ? "bg-slate-50/60 opacity-80" : ""
                        }`}
                      >
                        <td className="py-3 px-4 font-mono font-bold text-teal-800">
                          {concern.id}
                        </td>
                        <td className="py-3 px-4 max-w-xs truncate font-medium text-slate-900">
                          {concern.summary}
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
                        <td className="py-3 px-4">
                          {concern.bodyMap ? (
                            <span className="inline-flex items-center gap-1 rounded bg-rose-100 text-rose-800 px-1.5 py-0.5 text-[10px] font-bold">
                              <Activity className="h-2.5 w-2.5" />
                              <span>Marks</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[10px]">None</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              concern.status === "Closed"
                                ? "bg-slate-200 text-slate-700"
                                : concern.status === "Referred to MASH"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {concern.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedConcern(concern);
                              setConcernTab("close");
                            }}
                            className={`rounded px-2.5 py-1 text-[11px] font-bold transition-colors ${
                              concern.status === "Closed"
                                ? "border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
                                : "bg-teal-700 text-white hover:bg-teal-800"
                            }`}
                          >
                            {concern.status === "Closed" ? "Review / Reopen" : "Update / Close"}
                          </button>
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

      {/* Case Details & Management Dialog */}
      <Dialog open={Boolean(selectedConcern)} onOpenChange={(open) => !open && setSelectedConcern(null)}>
        {selectedConcern && (
          <DialogContent className="max-w-3xl bg-white text-slate-800 font-sans max-h-[90vh] overflow-y-auto">
            <DialogHeader className="border-b border-slate-100 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <DialogTitle className="text-base font-bold text-teal-900 flex items-center gap-2">
                  <span>Case {selectedConcern.id}</span>
                  <span className="text-xs font-normal text-slate-500">
                    · {selectedConcern.pupilName} ({selectedConcern.tutorGroup})
                  </span>
                </DialogTitle>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      selectedConcern.status === "Closed"
                        ? "bg-slate-200 text-slate-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    Status: {selectedConcern.status}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      selectedConcern.riskLevel === "Critical" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {selectedConcern.riskLevel} Risk
                  </span>
                </div>
              </div>

              {/* Dialog Sub-tabs */}
              <div className="flex flex-wrap items-center gap-1.5 pt-3 text-xs">
                <button
                  type="button"
                  onClick={() => setConcernTab("details")}
                  className={`rounded px-2.5 py-1 font-bold ${
                    concernTab === "details" ? "bg-[#008b99] text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Case Details
                </button>
                <button
                  type="button"
                  onClick={() => setConcernTab("updates")}
                  className={`rounded px-2.5 py-1 font-bold ${
                    concernTab === "updates" ? "bg-[#008b99] text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Chronology &amp; Notes ({selectedConcern.updates?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setConcernTab("meeting")}
                  className={`rounded px-2.5 py-1 font-bold ${
                    concernTab === "meeting" ? "bg-[#008b99] text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  + Log Meeting
                </button>
                                <Link
                  to="/myconcern/incident-report"
                  search={{ caseId: selectedConcern.id }}
                  className="rounded bg-[#1f2244] px-2.5 py-1 font-bold text-white hover:bg-[#2d3166]"
                >
                  + Incident Report Form
                </Link>

                <button
                  type="button"
                  onClick={() => setConcernTab("bodymap")}
                  className={`rounded px-2.5 py-1 font-bold ${
                    concernTab === "bodymap" ? "bg-[#008b99] text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Body Map ({selectedConcern.bodyMarks?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setConcernTab("evidence")}
                  className={`rounded px-2.5 py-1 font-bold ${
                    concernTab === "evidence" ? "bg-[#008b99] text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Evidence &amp; Files ({selectedConcern.evidenceFiles?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setConcernTab("close")}
                  className={`rounded px-2.5 py-1 font-bold ${
                    concernTab === "close"
                      ? selectedConcern.status === "Closed"
                        ? "bg-slate-800 text-white"
                        : "bg-rose-600 text-white"
                      : "bg-rose-100 text-rose-800 hover:bg-rose-200"
                  }`}
                >
                  {selectedConcern.status === "Closed" ? "Closed File Summary" : "Close Concern"}
                </button>
              </div>
            </DialogHeader>

            {concernTab === "details" && (
              <div className="space-y-4 py-2 text-xs">
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
                  <p className="font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-1">
                    Factual Incident Summary
                  </p>
                  <p className="text-slate-900 leading-relaxed">{selectedConcern.summary}</p>
                </div>

                {selectedConcern.exactWording && (
                  <div className="rounded-lg bg-teal-50/70 p-3 border border-teal-200">
                    <p className="font-bold text-teal-800 uppercase tracking-wider text-[10px] mb-1">
                      Verbatim Pupil Disclosure / Exact Words
                    </p>
                    <p className="text-teal-950 italic leading-relaxed">"{selectedConcern.exactWording}"</p>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-slate-600">
                  <div>
                    <span className="font-bold text-slate-700">Case Owner:</span> {selectedConcern.caseOwner}
                  </div>
                  <div>
                    <span className="font-bold text-slate-700">Reported At:</span> {selectedConcern.reportedAt}
                  </div>
                  <div>
                    <span className="font-bold text-slate-700">Occurred At:</span> {selectedConcern.occurredAt}
                  </div>
                  <div>
                    <span className="font-bold text-slate-700">Location:</span> {selectedConcern.location}
                  </div>
                  <div>
                    <span className="font-bold text-slate-700">Reported By:</span> {selectedConcern.reportedBy}
                  </div>
                  <div>
                    <span className="font-bold text-slate-700">Category:</span> {selectedConcern.categories.join(", ")}
                  </div>
                </div>

                {/* People Involved Box */}
                <div className="rounded-lg border border-slate-200 p-3 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                      People Involved &amp; Associated Contacts
                    </p>
                  </div>
                  <p className="text-slate-800 font-medium">{selectedConcern.associatedPeople || "None recorded"}</p>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Add another person (e.g. PC Walker, Social Worker, Parent)..."
                      value={newPersonInvolved}
                      onChange={(e) => setNewPersonInvolved(e.target.value)}
                      className="flex-1 rounded border border-slate-300 px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddPersonInvolved}
                      className="rounded bg-teal-700 text-white px-3 py-1 font-bold text-xs hover:bg-teal-800"
                    >
                      Add Person
                    </button>
                  </div>
                </div>
              </div>
            )}

            {concernTab === "updates" && (
              <div className="space-y-4 py-2 text-xs">
                {/* Add new update */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <p className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                    Add Entry to Chronology
                  </p>
                  <div className="flex items-center gap-2">
                    <select
                      value={newNoteType}
                      onChange={(e) => setNewNoteType(e.target.value as any)}
                      className="rounded border border-slate-300 p-1 text-xs"
                    >
                      <option value="Note">Case Note</option>
                      <option value="Phone Call">Phone Call</option>
                      <option value="Agency Contact">External Agency Contact</option>
                      <option value="Meeting">Meeting Note</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Enter factual updates, phone call with parents/police, or actions taken..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    className="w-full rounded border border-slate-300 p-2 text-xs"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddUpdateNote}
                      className="rounded bg-teal-700 text-white px-3 py-1 font-bold hover:bg-teal-800"
                    >
                      Save Chronology Entry
                    </button>
                  </div>
                </div>

                {/* Chronology Timeline */}
                <div className="space-y-2.5">
                  {(selectedConcern.updates || []).length === 0 ? (
                    <p className="text-slate-500 italic py-2">No updates recorded yet.</p>
                  ) : (
                    selectedConcern.updates?.map((u) => (
                      <div key={u.id} className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-900">{u.author}</span>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-teal-100 text-teal-800 px-1.5 py-0.5 font-bold text-[10px]">
                              {u.type}
                            </span>
                            <span className="text-slate-400">{u.date}</span>
                          </div>
                        </div>
                        <p className="text-slate-800 whitespace-pre-wrap">{u.content}</p>
                        {u.agreedActions && (
                          <div className="mt-1 p-2 rounded bg-amber-50 border border-amber-100 text-[11px]">
                            <strong className="text-amber-900">Agreed Actions:</strong> {u.agreedActions}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {concernTab === "meeting" && (
              <div className="space-y-3 py-2 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-2">
                    <Users className="h-4 w-4 text-teal-700" />
                    <span>Log Safeguarding Meeting / Case Conference</span>
                  </h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Meeting Type</label>
                      <select
                        value={meetingType}
                        onChange={(e) => setMeetingType(e.target.value)}
                        className="w-full rounded border border-slate-300 p-2 text-xs"
                      >
                        <option>Parent Pastoral Meeting</option>
                        <option>Team Around the Child (TAC)</option>
                        <option>MASH Strategy Meeting</option>
                        <option>Police / Community Liaison Meeting</option>
                        <option>Pupil Voice Check-in</option>
                        <option>Internal DSL Team Conference</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Date &amp; Time</label>
                      <input
                        type="text"
                        placeholder="e.g. 19/12/2026 10:00"
                        value={meetingDate}
                        onChange={(e) => setMeetingDate(e.target.value)}
                        className="w-full rounded border border-slate-300 p-2 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Attendees Present</label>
                    <input
                      type="text"
                      placeholder="e.g. Patrick Stewart (DSL), Mother, Social Worker Laura Smith, Form Tutor"
                      value={meetingAttendees}
                      onChange={(e) => setMeetingAttendees(e.target.value)}
                      className="w-full rounded border border-slate-300 p-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Discussion &amp; Key Findings</label>
                    <textarea
                      rows={3}
                      placeholder="Summary of disclosures, parental response, school observations, and agency recommendations..."
                      value={meetingNotes}
                      onChange={(e) => setMeetingNotes(e.target.value)}
                      className="w-full rounded border border-slate-300 p-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Agreed Actions &amp; Review Date</label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Daily pastoral morning check-in; referral to Early Help; next TAC review on 15/01/2027..."
                      value={meetingActions}
                      onChange={(e) => setMeetingActions(e.target.value)}
                      className="w-full rounded border border-slate-300 p-2 text-xs"
                    />
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={handleLogMeeting}
                      className="rounded bg-teal-700 text-white px-4 py-2 font-bold hover:bg-teal-800"
                    >
                      Attach Meeting to Case Chronology
                    </button>
                  </div>
                </div>
              </div>
            )}

            {concernTab === "bodymap" && (
              <div className="space-y-4 py-2 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-2">
                    <Activity className="h-4 w-4 text-rose-600" />
                    <span>Body Map: Log Observable Mark / Physical Injury</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Anatomical Location</label>
                      <select
                        value={bmLocation}
                        onChange={(e) => setBmLocation(e.target.value)}
                        className="w-full rounded border border-slate-300 p-2 text-xs"
                      >
                        <option>Head / Face</option>
                        <option>Neck</option>
                        <option>Chest / Torso</option>
                        <option>Upper Back / Shoulders</option>
                        <option>Lower Back</option>
                        <option>Left Arm / Hand / Wrist</option>
                        <option>Right Arm / Hand / Wrist</option>
                        <option>Abdomen</option>
                        <option>Left Leg / Knee / Ankle</option>
                        <option>Right Leg / Knee / Ankle</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Injury / Mark Type</label>
                      <select
                        value={bmType}
                        onChange={(e) => setBmType(e.target.value)}
                        className="w-full rounded border border-slate-300 p-2 text-xs"
                      >
                        <option>Bruise / Contusion</option>
                        <option>Cut / Scratch / Abrasion</option>
                        <option>Burn / Scald</option>
                        <option>Swelling / Lump</option>
                        <option>Bite Mark</option>
                        <option>Pressure / Grip Mark</option>
                        <option>Other Physical Mark</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Color / Approximate Size</label>
                      <input
                        type="text"
                        placeholder="e.g. 4cm yellowish-purple oval mark"
                        value={bmSizeColor}
                        onChange={(e) => setBmSizeColor(e.target.value)}
                        className="w-full rounded border border-slate-300 p-2 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Description / Observations</label>
                    <input
                      type="text"
                      placeholder="e.g. Consistent with gripping pressure; pupil complained of tenderness when touching."
                      value={bmDesc}
                      onChange={(e) => setBmDesc(e.target.value)}
                      className="w-full rounded border border-slate-300 p-2 text-xs"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="bmMedical"
                      checked={bmMedical}
                      onChange={(e) => setBmMedical(e.target.checked)}
                      className="rounded border-slate-300 text-teal-600"
                    />
                    <label htmlFor="bmMedical" className="text-slate-700 font-medium">
                      First aid or medical assessment was required / provided
                    </label>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={handleAddBodyMarkToCase}
                      className="rounded bg-rose-600 text-white px-3 py-1.5 font-bold hover:bg-rose-700"
                    >
                      Log Mark on Body Map
                    </button>
                  </div>
                </div>

                {/* List of Mapped Marks */}
                <div className="space-y-2">
                  <h5 className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">
                    Recorded Marks on File ({selectedConcern.bodyMarks?.length || 0})
                  </h5>
                  {(selectedConcern.bodyMarks || []).length === 0 ? (
                    <p className="text-slate-400 italic">No physical marks logged for this pupil.</p>
                  ) : (
                    selectedConcern.bodyMarks?.map((bm, i) => (
                      <div key={bm.id || i} className="p-3 rounded border border-rose-200 bg-rose-50/50 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-rose-900">
                            {bm.location} · <span className="underline">{bm.injuryType}</span> ({bm.colorSize})
                          </p>
                          <p className="text-slate-700 text-[11px] mt-0.5">{bm.description}</p>
                        </div>
                        {bm.medicalAttention && (
                          <span className="rounded bg-rose-200 text-rose-800 px-2 py-0.5 text-[10px] font-bold">
                            Medical Checked
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {concernTab === "evidence" && (
              <div className="space-y-4 py-2 text-xs">
                {/* Upload Box */}
                <div className="rounded-lg border-2 border-dashed border-teal-300 bg-teal-50/40 p-5 text-center space-y-2">
                  <Paperclip className="mx-auto h-6 w-6 text-teal-700" />
                  <div>
                    <p className="font-bold text-teal-900">Upload Supporting Evidence / Media</p>
                    <p className="text-[11px] text-teal-700">
                      Attach emails, PDFs, incident photos, or social media screenshots (up to 35 MB).
                    </p>
                  </div>
                  <label className="inline-block cursor-pointer rounded bg-[#008b99] px-4 py-1.5 text-xs font-bold text-white hover:bg-teal-800 shadow-xs">
                    <span>Select File to Upload</span>
                    <input type="file" onChange={handleFileUpload} className="sr-only" />
                  </label>
                </div>

                {/* Attached Files List */}
                <div className="space-y-2">
                  <h5 className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">
                    Attached Files ({selectedConcern.evidenceFiles?.length || 0})
                  </h5>
                  {(selectedConcern.evidenceFiles || []).length === 0 ? (
                    <p className="text-slate-400 italic">No files attached to this concern yet.</p>
                  ) : (
                    selectedConcern.evidenceFiles?.map((f) => (
                      <div key={f.id} className="flex items-center justify-between p-2.5 rounded border border-slate-200 bg-white">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-teal-700" />
                          <div>
                            <p className="font-bold text-slate-800">{f.name}</p>
                            <p className="text-[10px] text-slate-500">{f.size} · Uploaded {f.uploadedAt} by {f.uploadedBy}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toast.success(`Downloaded simulated copy of ${f.name}`)}
                          className="flex items-center gap-1 rounded bg-slate-100 hover:bg-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          <FileDown className="h-3 w-3" />
                          <span>Download</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {concernTab === "close" && (
              <div className="space-y-4 py-2 text-xs">
                {selectedConcern.status === "Closed" ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                      <CheckCircle className="h-5 w-5 text-emerald-600" />
                      <span>This concern is officially Closed</span>
                    </div>

                    <div className="space-y-1 text-slate-700">
                      <p><strong>Closed By:</strong> {selectedConcern.closureDetails?.closedBy || selectedConcern.caseOwner}</p>
                      <p><strong>Date Closed:</strong> {selectedConcern.closureDetails?.closedAt || selectedConcern.lastUpdated}</p>
                      <p><strong>Outcome Category:</strong> {selectedConcern.closureDetails?.outcomeCategory || "Resolved"}</p>
                    </div>

                    <div className="rounded bg-white p-3 border border-slate-200 text-slate-800">
                      <p className="font-bold text-slate-700 text-[10px] uppercase tracking-wider mb-1">
                        DSL Closure Rationale
                      </p>
                      <p className="leading-relaxed">
                        {selectedConcern.closureDetails?.rationale || "All required safeguarding actions completed."}
                      </p>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => handleReopenConcern(selectedConcern.id)}
                        className="rounded bg-slate-800 text-white px-4 py-1.5 font-bold hover:bg-slate-900"
                      >
                        Re-open Concern for Review
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-rose-900 font-bold text-sm">
                      <Lock className="h-4 w-4 text-rose-600" />
                      <span>Close Safeguarding Concern</span>
                    </div>
                    <p className="text-slate-600 text-[11px]">
                      Closing this file signifies that all multi-agency, parental, and pastoral actions have been completed, or an external statutory plan has taken primacy.
                    </p>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Resolution Outcome Category</label>
                      <select
                        value={closureOutcome}
                        onChange={(e) => setClosureOutcome(e.target.value)}
                        className="w-full rounded border border-slate-300 p-2 text-xs bg-white"
                      >
                        <option>Resolved with Internal Pastoral Support Plan</option>
                        <option>Multi-Agency / Early Help Active</option>
                        <option>Statutory Social Care Lead (Child in Need / CP Plan)</option>
                        <option>Resolved via Parental Engagement &amp; Agreement</option>
                        <option>Safeguarding Audit Completed - No Further Action Required</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        DSL Closure Rationale &amp; Actions Taken Summary
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Detail why it is safe to close this file, agreed ongoing monitoring, and confirmation that all records are complete..."
                        value={closureRationale}
                        onChange={(e) => setClosureRationale(e.target.value)}
                        className="w-full rounded border border-slate-300 p-2 text-xs bg-white"
                        required
                      />
                    </div>

                    <div className="flex justify-end pt-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConcernTab("details")}
                        className="rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCloseConcern(selectedConcern.id)}
                        className="rounded bg-rose-600 text-white px-4 py-1.5 font-bold hover:bg-rose-700"
                      >
                        Confirm Case Closure
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <DialogFooter className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setSelectedConcern(null)}
                className="rounded bg-[#008b99] px-4 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
              >
                Close Case Review
              </button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {/* Report A Concern Modal (Structured Context) */}
      <Dialog open={reportModalOpen} onOpenChange={setReportModalOpen}>
        <DialogContent className="max-w-2xl bg-white text-slate-800 font-sans max-h-[90vh] overflow-y-auto">
          <DialogHeader className="border-b border-slate-100 pb-3">
            <DialogTitle className="text-base font-bold text-[#008b99] flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-[#e53935]" />
              <span>Report a Safeguarding Concern (MyConcern Structured Form)</span>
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
                  {pupils.slice(0, 40).map((p) => (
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
                  {SAFEGUARDING_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-hidden"
                >
                  {SCHOOL_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">Date/Time of Incident</label>
                <input
                  type="text"
                  placeholder="e.g. 19/12/2026 13:15"
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">
                People Involved (Victim, Alleged Perpetrator, Witnesses, Staff)
              </label>
              <input
                type="text"
                placeholder="e.g. Bradley Adams (victim), Jordan Smith (Year 10), Sarah Jenkins (witness)"
                value={peopleInvolved}
                onChange={(e) => setPeopleInvolved(e.target.value)}
                className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Factual Account / Summary (Who, What, Where, When)
              </label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Record observable facts without speculative opinions..."
                className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Verbatim Disclosure / Pupil's Exact Words (Optional)
              </label>
              <textarea
                rows={2}
                value={exactWording}
                onChange={(e) => setExactWording(e.target.value)}
                placeholder="Record words exactly as spoken by the child in quotation marks..."
                className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#008b99] focus:outline-hidden"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="enableBodyMap"
                checked={enableBodyMap}
                onChange={(e) => setEnableBodyMap(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <label htmlFor="enableBodyMap" className="text-slate-700 font-medium">
                Observable physical marks, cuts, or bruises present (Enable Body Map)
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

      {/* Student Voice Online Statement Modal */}
      <Dialog open={studentModalOpen} onOpenChange={setStudentModalOpen}>
        <DialogContent className="max-w-xl bg-white text-slate-800 font-sans max-h-[90vh] overflow-y-auto">
          <DialogHeader className="border-b border-slate-100 pb-3">
            <DialogTitle className="text-base font-bold text-teal-800 flex items-center gap-2">
              <Heart className="h-5 w-5 text-rose-500" />
              <span>Tell Us What Happened (Student Confidential Report)</span>
            </DialogTitle>
            <p className="text-xs text-slate-500">
              Your message goes directly to our school Designated Safeguarding Leads. We are here to listen and keep you safe.
            </p>
          </DialogHeader>

          <form onSubmit={handleSubmitStudentReport} className="space-y-4 py-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Your Name</label>
                <input
                  type="text"
                  placeholder="Your full name..."
                  value={studentPupilName}
                  onChange={(e) => setStudentPupilName(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Your Form / Year Group</label>
                <input
                  type="text"
                  placeholder="e.g. 8B / Year 8"
                  value={studentTutorGroup}
                  onChange={(e) => setStudentTutorGroup(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">When did this happen?</label>
                <input
                  type="text"
                  placeholder="e.g. Lunchtime today / Yesterday"
                  value={studentWhen}
                  onChange={(e) => setStudentWhen(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Where did it happen?</label>
                <input
                  type="text"
                  placeholder="e.g. Playground / Outside school / On phone"
                  value={studentWhere}
                  onChange={(e) => setStudentWhere(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Who was involved or saw it?</label>
              <input
                type="text"
                placeholder="Names of students or people present..."
                value={studentWho}
                onChange={(e) => setStudentWho(e.target.value)}
                className="w-full rounded border border-slate-300 p-2 text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Please tell us what happened in your own words:
              </label>
              <textarea
                rows={4}
                placeholder="Take your time and describe what happened, what was said, or what has made you worried..."
                value={studentWhat}
                onChange={(e) => setStudentWhat(e.target.value)}
                className="w-full rounded border border-slate-300 p-2 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">How are you feeling right now?</label>
                <select
                  value={studentFeeling}
                  onChange={(e) => setStudentFeeling(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs"
                >
                  <option>Worried</option>
                  <option>Scared</option>
                  <option>Upset / Sad</option>
                  <option>Angry</option>
                  <option>Need to speak to someone right away</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Adult you would like to speak to</label>
                <select
                  value={studentStaffRequested}
                  onChange={(e) => setStudentStaffRequested(e.target.value)}
                  className="w-full rounded border border-slate-300 p-2 text-xs"
                >
                  <option>Pastoral Lead (Patrick Stewart)</option>
                  <option>Lead DSL (Tom Cruise)</option>
                  <option>Head of Year (Ian McKellen)</option>
                  <option>My Form Tutor</option>
                  <option>Any Safeguarding Staff Member</option>
                </select>
              </div>
            </div>

            <DialogFooter className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setStudentModalOpen(false)}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-teal-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
              >
                Submit My Statement
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
