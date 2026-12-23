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
  BehaviourIconId,
  BehaviourType,
  ClassAssignment,
  CustomRole,
  DataFieldConfig,
  DataFieldKey,
  DeskSlot,
  FollowUpActionType,
  FollowUpRule,
  IntelligenceAlert,
  IntelligenceRule,
  Pupil,
  PupilNote,
  RolePermissionKey,
  RolePermissions,
  SchoolClass,
  SeatingPreference,
  StaffMember,
} from "@/types/classcharts";
import {
  DEFAULT_BEHAVIOUR_TYPES,
  DEFAULT_DATA_FIELDS,
  DEFAULT_INTELLIGENCE_RULES,
  DEFAULT_SCHOOL_NAME,
} from "@/data/schoolDefaults";
import { buildDefaultSeatingGrid, generateSchoolData } from "@/data/schoolGenerator";
import { evaluateFollowUpRules, formatStaffFullName } from "@/lib/followUpRules";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";

const STORAGE_KEY = "hargrave_classcharts_v1";
const GENERATED_BASE = generateSchoolData();

interface PupilMutation {
  posDelta?: number;
  negDelta?: number;
  seatingPref?: SeatingPreference;
  pinned?: boolean;
}

interface PersistedDelta {
  pupilMutations: Record<string, PupilMutation>;
  seatingOverrides: Record<string, DeskSlot[]>;
  dataFields: DataFieldConfig[];
  redeemedByPupil: Record<string, string[]>;
  /** Maps "pupilId::subjectCode" (or "pupilId::shared") -> target classId */
  classMoves: Record<string, string>;
}

const INITIAL_DELTA: PersistedDelta = {
  pupilMutations: {},
  seatingOverrides: {},
  dataFields: DEFAULT_DATA_FIELDS,
  redeemedByPupil: {},
  classMoves: {},
};

export type RoleInput = Omit<CustomRole, "id" | "slug" | "isSystem"> & { id?: string };
export type StaffInput = Omit<StaffMember, "id" | "userId" | "isGenerated"> & { id?: string };
export type FollowUpRuleInput = Omit<FollowUpRule, "id"> & { id?: string };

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
  roles: CustomRole[];
  staff: StaffMember[];
  classAssignments: ClassAssignment[];
  followUpRules: FollowUpRule[];
  myClassIds: string[];
  dataLoading: boolean;
  can: (permission: RolePermissionKey) => boolean;
  getSeatingGrid: (classId: string) => DeskSlot[];
  setSeatingGrid: (classId: string, slots: DeskSlot[]) => void;
  movePupilClass: (
    pupilId: string,
    fromClassId: string,
    toClassId: string,
  ) => { movedClasses: SchoolClass[]; isSharedMove: boolean };
  awardBehaviour: (params: {
    pupilIds: string[];
    behaviourId: string;
    classId?: string;
    comment?: string;
  }) => Promise<void>;
  addNote: (pupilId: string, text: string, category: PupilNote["category"]) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;
  updatePupilSeatMeta: (pupilId: string, patch: { seatingPref?: SeatingPreference; pinned?: boolean }) => void;
  toggleDataField: (key: DataFieldKey, column: "visible" | "flip") => void;
  addBehaviourType: (item: Omit<BehaviourType, "id">) => Promise<void>;
  deleteBehaviourType: (id: string) => Promise<void>;
  saveIntelligenceRule: (rule: IntelligenceRule) => Promise<void>;
  deleteIntelligenceRule: (id: string) => Promise<void>;
  markAllAlertsRead: () => void;
  redeemReward: (pupilId: string, rewardId: string, cost: number, rewardName: string) => void;
  updateSchoolSettings: (schoolName: string) => Promise<void>;
  saveRole: (role: RoleInput) => Promise<void>;
  deleteRole: (id: string) => Promise<void>;
  saveStaff: (staff: StaffInput) => Promise<void>;
  deleteStaff: (id: string) => Promise<void>;
  setStaffClasses: (staffId: string, classIds: string[]) => Promise<void>;
  saveFollowUpRule: (rule: FollowUpRuleInput) => Promise<void>;
  deleteFollowUpRule: (id: string) => Promise<void>;
}

const ClassChartsContext = createContext<ClassChartsContextValue | null>(null);

function parsePermissions(value: unknown): RolePermissions {
  const input = value && typeof value === "object" ? (value as Partial<RolePermissions>) : {};
  return {
    view_all_classes: input.view_all_classes === true,
    view_analytics: input.view_analytics === true,
    manage_policy: input.manage_policy === true,
    manage_staff: input.manage_staff === true,
    manage_rules: input.manage_rules === true,
    view_safeguarding: input.view_safeguarding === true,
  };
}

function parseIntelligenceActions(value: unknown): IntelligenceRule["actions"] {
  const input = value && typeof value === "object" ? (value as Partial<IntelligenceRule["actions"]>) : {};
  return {
    displayInFeed: input.displayInFeed !== false,
    informStaff: typeof input.informStaff === "string" ? input.informStaff : "Pastoral Lead",
    giveDetention: input.giveDetention === true,
    extraPoints: typeof input.extraPoints === "number" ? input.extraPoints : 0,
  };
}

export function ClassChartsProvider({ children }: { children: ReactNode }) {
  const { currentStaff, assignedClassIds, hasPermission, refreshStaff } = useAuth();
  const [delta, setDelta] = useState<PersistedDelta>(INITIAL_DELTA);
  const [hydrated, setHydrated] = useState(false);
  const [schoolName, setSchoolName] = useState(DEFAULT_SCHOOL_NAME);
  const [sharedEvents, setSharedEvents] = useState<BehaviourEvent[]>([]);
  const [sharedNotes, setSharedNotes] = useState<PupilNote[]>([]);
  const [hiddenEventIds, setHiddenEventIds] = useState<Set<string>>(() => new Set());
  const [sharedBehaviourTypes, setSharedBehaviourTypes] = useState<BehaviourType[]>([]);
  const [sharedIntelligenceRules, setSharedIntelligenceRules] = useState<IntelligenceRule[]>([]);
  const [alerts, setAlerts] = useState<IntelligenceAlert[]>([]);
  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [classAssignments, setClassAssignments] = useState<ClassAssignment[]>([]);
  const [followUpRules, setFollowUpRules] = useState<FollowUpRule[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const reloadSharedData = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedDelta>;
        setDelta((previous) => ({
          ...previous,
          pupilMutations: parsed.pupilMutations ?? previous.pupilMutations,
          seatingOverrides: parsed.seatingOverrides ?? previous.seatingOverrides,
          dataFields: parsed.dataFields ?? previous.dataFields,
          redeemedByPupil: parsed.redeemedByPupil ?? previous.redeemedByPupil,
          classMoves: parsed.classMoves ?? previous.classMoves,
        }));
      }
    } catch {
      // Ignore malformed browser preferences.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(delta));
    } catch {
      // Seating preferences remain usable if browser storage is unavailable.
    }
  }, [delta, hydrated]);

  useEffect(() => {
    if (!currentStaff) {
      setSharedEvents([]);
      setSharedNotes([]);
      setAlerts([]);
      setRoles([]);
      setStaff([]);
      setClassAssignments([]);
      setFollowUpRules([]);
      setDataLoading(false);
      return;
    }

    let active = true;
    setDataLoading(true);
    const load = async () => {
      const results = await Promise.all([
        supabase.from("school_settings").select("school_name").eq("id", 1).maybeSingle(),
        supabase.from("behaviour_events").select("*").order("created_at", { ascending: false }).limit(1000),
        supabase.from("pupil_notes").select("*").order("created_at", { ascending: false }).limit(1000),
        supabase.from("behaviour_types").select("*").order("sort_order"),
        supabase.from("intelligence_rules").select("*"),
        supabase.from("intelligence_alerts").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("custom_roles").select("*").order("name"),
        supabase.from("staff").select("*").order("name"),
        supabase.from("class_assignments").select("*"),
        supabase.from("follow_up_rules").select("*").order("created_at", { ascending: false }),
      ]);
      const firstError = results.find((result) => result.error)?.error;
      if (firstError) throw firstError;
      if (!active) return;

      const [settings, eventRows, noteRows, behaviourRows, intelligenceRows, alertRows, roleRows, staffRows, assignmentRows, followUpRows] = results;
      setSchoolName(settings.data?.school_name ?? DEFAULT_SCHOOL_NAME);
      setSharedEvents((eventRows.data ?? []).map((row) => ({
        id: row.id,
        pupilId: row.pupil_id,
        classId: row.class_id,
        classCode: row.class_code,
        room: row.room,
        teacher: row.teacher_name,
        behaviourId: row.behaviour_id,
        behaviourLabel: row.behaviour_label,
        polarity: row.points === 0 ? "neutral" : row.polarity === "positive" ? "positive" : "negative",
        points: row.points,
        isDetention: row.is_detention,
        timestamp: new Date(row.created_at).getTime(),
        ...(row.note ? { comment: row.note } : {}),
        ...(row.auto_rule_name ? { autoRuleName: row.auto_rule_name } : {}),
      })));
      setSharedNotes((noteRows.data ?? []).map((row) => ({
        id: row.id,
        pupilId: row.pupil_id,
        author: row.author_name,
        category: row.category as PupilNote["category"],
        text: row.text,
        timestamp: new Date(row.created_at).getTime(),
      })));
      setSharedBehaviourTypes((behaviourRows.data ?? []).map((row) => ({
        id: row.id,
        label: row.label,
        polarity: row.points === 0 ? "neutral" : row.polarity === "positive" ? "positive" : "negative",
        points: row.points,
        icon: row.icon as BehaviourIconId,
        triggersDetention: row.triggers_detention,
      })));
      setSharedIntelligenceRules((intelligenceRows.data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        active: row.active,
        thresholdCount: row.threshold_count,
        polarity: row.polarity === "positive" ? "positive" : "negative",
        withinValue: row.within_value,
        withinUnit: row.within_unit === "weeks" ? "weeks" : "days",
        conditionType: row.condition_type as IntelligenceRule["conditionType"],
        conditionValue: row.condition_value,
        actions: parseIntelligenceActions(row.actions),
      })));
      setAlerts((alertRows.data ?? []).map((row) => ({
        id: row.id,
        ruleId: row.rule_id,
        ruleName: row.rule_name,
        pupilId: row.pupil_id,
        summary: row.summary,
        informedStaff: row.informed_staff,
        timestamp: new Date(row.created_at).getTime(),
        read: row.read,
      })));
      setRoles((roleRows.data ?? []).map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        permissions: parsePermissions(row.permissions),
        isSystem: row.is_system,
      })));
      setStaff((staffRows.data ?? []).map((row) => ({
        id: row.id,
        title: row.title,
        name: row.name,
        email: row.email,
        roleId: row.role_id,
        userId: row.user_id,
        isGenerated: row.is_generated,
      })));
      setClassAssignments((assignmentRows.data ?? []).map((row) => ({ id: row.id, staffId: row.staff_id, classId: row.class_id })));
      setFollowUpRules((followUpRows.data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        active: row.active,
        triggerBehaviourId: row.trigger_behaviour_id,
        thresholdCount: row.threshold_count,
        withinDays: row.within_days,
        actionType: row.action_type as FollowUpActionType,
        actionBehaviourId: row.action_behaviour_id,
        actionPoints: row.action_points,
        actionLabel: row.action_label,
        notifyStaffId: row.notify_staff_id,
      })));
      setDataLoading(false);
    };

    void load().catch((error: unknown) => {
      if (!active) return;
      console.error("Unable to load shared school data", error);
      setDataLoading(false);
      toast.error("Some shared school information could not be loaded. Please refresh and try again.");
    });
    return () => { active = false; };
  }, [currentStaff, reloadKey]);

  const behaviourTypes = sharedBehaviourTypes.length > 0 ? sharedBehaviourTypes : DEFAULT_BEHAVIOUR_TYPES;
  const intelligenceRules = sharedIntelligenceRules.length > 0 ? sharedIntelligenceRules : DEFAULT_INTELLIGENCE_RULES;
  const behaviourTypesById = useMemo(() => new Map(behaviourTypes.map((item) => [item.id, item])), [behaviourTypes]);
  const staffById = useMemo(() => new Map(staff.map((item) => [item.id, item])), [staff]);

  // Apply persisted pupil class/set moves on top of the generated school rosters
  const classes = useMemo(() => {
    const assignmentByClass = new Map<string, string>();
    for (const assignment of classAssignments) {
      if (!assignmentByClass.has(assignment.classId)) assignmentByClass.set(assignment.classId, assignment.staffId);
    }

    const baseClasses = GENERATED_BASE.classes.map((schoolClass) => {
      const staffId = assignmentByClass.get(schoolClass.id);
      const assignedStaff = staffId ? staffById.get(staffId) : undefined;
      return {
        ...schoolClass,
        pupilIds: [...schoolClass.pupilIds],
        ...(assignedStaff ? { teacher: formatStaffFullName(assignedStaff) } : {}),
      };
    });

    const moveEntries = Object.entries(delta.classMoves);
    if (moveEntries.length === 0) return baseClasses;

    const byId = new Map(baseClasses.map((c) => [c.id, c]));
    for (const [moveKey, targetClassId] of moveEntries) {
      const [pupilId, subjectCode] = moveKey.split("::");
      if (!pupilId || !subjectCode) continue;
      const target = byId.get(targetClassId);
      if (!target) continue;

      // Remove pupil from any other class of the same subjectCode & year
      for (const cls of baseClasses) {
        if (cls.year === target.year && cls.subjectCode === subjectCode && cls.id !== target.id) {
          const idx = cls.pupilIds.indexOf(pupilId);
          if (idx !== -1) cls.pupilIds.splice(idx, 1);
        }
      }
      if (!target.pupilIds.includes(pupilId)) {
        target.pupilIds.push(pupilId);
      }
    }

    return baseClasses;
  }, [classAssignments, delta.classMoves, staffById]);

  const classById = useMemo(() => new Map(classes.map((schoolClass) => [schoolClass.id, schoolClass])), [classes]);

  const pupils = useMemo(() => {
    const eventTotals = new Map<string, { positive: number; negative: number }>();
    for (const event of sharedEvents) {
      const totals = eventTotals.get(event.pupilId) ?? { positive: 0, negative: 0 };
      if (event.polarity === "positive") totals.positive += Math.abs(event.points);
      else if (event.polarity === "negative") totals.negative += Math.abs(event.points);
      eventTotals.set(event.pupilId, totals);
    }

    const pupilClassIds = new Map<string, string[]>();
    for (const cls of classes) {
      for (const pid of cls.pupilIds) {
        const list = pupilClassIds.get(pid);
        if (list) list.push(cls.id);
        else pupilClassIds.set(pid, [cls.id]);
      }
    }

    return GENERATED_BASE.pupils.map((base) => {
      const mutation = delta.pupilMutations[base.id];
      const totals = eventTotals.get(base.id) ?? { positive: 0, negative: 0 };
      const positivePoints = Math.max(0, base.positivePoints + totals.positive + (mutation?.posDelta ?? 0));
      const negativePoints = Math.max(0, base.negativePoints + totals.negative + (mutation?.negDelta ?? 0));
      const total = positivePoints + negativePoints;
      const newShort = total > 0 ? Math.round((positivePoints / total) * 100) : base.shortTermPct;
      return {
        ...base,
        classIds: pupilClassIds.get(base.id) ?? base.classIds,
        positivePoints,
        negativePoints,
        shortTermPct: Math.max(0, Math.min(100, newShort)),
        seatingPref: mutation?.seatingPref ?? base.seatingPref,
        pinned: mutation?.pinned ?? base.pinned,
      };
    });
  }, [classes, delta.pupilMutations, sharedEvents]);

  const pupilById = useMemo(() => new Map(pupils.map((pupil) => [pupil.id, pupil])), [pupils]);
  const events = useMemo(
    () => [...sharedEvents, ...GENERATED_BASE.initialEvents]
      .filter((e) => !hiddenEventIds.has(e.id))
      .sort((a, b) => b.timestamp - a.timestamp),
    [sharedEvents, hiddenEventIds],
  );
  const notes = useMemo(
    () => [...sharedNotes, ...GENERATED_BASE.initialNotes].sort((a, b) => b.timestamp - a.timestamp),
    [sharedNotes],
  );
  const monitoringPupilIds = useMemo(() => new Set(GENERATED_BASE.monitoringPupilIds), []);
  const staffName = currentStaff ? `${currentStaff.title} ${currentStaff.displayName}`.trim() : "Staff Member";
  const staffRole = currentStaff?.role?.name ?? "Staff";

  const getSeatingGrid = useCallback((classId: string): DeskSlot[] => {
    const override = delta.seatingOverrides[classId];
    if (override) return override;
    const schoolClass = classById.get(classId);
    return schoolClass ? buildDefaultSeatingGrid(schoolClass) : [];
  }, [classById, delta.seatingOverrides]);

  const setSeatingGrid = useCallback((classId: string, slots: DeskSlot[]) => {
    setDelta((previous) => ({ ...previous, seatingOverrides: { ...previous.seatingOverrides, [classId]: slots } }));
  }, []);

  const movePupilClass = useCallback(
    (pupilId: string, fromClassId: string, toClassId: string) => {
      const fromCls = classById.get(fromClassId);
      const toCls = classById.get(toClassId);
      if (!fromCls || !toCls || fromCls.id === toCls.id) {
        return { movedClasses: [], isSharedMove: false };
      }

      const pupil = pupilById.get(pupilId);
      const pupilName = pupil ? `${pupil.firstName} ${pupil.lastName}` : "Pupil";

      // If this subject belongs to the shared set group (Humanities, CS, French, Welsh),
      // move the pupil to the matching band & set across ALL shared subjects together.
      if (fromCls.sharedSetGroup && toCls.band && toCls.setNumber) {
        const linkedTargets = classes.filter(
          (c) =>
            c.year === toCls.year &&
            c.sharedSetGroup === fromCls.sharedSetGroup &&
            c.band === toCls.band &&
            c.setNumber === toCls.setNumber,
        );
        const oldLinkedIds = new Set(
          classes
            .filter(
              (c) =>
                c.year === fromCls.year &&
                c.sharedSetGroup === fromCls.sharedSetGroup &&
                c.id !== toCls.id,
            )
            .map((c) => c.id),
        );

        setDelta((previous) => {
          const nextMoves = { ...previous.classMoves };
          for (const target of linkedTargets) {
            if (target.subjectCode) {
              nextMoves[`${pupilId}::${target.subjectCode}`] = target.id;
            }
          }
          // Clean up any saved seating overrides for the old linked classes
          const nextSeating = { ...previous.seatingOverrides };
          for (const oldId of oldLinkedIds) {
            const grid = nextSeating[oldId];
            if (grid) {
              nextSeating[oldId] = grid.map((slot) =>
                slot.kind === "pupil" && slot.pupilId === pupilId ? { kind: "empty" } : slot,
              );
            }
          }
          return { ...previous, classMoves: nextMoves, seatingOverrides: nextSeating };
        });

        toast.success(
          `Moved ${pupilName} to ${toCls.year}${toCls.band}${toCls.setNumber} across all shared subjects (${linkedTargets.map((t) => t.subjectCode).join(", ")}).`,
        );
        return { movedClasses: linkedTargets, isSharedMove: true };
      }

      // Independent subject move
      setDelta((previous) => {
        const nextMoves = { ...previous.classMoves };
        if (toCls.subjectCode) {
          nextMoves[`${pupilId}::${toCls.subjectCode}`] = toCls.id;
        }
        const nextSeating = { ...previous.seatingOverrides };
        const oldGrid = nextSeating[fromCls.id];
        if (oldGrid) {
          nextSeating[fromCls.id] = oldGrid.map((slot) =>
            slot.kind === "pupil" && slot.pupilId === pupilId ? { kind: "empty" } : slot,
          );
        }
        return { ...previous, classMoves: nextMoves, seatingOverrides: nextSeating };
      });

      toast.success(`Moved ${pupilName} from ${fromCls.code} to ${toCls.code}.`);
      return { movedClasses: [toCls], isSharedMove: false };
    },
    [classById, classes, pupilById],
  );

  const awardBehaviour = useCallback(async (params: { pupilIds: string[]; behaviourId: string; classId?: string; comment?: string }) => {
    const behaviour = behaviourTypesById.get(params.behaviourId);
    if (!behaviour || params.pupilIds.length === 0 || !currentStaff) return;
    const now = Date.now();
    const newEvents: BehaviourEvent[] = [];
    const newAlerts: IntelligenceAlert[] = [];

    for (const pupilId of params.pupilIds) {
      const pupil = pupilById.get(pupilId);
      if (!pupil) continue;
      const schoolClass = (params.classId ? classById.get(params.classId) : undefined) ?? classById.get(pupil.classIds[0] ?? "");
      const classInfo = {
        id: schoolClass?.id ?? "pastoral",
        code: schoolClass?.code ?? pupil.form,
        room: schoolClass?.room ?? "Pastoral Office",
      };
      const primaryEvent: BehaviourEvent = {
        id: crypto.randomUUID(),
        pupilId,
        classId: classInfo.id,
        room: classInfo.room,
        classCode: classInfo.code,
        teacher: staffName,
        behaviourId: behaviour.id,
        behaviourLabel: behaviour.label,
        polarity: behaviour.polarity,
        points: behaviour.points,
        isDetention: Boolean(behaviour.triggersDetention),
        timestamp: now,
        ...(params.comment?.trim() ? { comment: params.comment.trim() } : {}),
      };
      newEvents.push(primaryEvent);

      const followUp = evaluateFollowUpRules({
        awardedBehaviour: behaviour,
        pupil,
        classInfo,
        existingEvents: events,
        rules: followUpRules,
        behaviourTypesById,
        staffById,
        now,
      });
      newEvents.push(...followUp.events.map((event) => ({ ...event, id: crypto.randomUUID() })));
      newAlerts.push(...followUp.alerts.map((alert) => ({ ...alert, id: crypto.randomUUID() })));

      for (const rule of intelligenceRules) {
        if (!rule.active || rule.polarity !== behaviour.polarity) continue;
        if (rule.conditionType === "behaviour" && rule.conditionValue !== behaviour.label) continue;
        if (rule.conditionType === "year" && Number(rule.conditionValue) !== pupil.year) continue;
        if (rule.conditionType === "monitoring" && !monitoringPupilIds.has(pupilId)) continue;
        const windowMs = rule.withinValue * (rule.withinUnit === "weeks" ? 7 * 86_400_000 : 86_400_000);
        const recentCount = 1 + events.filter((event) =>
          event.pupilId === pupilId &&
          event.polarity === rule.polarity &&
          now - event.timestamp >= 0 &&
          now - event.timestamp <= windowMs &&
          (rule.conditionType !== "behaviour" || event.behaviourLabel === rule.conditionValue)
        ).length;
        if (recentCount < rule.thresholdCount) continue;

        newAlerts.push({
          id: crypto.randomUUID(),
          ruleId: rule.id,
          ruleName: rule.name,
          pupilId,
          summary: `${pupil.firstName} ${pupil.lastName} (${pupil.form}) triggered "${rule.name}" via ${behaviour.label} in ${classInfo.code}.`,
          informedStaff: rule.actions.informStaff,
          timestamp: now + 2,
          read: false,
        });
        if (rule.actions.extraPoints !== 0) {
          const points = rule.actions.extraPoints;
          newEvents.push({
            id: crypto.randomUUID(),
            pupilId,
            classId: classInfo.id,
            room: classInfo.room,
            classCode: classInfo.code,
            teacher: `Automatic (${rule.name})`,
            behaviourId: `intelligence-${rule.id}`,
            behaviourLabel: `Intelligence: ${rule.name}`,
            polarity: points > 0 ? "positive" : "negative",
            points,
            isDetention: false,
            timestamp: now + 2,
            autoRuleName: rule.name,
          });
        }
        if (rule.actions.giveDetention) {
          newEvents.push({
            id: crypto.randomUUID(),
            pupilId,
            classId: classInfo.id,
            room: classInfo.room,
            classCode: classInfo.code,
            teacher: `Automatic (${rule.name})`,
            behaviourId: "neg-detention",
            behaviourLabel: "Detention",
            polarity: "negative",
            points: -1,
            isDetention: true,
            timestamp: now + 3,
            autoRuleName: rule.name,
          });
        }
      }
    }

    try {
      const { error } = await supabase.from("behaviour_events").insert(newEvents.map((event) => ({
        id: event.id,
        pupil_id: event.pupilId,
        class_id: event.classId,
        class_code: event.classCode,
        room: event.room,
        teacher_name: event.teacher,
        teacher_user_id: currentStaff.userId,
        behaviour_id: event.behaviourId,
        behaviour_label: event.behaviourLabel,
        polarity: event.polarity === "neutral" ? "positive" : event.polarity,
        points: event.points,
        is_detention: event.isDetention,
        note: event.comment ?? null,
        auto_rule_name: event.autoRuleName ?? null,
        created_at: new Date(event.timestamp).toISOString(),
      })));
      if (error) throw error;
      setSharedEvents((previous) => [...newEvents, ...previous]);

      if (newAlerts.length > 0) {
        const { error: alertError } = await supabase.from("intelligence_alerts").insert(newAlerts.map((alert) => ({
          id: alert.id,
          rule_id: alert.ruleId,
          rule_name: alert.ruleName,
          pupil_id: alert.pupilId,
          summary: alert.summary,
          informed_staff: alert.informedStaff,
          read: false,
          created_at: new Date(alert.timestamp).toISOString(),
        })));
        if (alertError) throw alertError;
        setAlerts((previous) => [...newAlerts, ...previous]);
      }

      const pupilLabel = params.pupilIds.length === 1
        ? `${pupilById.get(params.pupilIds[0]!)?.firstName ?? "Pupil"} ${pupilById.get(params.pupilIds[0]!)?.lastName ?? ""}`
        : `${params.pupilIds.length} pupils`;
      const automaticCount = newEvents.length - params.pupilIds.length;
      toast.success(`${behaviour.label} recorded for ${pupilLabel}${automaticCount > 0 ? ` · ${automaticCount} automatic follow-up${automaticCount === 1 ? "" : "s"}` : ""}`);
    } catch (error) {
      console.error("Unable to record behaviour", error);
      toast.error(error instanceof Error ? error.message : "The behaviour could not be saved. Please try again.");
      throw error;
    }
  }, [behaviourTypesById, classById, currentStaff, events, followUpRules, intelligenceRules, monitoringPupilIds, pupilById, staffById, staffName]);

  const addNote = useCallback(async (pupilId: string, text: string, category: PupilNote["category"]) => {
    const clean = text.trim();
    if (!clean || !currentStaff) return;
    const note: PupilNote = { id: crypto.randomUUID(), pupilId, author: staffName, category, text: clean, timestamp: Date.now() };
    const { error } = await supabase.from("pupil_notes").insert({
      id: note.id,
      pupil_id: pupilId,
      author_name: staffName,
      author_user_id: currentStaff.userId,
      category,
      text: clean,
      created_at: new Date(note.timestamp).toISOString(),
    });
    if (error) {
      toast.error(error.message);
      throw error;
    }
    setSharedNotes((previous) => [note, ...previous]);
    toast.success("Pastoral note saved");
  }, [currentStaff, staffName]);

  const deleteEvent = useCallback(async (eventId: string) => {
    const isShared = sharedEvents.some((e) => e.id === eventId);
    if (isShared) {
      const { error } = await supabase.from("behaviour_events").delete().eq("id", eventId);
      if (error) {
        toast.error(error.message);
        throw error;
      }
      setSharedEvents((previous) => previous.filter((e) => e.id !== eventId));
    } else {
      setHiddenEventIds((previous) => new Set(previous).add(eventId));
    }
    toast.success("Behaviour removed");
  }, [sharedEvents]);

  const updatePupilSeatMeta = useCallback((pupilId: string, patch: { seatingPref?: SeatingPreference; pinned?: boolean }) => {
    setDelta((previous) => ({
      ...previous,
      pupilMutations: { ...previous.pupilMutations, [pupilId]: { ...previous.pupilMutations[pupilId], ...patch } },
    }));
  }, []);

  const toggleDataField = useCallback((key: DataFieldKey, column: "visible" | "flip") => {
    setDelta((previous) => ({
      ...previous,
      dataFields: previous.dataFields.map((field) => field.key === key ? { ...field, [column]: !field[column] } : field),
    }));
  }, []);

  const addBehaviourType = useCallback(async (item: Omit<BehaviourType, "id">) => {
    const newItem: BehaviourType = { ...item, id: `custom-${crypto.randomUUID()}` };
    const { error } = await supabase.from("behaviour_types").insert({
      id: newItem.id,
      label: newItem.label,
      polarity: newItem.polarity === "neutral" ? "positive" : newItem.polarity,
      points: newItem.points,
      icon: newItem.icon,
      triggers_detention: Boolean(newItem.triggersDetention),
      sort_order: sharedBehaviourTypes.length + 1,
    });
    if (error) { toast.error(error.message); throw error; }
    setSharedBehaviourTypes((previous) => [...previous, newItem]);
    toast.success(`Added "${item.label}" to the behaviour policy`);
  }, [sharedBehaviourTypes.length]);

  const deleteBehaviourType = useCallback(async (id: string) => {
    const { error } = await supabase.from("behaviour_types").delete().eq("id", id);
    if (error) { toast.error(error.message); throw error; }
    setSharedBehaviourTypes((previous) => previous.filter((item) => item.id !== id));
    toast.success("Behaviour type removed");
  }, []);

  const saveIntelligenceRule = useCallback(async (rule: IntelligenceRule) => {
    const values = {
      name: rule.name,
      active: rule.active,
      threshold_count: rule.thresholdCount,
      polarity: rule.polarity,
      within_value: rule.withinValue,
      within_unit: rule.withinUnit,
      condition_type: rule.conditionType,
      condition_value: rule.conditionValue,
      actions: rule.actions,
    };
    const { error } = await supabase.from("intelligence_rules").upsert({ id: rule.id, ...values });
    if (error) { toast.error(error.message); throw error; }
    setSharedIntelligenceRules((previous) => {
      const exists = previous.some((item) => item.id === rule.id);
      return exists ? previous.map((item) => item.id === rule.id ? rule : item) : [rule, ...previous];
    });
    toast.success("Intelligence event saved");
  }, []);

  const deleteIntelligenceRule = useCallback(async (id: string) => {
    const { error } = await supabase.from("intelligence_rules").delete().eq("id", id);
    if (error) { toast.error(error.message); throw error; }
    setSharedIntelligenceRules((previous) => previous.filter((rule) => rule.id !== id));
    toast.success("Intelligence event deleted");
  }, []);

  const markAllAlertsRead = useCallback(() => {
    const unreadIds = alerts.filter((alert) => !alert.read).map((alert) => alert.id);
    if (unreadIds.length === 0) return;
    setAlerts((previous) => previous.map((alert) => ({ ...alert, read: true })));
    void supabase.from("intelligence_alerts").update({ read: true }).in("id", unreadIds).then(({ error }) => {
      if (error) toast.error(error.message);
    });
  }, [alerts]);

  const redeemReward = useCallback((pupilId: string, rewardId: string, cost: number, rewardName: string) => {
    setDelta((previous) => {
      const current = previous.redeemedByPupil[pupilId] ?? [];
      const mutation = previous.pupilMutations[pupilId] ?? {};
      return {
        ...previous,
        redeemedByPupil: { ...previous.redeemedByPupil, [pupilId]: [...current, rewardId] },
        pupilMutations: { ...previous.pupilMutations, [pupilId]: { ...mutation, posDelta: (mutation.posDelta ?? 0) - cost } },
      };
    });
    toast.success(`Redeemed "${rewardName}" (-${cost} pts)`);
  }, []);

  const updateSchoolSettings = useCallback(async (nextSchoolName: string) => {
    const clean = nextSchoolName.trim();
    if (!clean) return;
    const { error } = await supabase.from("school_settings").update({ school_name: clean, updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) { toast.error(error.message); throw error; }
    setSchoolName(clean);
    toast.success("School settings updated");
  }, []);

  const saveRole = useCallback(async (role: RoleInput) => {
    const values = { name: role.name.trim(), permissions: role.permissions };
    const { error } = role.id
      ? await supabase.from("custom_roles").update(values).eq("id", role.id)
      : await supabase.from("custom_roles").insert({ ...values, slug: null, is_system: false });
    if (error) { toast.error(error.message); throw error; }
    reloadSharedData();
    await refreshStaff();
    toast.success("Role saved");
  }, [refreshStaff, reloadSharedData]);

  const deleteRole = useCallback(async (id: string) => {
    const { error } = await supabase.from("custom_roles").delete().eq("id", id);
    if (error) { toast.error(error.message); throw error; }
    reloadSharedData();
    toast.success("Role deleted");
  }, [reloadSharedData]);

  const saveStaff = useCallback(async (member: StaffInput) => {
    const values = {
      title: member.title.trim(),
      name: member.name.trim(),
      email: member.email?.trim().toLowerCase() || null,
      role_id: member.roleId,
    };
    const { error } = member.id
      ? await supabase.from("staff").update(values).eq("id", member.id)
      : await supabase.from("staff").insert({ ...values, is_generated: false });
    if (error) { toast.error(error.message); throw error; }
    reloadSharedData();
    await refreshStaff();
    toast.success("Staff member saved");
  }, [refreshStaff, reloadSharedData]);

  const deleteStaff = useCallback(async (id: string) => {
    if (currentStaff?.staffId === id) throw new Error("You cannot remove your own staff record while signed in.");
    const { error } = await supabase.from("staff").delete().eq("id", id);
    if (error) { toast.error(error.message); throw error; }
    reloadSharedData();
    toast.success("Staff member removed");
  }, [currentStaff?.staffId, reloadSharedData]);

  const setStaffClasses = useCallback(async (staffId: string, classIds: string[]) => {
    const { error: deleteError } = await supabase.from("class_assignments").delete().eq("staff_id", staffId);
    if (deleteError) { toast.error(deleteError.message); throw deleteError; }
    if (classIds.length > 0) {
      const uniqueIds = Array.from(new Set(classIds));
      const { error } = await supabase.from("class_assignments").insert(uniqueIds.map((classId) => ({ staff_id: staffId, class_id: classId })));
      if (error) { toast.error(error.message); throw error; }
    }
    reloadSharedData();
    if (currentStaff?.staffId === staffId) await refreshStaff();
    toast.success("Class assignments updated");
  }, [currentStaff?.staffId, refreshStaff, reloadSharedData]);

  const saveFollowUpRule = useCallback(async (rule: FollowUpRuleInput) => {
    const values = {
      name: rule.name.trim(),
      active: rule.active,
      trigger_behaviour_id: rule.triggerBehaviourId,
      threshold_count: rule.thresholdCount,
      within_days: rule.withinDays,
      action_type: rule.actionType,
      action_behaviour_id: rule.actionBehaviourId,
      action_points: rule.actionPoints,
      action_label: rule.actionLabel,
      notify_staff_id: rule.notifyStaffId,
    };
    const { error } = rule.id
      ? await supabase.from("follow_up_rules").update(values).eq("id", rule.id)
      : await supabase.from("follow_up_rules").insert(values);
    if (error) { toast.error(error.message); throw error; }
    reloadSharedData();
    toast.success("Follow-up rule saved");
  }, [reloadSharedData]);

  const deleteFollowUpRule = useCallback(async (id: string) => {
    const { error } = await supabase.from("follow_up_rules").delete().eq("id", id);
    if (error) { toast.error(error.message); throw error; }
    setFollowUpRules((previous) => previous.filter((rule) => rule.id !== id));
    toast.success("Follow-up rule deleted");
  }, []);

  const unreadAlertCount = useMemo(() => alerts.filter((alert) => !alert.read).length, [alerts]);

  const value: ClassChartsContextValue = {
    schoolName,
    staffName,
    staffRole,
    pupils,
    pupilById,
    classes,
    classById,
    events,
    notes,
    behaviourTypes,
    dataFields: delta.dataFields,
    intelligenceRules,
    alerts,
    unreadAlertCount,
    monitoringPupilIds,
    redeemedByPupil: delta.redeemedByPupil,
    roles,
    staff,
    classAssignments,
    followUpRules,
    myClassIds: assignedClassIds,
    dataLoading,
    can: hasPermission,
    getSeatingGrid,
    setSeatingGrid,
    movePupilClass,
    awardBehaviour,
    addNote,
    deleteEvent,
    updatePupilSeatMeta,
    toggleDataField,
    addBehaviourType,
    deleteBehaviourType,
    saveIntelligenceRule,
    deleteIntelligenceRule,
    markAllAlertsRead,
    redeemReward,
    updateSchoolSettings,
    saveRole,
    deleteRole,
    saveStaff,
    deleteStaff,
    setStaffClasses,
    saveFollowUpRule,
    deleteFollowUpRule,
  };

  return <ClassChartsContext.Provider value={value}>{children}</ClassChartsContext.Provider>;
}

export function useClassCharts() {
  const context = useContext(ClassChartsContext);
  if (!context) throw new Error("useClassCharts must be used within ClassChartsProvider");
  return context;
}
