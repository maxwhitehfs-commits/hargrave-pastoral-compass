import { describe, expect, it } from "vitest";
import { evaluateFollowUpRules } from "@/lib/followUpRules";
import { DEFAULT_BEHAVIOUR_TYPES } from "@/data/schoolDefaults";
import type { BehaviourEvent, FollowUpRule, StaffMember } from "@/types/classcharts";

const behMap = new Map(DEFAULT_BEHAVIOUR_TYPES.map((b) => [b.id, b]));
const staffMap = new Map<string, StaffMember>([
  [
    "staff-1",
    {
      id: "staff-1",
      title: "Mr",
      name: "M White",
      email: "m.white@hargrave.school",
      roleId: "role-pl",
      userId: null,
      isGenerated: true,
    },
  ],
]);

const pupil = { id: "p-0001", firstName: "Tiffany", lastName: "Donaghan", form: "9C" };
const classInfo = { id: "cls-9-re-1", code: "9Y3/Re", room: "H1" };
const NOW = new Date("2026-12-03T10:00:00Z").getTime();

describe("Follow-up rules engine", () => {
  it("immediately triggers a follow-up behaviour and staff notification when threshold is 1", () => {
    const rule: FollowUpRule = {
      id: "r1",
      name: "Defiance triggers Detention",
      active: true,
      triggerBehaviourId: "neg-defiance",
      thresholdCount: 1,
      withinDays: 1,
      actionType: "behaviour",
      actionBehaviourId: "neg-detention",
      actionPoints: 0,
      actionLabel: null,
      notifyStaffId: "staff-1",
    };

    const res = evaluateFollowUpRules({
      awardedBehaviour: behMap.get("neg-defiance")!,
      pupil,
      classInfo,
      existingEvents: [],
      rules: [rule],
      behaviourTypesById: behMap,
      staffById: staffMap,
      now: NOW,
    });

    expect(res.events).toHaveLength(1);
    expect(res.events[0]!.behaviourLabel).toBe("Detention");
    expect(res.events[0]!.isDetention).toBe(true);
    expect(res.events[0]!.teacher).toBe("Automatic (Defiance triggers Detention)");
    expect(res.events[0]!.autoRuleName).toBe("Defiance triggers Detention");
    expect(res.negDelta).toBe(1);
    expect(res.alerts).toHaveLength(1);
    expect(res.alerts[0]!.informedStaff).toBe("Mr M White");
  });

  it("respects N-times-within-X-days threshold and ignores events outside the time window", () => {
    const rule: FollowUpRule = {
      id: "r2",
      name: "3x Talking → Detention",
      active: true,
      triggerBehaviourId: "neg-talking",
      thresholdCount: 3,
      withinDays: 5,
      actionType: "detention",
      actionBehaviourId: null,
      actionPoints: -2,
      actionLabel: "After-School Detention",
      notifyStaffId: null,
    };

    const makeTalking = (daysAgo: number): BehaviourEvent => ({
      id: `e-${daysAgo}`,
      pupilId: pupil.id,
      classId: classInfo.id,
      classCode: classInfo.code,
      room: classInfo.room,
      teacher: "Mr D Wilson",
      behaviourId: "neg-talking",
      behaviourLabel: "Talking",
      polarity: "negative",
      points: -1,
      isDetention: false,
      timestamp: NOW - daysAgo * 86_400_000,
    });

    // 1 recent + 1 expired (10 days ago) + current award = 2 within 5 days -> should NOT fire
    const under = evaluateFollowUpRules({
      awardedBehaviour: behMap.get("neg-talking")!,
      pupil,
      classInfo,
      existingEvents: [makeTalking(1), makeTalking(10)],
      rules: [rule],
      behaviourTypesById: behMap,
      staffById: staffMap,
      now: NOW,
    });
    expect(under.events).toHaveLength(0);

    // 2 recent + current award = 3 within 5 days -> SHOULD fire
    const hit = evaluateFollowUpRules({
      awardedBehaviour: behMap.get("neg-talking")!,
      pupil,
      classInfo,
      existingEvents: [makeTalking(1), makeTalking(3)],
      rules: [rule],
      behaviourTypesById: behMap,
      staffById: staffMap,
      now: NOW,
    });
    expect(hit.events).toHaveLength(1);
    expect(hit.events[0]!.behaviourLabel).toBe("After-School Detention");
    expect(hit.events[0]!.points).toBe(-2);
    expect(hit.events[0]!.isDetention).toBe(true);
  });

  it("never chains automatic events to trigger further rules", () => {
    const chainRule: FollowUpRule = {
      id: "r-chain",
      name: "Detention gives Extra Penalty",
      active: true,
      triggerBehaviourId: "neg-detention",
      thresholdCount: 1,
      withinDays: 1,
      actionType: "extra_points",
      actionBehaviourId: null,
      actionPoints: -5,
      actionLabel: "SLT Penalty",
      notifyStaffId: null,
    };

    const res = evaluateFollowUpRules({
      awardedBehaviour: behMap.get("neg-detention")!,
      pupil,
      classInfo,
      existingEvents: [],
      rules: [chainRule],
      behaviourTypesById: behMap,
      staffById: staffMap,
      now: NOW,
      isAutomaticTrigger: true,
    });

    expect(res.events).toHaveLength(0);
    expect(res.alerts).toHaveLength(0);
  });
});