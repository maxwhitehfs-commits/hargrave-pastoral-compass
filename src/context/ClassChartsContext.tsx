import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import type {
  BehaviourEvent,
  BehaviourType,
  DataFieldConfig,
  DataFieldKey,
  DeskSlot,
  IntelligenceAlert,
  IntelligenceRule,
  Pupil,
  PupilNote,
  SchoolClass,
  SeatingPreference,
} from "@/types/classcharts";
import {
  DEFAULT_BEHAVIOUR_TYPES,
  DEFAULT_DATA_FIELDS,
  DEFAULT_INTELLIGENCE_RULES,
  DEFAULT_PASTORAL_ROLE,
  DEFAULT_PASTORAL_STAFF,
  DEFAULT_SCHOOL_NAME,
} from "@/data/schoolDefaults";
import { buildDefaultSeatingGrid, generateSchoolData } from "@/data/schoolGenerator";

const STORAGE_KEY = "hargrave_classcharts_v1";

interface PupilMutation {
  posDelta?: number;
  negDelta?: number;
  seatingPref?: SeatingPreference;
  pinned?: boolean;
}

interface PersistedDelta {
  schoolName: string;
  staffName: string;
  addedEvents: BehaviourEvent[];
  addedNotes: PupilNote[];
  pupilMutations: Record<string, PupilMutation>;
  seatingOverrides: Record<string, DeskSlot[]>;
  behaviourTypes: BehaviourType[];
  dataFields: DataFieldConfig[];
  intelligenceRules: IntelligenceRule[];
  alerts: IntelligenceAlert[];
  redeemedByPupil: Record<string, string[]>;
}

const INITIAL_DELTA: PersistedDelta = {
  schoolName: DEFAULT_SCHOOL_NAME,
  staffName: DEFAULT_PASTORAL_STAFF,
  addedEvents: [],
  addedNotes: [],
  pupilMutations: {},
  seatingOverrides: {},
  behaviourTypes: DEFAULT_BEHAVIOUR_TYPES,
  dataFields: DEFAULT_DATA_FIELDS,
  intelligenceRules: DEFAULT_INTELLIGENCE_RULES,
  alerts: [
    {
      id: "alert-init-1",
      ruleId: "rule-monitoring",
      ruleName: "Pupils on behaviour monitoring",
      pupilId: "p-0541",
      summary: "Detention & negative threshold logged in 9Y3/Re — Pastoral Lead notified.",
      informedStaff: `${DEFAULT_PASTORAL_STAFF} (${DEFAULT_PASTORAL_ROLE})`,
      timestamp: new Date("2026-12-02T14:02:00Z").getTime(),
      read: false,
    },
  ],
  redeemedByPupil: {},
};

interface ClassChartsContextValue {
  schoolName: string;
  staffName: string;
  staffRole: string;
  pupils: Pupil[];
  pupilById: Map<string, Pupil>;
  classes: SchoolClass[];
  classById: Map<string, SchoolClass>;
  events: BehaviourEvent[];
  notes: PupilNote[];
  behaviourTypes: BehaviourType[];
  dataFields: DataFieldConfig[];
  intelligenceRules: IntelligenceRule[];
  alerts: IntelligenceAlert[];
  unreadAlertCount: number;
  monitoringPupilIds: Set<string>;
  redeemedByPupil: Record<string, string[]>;
  getSeatingGrid: (classId: string) => DeskSlot[];
  setSeatingGrid: (classId: string, slots: DeskSlot[]) => void;
  awardBehaviour: (params: {
    pupilIds: string[];
    behaviourId: string;
    classId?: string;
    comment?: string;
  }) => void;
  addNote: (pupilId: string, text: string, category: PupilNote["category"]) => void;
  updatePupilSeatMeta: (pupilId: string, patch: { seatingPref?: SeatingPreference; pinned?: boolean }) => void;
  toggleDataField: (key: DataFieldKey, column: "visible" | "flip") => void;
  addBehaviourType: (item: Omit<BehaviourType, "id">) => void;
  deleteBehaviourType: (id: string) => void;
  saveIntelligenceRule: (rule: IntelligenceRule) => void;
  deleteIntelligenceRule: (id: string) => void;
  markAllAlertsRead: () => void;
  redeemReward: (pupilId: string, rewardId: string, cost: number, rewardName: string) => void;
  updateSchoolSettings: (schoolName: string, staffName: string) => void;
}

const ClassChartsContext = createContext<ClassChartsContextValue | null>(null);

const GENERATED_BASE = generateSchoolData();

export function ClassChartsProvider({ children }: { children: ReactNode }) {
  const [delta, setDelta] = useState<PersistedDelta>(INITIAL_DELTA);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedDelta>;
        setDelta((prev) => ({
          ...prev,
          ...parsed,
          schoolName: parsed.schoolName || prev.schoolName,
          staffName: parsed.staffName || prev.staffName,
        }));
      }
    } catch {
      // Ignore malformed storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(delta));
    } catch {
      // Ignore quota errors
    }
  }, [delta, hydrated]);

  const pupils = useMemo(() => {
    return GENERATED_BASE.pupils.map((base) => {
      const m = delta.pupilMutations[base.id];
      if (!m) return base;
      const positivePoints = Math.max(0, base.positivePoints + (m.posDelta ?? 0));
      const negativePoints = Math.max(0, base.negativePoints + (m.negDelta ?? 0));
      const total = positivePoints + negativePoints;
      const newShort = total > 0 ? Math.round((positivePoints / total) * 100) : base.shortTermPct;
      return {
        ...base,
        positivePoints,
        negativePoints,
        shortTermPct: Math.max(0, Math.min(100, newShort)),
        seatingPref: m.seatingPref ?? base.seatingPref,
        pinned: m.pinned ?? base.pinned,
      };
    });
  }, [delta.pupilMutations]);

  const pupilById = useMemo(() => {
    const map = new Map<string, Pupil>();
    for (const p of pupils) map.set(p.id, p);
    return map;
  }, [pupils]);

  const classById = useMemo(() => {
    const map = new Map<string, SchoolClass>();
    for (const c of GENERATED_BASE.classes) map.set(c.id, c);
    return map;
  }, []);

  const events = useMemo(
    () => [...delta.addedEvents, ...GENERATED_BASE.initialEvents],
    [delta.addedEvents]
  );

  const notes = useMemo(
    () => [...delta.addedNotes, ...GENERATED_BASE.initialNotes],
    [delta.addedNotes]
  );

  const monitoringPupilIds = useMemo(
    () => new Set(GENERATED_BASE.monitoringPupilIds),
    []
  );

  const getSeatingGrid = useCallback(
    (classId: string): DeskSlot[] => {
      const override = delta.seatingOverrides[classId];
      if (override) return override;
      const cls = classById.get(classId);
      if (!cls) return [];
      return buildDefaultSeatingGrid(cls);
    },
    [classById, delta.seatingOverrides]
  );

  const setSeatingGrid = useCallback((classId: string, slots: DeskSlot[]) => {
    setDelta((prev) => ({
      ...prev,
      seatingOverrides: { ...prev.seatingOverrides, [classId]: slots },
    }));
  }, []);

  const awardBehaviour = useCallback(
    (params: { pupilIds: string[]; behaviourId: string; classId?: string; comment?: string }) => {
      const beh = delta.behaviourTypes.find((b) => b.id === params.behaviourId);
      if (!beh || params.pupilIds.length === 0) return;
      const now = Date.now();
      const newEvents: BehaviourEvent[] = [];
      const newAlerts: IntelligenceAlert[] = [];

      setDelta((prev) => {
        const nextMutations = { ...prev.pupilMutations };
        const allRecent = [...prev.addedEvents, ...GENERATED_BASE.initialEvents];

        for (const pid of params.pupilIds) {
          const pupil = pupilById.get(pid);
          if (!pupil) continue;
          const cls =
            (params.classId ? classById.get(params.classId) : undefined) ??
            classById.get(pupil.classIds[0] ?? "");
          const evt: BehaviourEvent = {
            id: `evt-${now}-${pid}`,
            pupilId: pid,
            classId: cls?.id ?? "pastoral",
            classCode: cls?.code ?? pupil.form,
            room: cls?.room ?? "Pastoral Office",
            teacher: prev.staffName,
            behaviourId: beh.id,
            behaviourLabel: beh.label,
            polarity: beh.polarity,
            points: beh.points,
            isDetention: Boolean(beh.triggersDetention),
            timestamp: now,
            ...(params.comment ? { comment: params.comment } : {}),
          };
          newEvents.push(evt);

          const prevM = nextMutations[pid] ?? {};
          let posDelta = prevM.posDelta ?? 0;
          let negDelta = prevM.negDelta ?? 0;
          if (beh.polarity === "positive") posDelta += Math.abs(beh.points);
          else negDelta += Math.abs(beh.points);

          // Evaluate active Intelligence Event rules
          for (const rule of prev.intelligenceRules) {
            if (!rule.active || rule.polarity !== beh.polarity) continue;
            if (rule.conditionType === "behaviour" && rule.conditionValue !== beh.label) continue;
            if (rule.conditionType === "year" && Number(rule.conditionValue) !== pupil.year) continue;
            if (rule.conditionType === "monitoring" && !monitoringPupilIds.has(pid)) continue;

            const windowMs =
              rule.withinValue * (rule.withinUnit === "weeks" ? 7 * 86_400_000 : 86_400_000);
            const recentCount =
              1 +
              allRecent.filter(
                (e) =>
                  e.pupilId === pid &&
                  e.polarity === rule.polarity &&
                  now - e.timestamp <= windowMs &&
                  (rule.conditionType !== "behaviour" || e.behaviourLabel === rule.conditionValue)
              ).length;

            if (recentCount >= rule.thresholdCount) {
              if (rule.actions.extraPoints < 0) negDelta += Math.abs(rule.actions.extraPoints);
              if (rule.actions.extraPoints > 0) posDelta += rule.actions.extraPoints;
              newAlerts.push({
                id: `alert-${now}-${rule.id}-${pid}`,
                ruleId: rule.id,
                ruleName: rule.name,
                pupilId: pid,
                summary: `${pupil.firstName} ${pupil.lastName} (${pupil.form}) triggered "${rule.name}" via ${beh.label} in ${evt.classCode}.`,
                informedStaff: rule.actions.informStaff,
                timestamp: now,
                read: false,
              });
            }
          }

          nextMutations[pid] = { ...prevM, posDelta, negDelta };
        }

        return {
          ...prev,
          addedEvents: [...newEvents, ...prev.addedEvents].slice(0, 400),
          pupilMutations: nextMutations,
          alerts: [...newAlerts, ...prev.alerts].slice(0, 50),
        };
      });

      const countText =
        params.pupilIds.length === 1
          ? `${pupilById.get(params.pupilIds[0]!)?.firstName ?? "Pupil"} ${pupilById.get(params.pupilIds[0]!)?.lastName ?? ""}`
          : `${params.pupilIds.length} pupils`;
      const sign = beh.points > 0 ? `+${beh.points}` : `${beh.points}`;
      toast(beh.triggersDetention ? `Detention logged for ${countText}` : `${beh.label} (${sign}) awarded to ${countText}`);
    },
    [classById, delta.behaviourTypes, monitoringPupilIds, pupilById]
  );

  const addNote = useCallback((pupilId: string, text: string, category: PupilNote["category"]) => {
    const clean = text.trim();
    if (!clean) return;
    setDelta((prev) => ({
      ...prev,
      addedNotes: [
        { id: `note-${Date.now()}`, pupilId, author: prev.staffName, category, text: clean, timestamp: Date.now() },
        ...prev.addedNotes,
      ],
    }));
    toast("Pastoral note saved");
  }, []);

  const updatePupilSeatMeta = useCallback(
    (pupilId: string, patch: { seatingPref?: SeatingPreference; pinned?: boolean }) => {
      setDelta((prev) => ({
        ...prev,
        pupilMutations: {
          ...prev.pupilMutations,
          [pupilId]: { ...prev.pupilMutations[pupilId], ...patch },
        },
      }));
    },
    []
  );

  const toggleDataField = useCallback((key: DataFieldKey, column: "visible" | "flip") => {
    setDelta((prev) => ({
      ...prev,
      dataFields: prev.dataFields.map((f) =>
        f.key === key ? { ...f, [column]: !f[column] } : f
      ),
    }));
  }, []);

  const addBehaviourType = useCallback((item: Omit<BehaviourType, "id">) => {
    setDelta((prev) => ({
      ...prev,
      behaviourTypes: [...prev.behaviourTypes, { ...item, id: `custom-${Date.now()}` }],
    }));
    toast(`Added "${item.label}" to school behaviour policy`);
  }, []);

  const deleteBehaviourType = useCallback((id: string) => {
    setDelta((prev) => ({
      ...prev,
      behaviourTypes: prev.behaviourTypes.filter((b) => b.id !== id),
    }));
  }, []);

  const saveIntelligenceRule = useCallback((rule: IntelligenceRule) => {
    setDelta((prev) => {
      const exists = prev.intelligenceRules.some((r) => r.id === rule.id);
      return {
        ...prev,
        intelligenceRules: exists
          ? prev.intelligenceRules.map((r) => (r.id === rule.id ? rule : r))
          : [rule, ...prev.intelligenceRules],
      };
    });
  }, []);

  const deleteIntelligenceRule = useCallback((id: string) => {
    setDelta((prev) => ({
      ...prev,
      intelligenceRules: prev.intelligenceRules.filter((r) => r.id !== id),
    }));
    toast("Intelligence event deleted");
  }, []);

  const markAllAlertsRead = useCallback(() => {
    setDelta((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) => ({ ...a, read: true })),
    }));
  }, []);

  const redeemReward = useCallback((pupilId: string, rewardId: string, cost: number, rewardName: string) => {
    setDelta((prev) => {
      const current = prev.redeemedByPupil[pupilId] ?? [];
      const prevM = prev.pupilMutations[pupilId] ?? {};
      return {
        ...prev,
        redeemedByPupil: { ...prev.redeemedByPupil, [pupilId]: [...current, rewardId] },
        pupilMutations: {
          ...prev.pupilMutations,
          [pupilId]: { ...prevM, posDelta: (prevM.posDelta ?? 0) - cost },
        },
      };
    });
    toast(`Redeemed "${rewardName}" (-${cost} pts)`);
  }, []);

  const updateSchoolSettings = useCallback((schoolName: string, staffName: string) => {
    const cleanSchool = schoolName.trim();
    const cleanStaff = staffName.trim();
    if (!cleanSchool || !cleanStaff) return;
    setDelta((prev) => ({ ...prev, schoolName: cleanSchool, staffName: cleanStaff }));
    toast("School settings updated");
  }, []);

  const unreadAlertCount = useMemo(
    () => delta.alerts.filter((a) => !a.read).length,
    [delta.alerts]
  );

  const value: ClassChartsContextValue = {
    schoolName: delta.schoolName,
    staffName: delta.staffName,
    staffRole: DEFAULT_PASTORAL_ROLE,
    pupils,
    pupilById,
    classes: GENERATED_BASE.classes,
    classById,
    events,
    notes,
    behaviourTypes: delta.behaviourTypes,
    dataFields: delta.dataFields,
    intelligenceRules: delta.intelligenceRules,
    alerts: delta.alerts,
    unreadAlertCount,
    monitoringPupilIds,
    redeemedByPupil: delta.redeemedByPupil,
    getSeatingGrid,
    setSeatingGrid,
    awardBehaviour,
    addNote,
    updatePupilSeatMeta,
    toggleDataField,
    addBehaviourType,
    deleteBehaviourType,
    saveIntelligenceRule,
    deleteIntelligenceRule,
    markAllAlertsRead,
    redeemReward,
    updateSchoolSettings,
  };

  return <ClassChartsContext.Provider value={value}>{children}</ClassChartsContext.Provider>;
}

export function useClassCharts() {
  const ctx = useContext(ClassChartsContext);
  if (!ctx) throw new Error("useClassCharts must be used within ClassChartsProvider");
  return ctx;
}