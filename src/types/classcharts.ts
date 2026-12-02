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
  year: YearGroup;
  teacher: string;
  room: string;
  isForm: boolean;
  house?: HouseName;
  pupilIds: string[];
  rows: number;
  cols: number;
}

export type DeskSlot =
  | { kind: "pupil"; pupilId: string }
  | { kind: "empty" }
  | { kind: "aisle" };

export type BehaviourPolarity = "positive" | "negative";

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
}

export interface PupilNote {
  id: string;
  pupilId: string;
  author: string;
  category: "Pastoral" | "Safeguarding" | "SEN" | "Academic" | "Parent Contact";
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