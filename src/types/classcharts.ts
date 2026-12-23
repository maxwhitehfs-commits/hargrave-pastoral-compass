export type YearGroup = 7 | 8 | 9 | 10 | 11;
export type HouseName = "Oak" | "Ash" | "Elm" | "Beech";
export type TargetLevel =
  | "3A"
  | "4C"
  | "4B"
  | "4A"
  | "5C"
  | "5B"
  | "5A"
  | "6C"
  | "6B"
  | "6A"
  | "7B"
  | "8C";

export type SeatingPreference = "none" | "front" | "back";

export type DataFieldKey = "fsm" | "sen" | "gifted" | "eal" | "targetLevel" | "notes";

export type BandLetter = "C" | "H";
export type SetNumber = 1 | 2 | 3;
export type SharedSetGroupId = "hum_cs_mfl_welsh";

export interface Pupil {
  id: string;
  firstName: string;
  lastName: string;
  year: YearGroup;
  form: string;
  house: HouseName;
  avatarHue: number;
  fsm: boolean;
  sen: boolean;
  gifted: boolean;
  eal: boolean;
  targetLevel: TargetLevel;
  ks2Reading: string;
  positivePoints: number;
  negativePoints: number;
  shortTermPct: number;
  longTermPct: number;
  trendHistory: number[];
  seatingPref: SeatingPreference;
  pinned: boolean;
  classIds: string[];
}

export interface SchoolClass {
  id: string;
  code: string;
  name: string;
  subject: string;
  subjectCode?: string;
  year: YearGroup;
  teacher: string;
  room: string;
  isForm: boolean;
  house?: HouseName;
  band?: BandLetter;
  setNumber?: SetNumber;
  bandTier?: "Higher" | "Foundation";
  isGcse?: boolean;
  sharedSetGroup?: SharedSetGroupId;
  pupilIds: string[];
  rows: number;
  cols: number;
}

export type DeskSlot =
  | { kind: "pupil"; pupilId: string }
  | { kind: "empty" }
  | { kind: "aisle" };

export type BehaviourPolarity = "positive" | "negative" | "neutral";

export type BehaviourIconId =
  | "teamwork"
  | "progress"
  | "thinking"
  | "creativity"
  | "motivation"
  | "ontask"
  | "helping"
  | "caring"
  | "retaining"
  | "strength"
  | "good"
  | "star"
  | "general"
  | "refusing"
  | "shouting"
  | "rowdy"
  | "outofseat"
  | "talking"
  | "disruption"
  | "defiance"
  | "bullying"
  | "detention";

export interface BehaviourType {
  id: string;
  label: string;
  polarity: BehaviourPolarity;
  points: number;
  icon: BehaviourIconId;
  triggersDetention?: boolean;
}

export interface BehaviourEvent {
  id: string;
  pupilId: string;
  classId: string;
  classCode: string;
  room: string;
  teacher: string;
  behaviourId: string;
  behaviourLabel: string;
  polarity: BehaviourPolarity;
  points: number;
  isDetention: boolean;
  timestamp: number;
  comment?: string;
  autoRuleName?: string;
}

export interface PupilNote {
  id: string;
  pupilId: string;
  author: string;
  category: "Pastoral" | "Safeguarding" | "SEN" | "Academic" | "Parent Contact" | "Support Plan";
  text: string;
  timestamp: number;
}

export interface IntelligenceRule {
  id: string;
  name: string;
  active: boolean;
  thresholdCount: number;
  polarity: BehaviourPolarity;
  withinValue: number;
  withinUnit: "days" | "weeks";
  conditionType: "all" | "behaviour" | "year" | "monitoring";
  conditionValue: string;
  actions: {
    displayInFeed: boolean;
    informStaff: string;
    giveDetention: boolean;
    extraPoints: number;
  };
}

export interface IntelligenceAlert {
  id: string;
  ruleId: string;
  ruleName: string;
  pupilId: string;
  summary: string;
  informedStaff: string;
  timestamp: number;
  read: boolean;
}

export interface RewardItem {
  id: string;
  name: string;
  cost: number;
  category: string;
}

export interface DataFieldConfig {
  key: DataFieldKey;
  label: string;
  visible: boolean;
  flip: boolean;
}

export type DateRangePreset =
  | "this_week"
  | "last_week"
  | "this_month"
  | "last_month"
  | "last_14"
  | "last_30"
  | "last_90"
  | "since_sep";

export type RolePermissionKey =
  | "view_all_classes"
  | "view_analytics"
  | "manage_policy"
  | "manage_staff"
  | "manage_rules"
  | "view_safeguarding";

export type RolePermissions = Record<RolePermissionKey, boolean>;

export interface CustomRole {
  id: string;
  slug: string | null;
  name: string;
  permissions: RolePermissions;
  isSystem: boolean;
}

export interface StaffMember {
  id: string;
  title: string;
  name: string;
  email: string | null;
  roleId: string;
  userId: string | null;
  isGenerated: boolean;
}

export interface ClassAssignment {
  id: string;
  staffId: string;
  classId: string;
}

export type FollowUpActionType = "behaviour" | "detention" | "extra_points";

export interface FollowUpRule {
  id: string;
  name: string;
  active: boolean;
  triggerBehaviourId: string;
  thresholdCount: number;
  withinDays: number;
  actionType: FollowUpActionType;
  actionBehaviourId: string | null;
  actionPoints: number;
  actionLabel: string | null;
  notifyStaffId: string | null;
}

export interface CurrentStaffSession {
  userId: string;
  email: string;
  displayName: string;
  title: string;
  staffId: string | null;
  role: CustomRole | null;
}
