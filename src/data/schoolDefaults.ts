import type {
  BehaviourType,
  DataFieldConfig,
  IntelligenceRule,
  RewardItem,
} from "@/types/classcharts";

export const DEFAULT_SCHOOL_NAME = "Hargrave Secondary School";
export const DEFAULT_PASTORAL_STAFF = "Mr M. White";
export const DEFAULT_PASTORAL_ROLE = "Pastoral Lead";

export const DEFAULT_BEHAVIOUR_TYPES: BehaviourType[] = [
  // Positive behaviours (matching ClassCharts standard policy)
  { id: "pos-teamwork", label: "Teamwork", polarity: "positive", points: 1, icon: "teamwork" },
  { id: "pos-progress", label: "Good progress", polarity: "positive", points: 1, icon: "progress" },
  { id: "pos-thinking", label: "Quick Thinking", polarity: "positive", points: 1, icon: "thinking" },
  { id: "pos-creativity", label: "Creativity", polarity: "positive", points: 1, icon: "creativity" },
  { id: "pos-motivation", label: "Self Motivation", polarity: "positive", points: 1, icon: "motivation" },
  { id: "pos-ontask", label: "On Task", polarity: "positive", points: 1, icon: "ontask" },
  { id: "pos-helping", label: "Helping Others", polarity: "positive", points: 1, icon: "helping" },
  { id: "pos-caring", label: "Caring", polarity: "positive", points: 1, icon: "caring" },
  { id: "pos-retaining", label: "Retaining", polarity: "positive", points: 1, icon: "retaining" },
  { id: "pos-strength", label: "Strength", polarity: "positive", points: 2, icon: "strength" },
  { id: "pos-good", label: "Good", polarity: "positive", points: 1, icon: "good" },
  { id: "pos-star", label: "Star Student", polarity: "positive", points: 3, icon: "star" },

  // Negative behaviours
  { id: "neg-general", label: "General", polarity: "negative", points: -1, icon: "general" },
  { id: "neg-refusing", label: "Refusing", polarity: "negative", points: -1, icon: "refusing" },
  { id: "neg-shouting", label: "Shouting Out", polarity: "negative", points: -1, icon: "shouting" },
  { id: "neg-rowdy", label: "Rowdy", polarity: "negative", points: -2, icon: "rowdy" },
  { id: "neg-outofseat", label: "Out Of Seat", polarity: "negative", points: -1, icon: "outofseat" },
  { id: "neg-talking", label: "Talking", polarity: "negative", points: -1, icon: "talking" },
  { id: "neg-disruption", label: "Disruption", polarity: "negative", points: -2, icon: "disruption" },
  { id: "neg-defiance", label: "Defiance", polarity: "negative", points: -2, icon: "defiance" },
  { id: "neg-bullying", label: "Bullying", polarity: "negative", points: -5, icon: "bullying", triggersDetention: true },
  { id: "neg-detention", label: "Detention", polarity: "negative", points: -1, icon: "detention", triggersDetention: true },

  // 0-Point Logs & Safeguarding Concerns ("neutral")
  // 1) Standard pastoral logs that remain in ClassCharts only:
  { id: "log-meeting", label: "Meeting Log", polarity: "neutral", points: 0, icon: "teamwork" },
  { id: "log-oncall", label: "On Call Needed", polarity: "neutral", points: 0, icon: "shouting" },
  { id: "log-parent", label: "Parent Contact", polarity: "neutral", points: 0, icon: "caring" },
  { id: "log-uniform", label: "Uniform / Equipment Log", polarity: "neutral", points: 0, icon: "general" },

  // 2) Safeguarding concerns that forward directly to MyConcern:
  { id: "safe-concern", label: "Safeguarding Concern", polarity: "neutral", points: 0, icon: "bullying" },
  { id: "safe-mash", label: "DSL / Child Protection Alert", polarity: "neutral", points: 0, icon: "detention" },
];

export const DEFAULT_DATA_FIELDS: DataFieldConfig[] = [
  { key: "fsm", label: "Free school meals", visible: true, flip: false },
  { key: "sen", label: "SEN", visible: true, flip: false },
  { key: "gifted", label: "Gifted", visible: true, flip: false },
  { key: "eal", label: "EAL", visible: true, flip: false },
  { key: "targetLevel", label: "*KS3 / GCSE Target Level", visible: true, flip: false },
  { key: "notes", label: "Notes", visible: true, flip: false },
];

export const DEFAULT_INTELLIGENCE_RULES: IntelligenceRule[] = [
  {
    id: "rule-bullying",
    name: "Bullying",
    active: true,
    thresholdCount: 1,
    polarity: "negative",
    withinValue: 1,
    withinUnit: "days",
    conditionType: "behaviour",
    conditionValue: "Bullying",
    actions: {
      displayInFeed: true,
      informStaff: "Mr M. White (Pastoral Lead), Mrs K. Asher",
      giveDetention: true,
      extraPoints: -20,
    },
  },
  {
    id: "rule-monitoring",
    name: "Pupils on behaviour monitoring",
    active: true,
    thresholdCount: 2,
    polarity: "negative",
    withinValue: 1,
    withinUnit: "days",
    conditionType: "monitoring",
    conditionValue: "Pastoral Monitoring Cohort",
    actions: {
      displayInFeed: true,
      informStaff: "Mr M. White (Pastoral Lead), Mrs D. Asher",
      giveDetention: false,
      extraPoints: 0,
    },
  },
  {
    id: "rule-year9",
    name: "Year 9 Escalation",
    active: true,
    thresholdCount: 5,
    polarity: "negative",
    withinValue: 1,
    withinUnit: "days",
    conditionType: "year",
    conditionValue: "9",
    actions: {
      displayInFeed: true,
      informStaff: "Mr M. White (Pastoral Lead), Head of Year 9",
      giveDetention: true,
      extraPoints: 0,
    },
  },
  {
    id: "rule-certificate",
    name: "Certificate Milestone",
    active: true,
    thresholdCount: 50,
    polarity: "positive",
    withinValue: 1,
    withinUnit: "weeks",
    conditionType: "all",
    conditionValue: "All pupils",
    actions: {
      displayInFeed: true,
      informStaff: "Form Tutor, Mr M. White (Pastoral Lead)",
      giveDetention: false,
      extraPoints: 5,
    },
  },
];

export const REWARD_STORE_ITEMS: RewardItem[] = [
  { id: "rew-wwf", name: "Charitable donation - WWF", cost: 25, category: "Charity" },
  { id: "rew-queue", name: "Lunch Fast-Track Pass", cost: 30, category: "Privileges" },
  { id: "rew-stationery", name: "Hargrave Stationery Pack", cost: 15, category: "School Shop" },
  { id: "rew-cinema", name: "End-of-Term Film Afternoon", cost: 50, category: "Events" },
  { id: "rew-book", name: "£5 Bookshop Voucher", cost: 65, category: "Vouchers" },
  { id: "rew-mufti", name: "Non-Uniform Friday Token", cost: 80, category: "Privileges" },
];
