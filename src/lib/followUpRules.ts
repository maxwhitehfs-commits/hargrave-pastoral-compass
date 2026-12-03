import type {
  BehaviourEvent,
  BehaviourType,
  FollowUpRule,
  IntelligenceAlert,
  Pupil,
  StaffMember,
} from "@/types/classcharts";

export interface FollowUpEvaluationInput {
  awardedBehaviour: BehaviourType;
  pupil: Pick<Pupil, "id" | "firstName" | "lastName" | "form">;
  classInfo: { id: string; code: string; room: string };
  existingEvents: BehaviourEvent[];
  rules: FollowUpRule[];
  behaviourTypesById: Map<string, BehaviourType>;
  staffById: Map<string, StaffMember>;
  now: number;
  /** Must be true if this call originated from an automatic rule to prevent chaining loops. */
  isAutomaticTrigger?: boolean;
}

export interface FollowUpEvaluationResult {
  events: BehaviourEvent[];
  alerts: IntelligenceAlert[];
  posDelta: number;
  negDelta: number;
}

export function formatStaffFullName(staff: Pick<StaffMember, "title" | "name">): string {
  return staff.title ? `${staff.title} ${staff.name}` : staff.name;
}

/**
 * Evaluates direct behaviour-to-behaviour follow-up rules ("when X is given, also give Y").
 * Pure and deterministic: automatic events can never trigger other rules, preventing loops.
 */
export function evaluateFollowUpRules(input: FollowUpEvaluationInput): FollowUpEvaluationResult {
  const {
    awardedBehaviour,
    pupil,
    classInfo,
    existingEvents,
    rules,
    behaviourTypesById,
    staffById,
    now,
    isAutomaticTrigger = false,
  } = input;

  if (isAutomaticTrigger) {
    return { events: [], alerts: [], posDelta: 0, negDelta: 0 };
  }

  const producedEvents: BehaviourEvent[] = [];
  const producedAlerts: IntelligenceAlert[] = [];
  let posDelta = 0;
  let negDelta = 0;

  for (const rule of rules) {
    if (!rule.active) continue;
    if (rule.triggerBehaviourId !== awardedBehaviour.id) continue;

    const threshold = Math.max(1, rule.thresholdCount);
    const withinMs = Math.max(1, rule.withinDays) * 86_400_000;

    const priorMatchingCount = existingEvents.filter(
      (e) =>
        e.pupilId === pupil.id &&
        e.behaviourId === rule.triggerBehaviourId &&
        !e.autoRuleName &&
        now - e.timestamp >= 0 &&
        now - e.timestamp <= withinMs
    ).length;

    const totalCount = priorMatchingCount + 1;
    if (totalCount < threshold || totalCount % threshold !== 0) {
      continue;
    }

    let behaviourId = "";
    let behaviourLabel = "";
    let polarity: "positive" | "negative" = "negative";
    let points = 0;
    let isDetention = false;

    if (rule.actionType === "behaviour") {
      if (!rule.actionBehaviourId) continue;
      const targetBeh = behaviourTypesById.get(rule.actionBehaviourId);
      if (!targetBeh) continue;
      behaviourId = targetBeh.id;
      behaviourLabel = targetBeh.label;
      polarity = targetBeh.polarity;
      points = targetBeh.points;
      isDetention = Boolean(targetBeh.triggersDetention);
    } else if (rule.actionType === "detention") {
      behaviourId = "neg-detention";
      behaviourLabel = rule.actionLabel?.trim() || "Automatic Detention";
      polarity = "negative";
      points = rule.actionPoints < 0 ? rule.actionPoints : -Math.max(1, Math.abs(rule.actionPoints || 1));
      isDetention = true;
    } else {
      const pts = rule.actionPoints;
      if (pts === 0) continue;
      behaviourId = pts > 0 ? "auto-bonus" : "auto-penalty";
      behaviourLabel =
        rule.actionLabel?.trim() || (pts > 0 ? "Automatic Bonus Points" : "Automatic Penalty Points");
      polarity = pts > 0 ? "positive" : "negative";
      points = pts;
      isDetention = false;
    }

    const autoEvent: BehaviourEvent = {
      id: `auto-${now}-${rule.id}-${pupil.id}`,
      pupilId: pupil.id,
      classId: classInfo.id,
      classCode: classInfo.code,
      room: classInfo.room,
      teacher: `Automatic (${rule.name})`,
      behaviourId,
      behaviourLabel,
      polarity,
      points,
      isDetention,
      timestamp: now + 1,
      autoRuleName: rule.name,
      comment: `Triggered by ${awardedBehaviour.label}${threshold > 1 ? ` (${totalCount}x in ${rule.withinDays}d)` : ""}`,
    };

    producedEvents.push(autoEvent);
    if (polarity === "positive") posDelta += Math.abs(points);
    else negDelta += Math.abs(points);

    if (rule.notifyStaffId) {
      const staff = staffById.get(rule.notifyStaffId);
      const staffLabel = staff ? formatStaffFullName(staff) : "Assigned Staff";
      producedAlerts.push({
        id: `alert-auto-${now}-${rule.id}-${pupil.id}`,
        ruleId: rule.id,
        ruleName: rule.name,
        pupilId: pupil.id,
        summary: `${pupil.firstName} ${pupil.lastName} (${pupil.form}) triggered "${rule.name}" → ${behaviourLabel} (${points > 0 ? `+${points}` : points}).`,
        informedStaff: staffLabel,
        timestamp: now + 1,
        read: false,
      });
    }
  }

  return { events: producedEvents, alerts: producedAlerts, posDelta, negDelta };
}