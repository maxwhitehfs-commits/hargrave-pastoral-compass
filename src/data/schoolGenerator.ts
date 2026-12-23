import type {
  BandLetter,
  BehaviourEvent,
  DeskSlot,
  HouseName,
  Pupil,
  PupilNote,
  SchoolClass,
  SetNumber,
  SharedSetGroupId,
  TargetLevel,
  YearGroup,
} from "@/types/classcharts";
import { DEFAULT_BEHAVIOUR_TYPES } from "./schoolDefaults";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = [
  "Oliver", "George", "Arthur", "Noah", "Muhammad", "Leo", "Oscar", "Harry", "Archie", "Jack",
  "Henry", "Charlie", "Freddie", "Theodore", "Alfie", "Theo", "Thomas", "Lucas", "Finley", "Edward",
  "Amelia", "Olivia", "Isla", "Ava", "Freya", "Mia", "Willow", "Evie", "Lily", "Grace",
  "Sophia", "Sienna", "Poppy", "Daisy", "Phoebe", "Florence", "Rosie", "Ella", "Emily", "Chloe",
  "Aisha", "Zainab", "Roshni", "Priya", "Ananya", "Kieran", "Callum", "Liam", "Dylan", "Ethan",
  "Jay", "Feisal", "Tariq", "Bilal", "Hamza", "Yusuf", "Ibrahim", "Daniel", "Samuel", "Joseph",
  "Tiffany", "Patricia", "Hollie", "Courtney", "Rebecca", "Stephanie", "Michaela", "Louise", "Kara", "Hilda",
  "Jose", "Kevin", "Wesley", "Neil", "Mark", "Lewis", "Simon", "Eduardo", "Nicholas", "Derek",
  "Hannah", "Megan", "Lauren", "Bethany", "Ellie", "Ruby", "Maisie", "Imogen", "Scarlett", "Matilda",
  "Niamh", "Ciaran", "Ronan", "Declan", "Owen", "Rhys", "Gareth", "Mei", "Tao", "Sofia",
];

const LAST_NAMES = [
  "Smith", "Jones", "Taylor", "Brown", "Williams", "Wilson", "Johnson", "Davies", "Patel", "Robinson",
  "Wright", "Thompson", "Evans", "Walker", "White", "Roberts", "Green", "Hall", "Wood", "Jackson",
  "Clarke", "Khan", "Begum", "Hussain", "Ahmed", "Ali", "Singh", "Kaur", "Shah", "Desai",
  "Donaghan", "Bandaras", "Giffley", "Copper", "Cantabrigian", "Carter", "Delori", "Dubling", "Anderton", "Aldridge",
  "Nibblers", "Dalli", "Charmin", "Bollard", "Debeney", "Blimpkin", "Gordon", "Ewert", "El Aswar", "Cheng",
  "Bristol", "Nightingale", "Young", "Philips", "Litchfield", "Akmal", "Morgan", "Hughes", "Edwards", "Lewis",
  "Martin", "Bennett", "Ward", "Turner", "Cooper", "Morris", "Moore", "Clark", "Harrison", "Baker",
  "Foster", "Chapman", "Mason", "Webb", "Hunt", "Palmer", "Mills", "Holmes", "Knight", "Reid",
];

const STAFF_NAMES = [
  "Mr D Wilson", "Mrs K Asher", "Ms L Thornton", "Mr A Patel", "Miss S Bennett",
  "Mr R Gallagher", "Mrs H Davies", "Mr J Okafor", "Ms C Murray", "Dr P Reynolds",
  "Mr T Henderson", "Mrs E Brooks", "Miss F Hussain", "Mr G McAllister", "Mrs N Clarke",
  "Mr B Shaw", "Ms R Price", "Mr L Fletcher", "Mrs J Armstrong", "Mr M White",
];

export const SHARED_SET_GROUP_ID: SharedSetGroupId = "hum_cs_mfl_welsh";

export interface SubjectDef {
  code: string;
  ks3Name: string;
  gcseName: string;
  rooms: readonly string[];
  sharedSetGroup?: SharedSetGroupId;
}

export const SUBJECT_DEFS: readonly SubjectDef[] = [
  // Shared-set subjects: Humanities, Computer Science, French, Welsh
  {
    code: "Hi",
    ks3Name: "History",
    gcseName: "GCSE History",
    rooms: ["H4", "H5", "H6"],
    sharedSetGroup: SHARED_SET_GROUP_ID,
  },
  {
    code: "Ge",
    ks3Name: "Geography",
    gcseName: "GCSE Geography",
    rooms: ["G1", "G2", "G3"],
    sharedSetGroup: SHARED_SET_GROUP_ID,
  },
  {
    code: "Re",
    ks3Name: "Religious Education",
    gcseName: "GCSE Religious Studies",
    rooms: ["H1", "H2", "H3"],
    sharedSetGroup: SHARED_SET_GROUP_ID,
  },
  {
    code: "Cs",
    ks3Name: "Computer Science",
    gcseName: "GCSE Computer Science",
    rooms: ["IT1", "IT2", "IT3"],
    sharedSetGroup: SHARED_SET_GROUP_ID,
  },
  {
    code: "Fr",
    ks3Name: "French",
    gcseName: "GCSE French",
    rooms: ["L1", "L2", "L3"],
    sharedSetGroup: SHARED_SET_GROUP_ID,
  },
  {
    code: "Cy",
    ks3Name: "Welsh",
    gcseName: "GCSE Welsh Second Language",
    rooms: ["W1", "W2", "W3"],
    sharedSetGroup: SHARED_SET_GROUP_ID,
  },

  // Independent subjects (still organised into C & H bands, 3 sets each)
  {
    code: "En",
    ks3Name: "English",
    gcseName: "GCSE English Language & Literature",
    rooms: ["E1", "E2", "E3", "E4"],
  },
  {
    code: "Ma",
    ks3Name: "Mathematics",
    gcseName: "GCSE Mathematics & Numeracy",
    rooms: ["M1", "M2", "M3", "M4"],
  },
  {
    code: "Sc",
    ks3Name: "Science",
    gcseName: "GCSE Science",
    rooms: ["S1", "S2", "S3", "B1"],
  },
  {
    code: "Te",
    ks3Name: "Technology",
    gcseName: "GCSE Design & Technology",
    rooms: ["T1", "T2", "DT1"],
  },
  {
    code: "Ad",
    ks3Name: "Art and Design",
    gcseName: "GCSE Art and Design",
    rooms: ["A1", "A2"],
  },
  {
    code: "Dr",
    ks3Name: "Drama",
    gcseName: "GCSE Drama",
    rooms: ["DR1", "Hall"],
  },
  {
    code: "Hw",
    ks3Name: "Health and Wellbeing",
    gcseName: "GCSE Health & Wellbeing",
    rooms: ["HW1", "HW2"],
  },
  {
    code: "Pe",
    ks3Name: "PE",
    gcseName: "Core PE",
    rooms: ["Gym", "Sports Hall", "Field"],
  },
  {
    code: "Mu",
    ks3Name: "Music",
    gcseName: "GCSE Music",
    rooms: ["MU1", "MU2"],
  },
] as const;

export const SHARED_SET_SUBJECT_CODES: ReadonlySet<string> = new Set(
  SUBJECT_DEFS.filter((s) => s.sharedSetGroup === SHARED_SET_GROUP_ID).map((s) => s.code),
);

const FORM_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;
const HOUSES: HouseName[] = ["Oak", "Ash", "Elm", "Beech"];
const BANDS: readonly BandLetter[] = ["C", "H"];
const SET_NUMBERS: readonly SetNumber[] = [1, 2, 3];
const TARGET_LEVELS: TargetLevel[] = [
  "3A", "4C", "4B", "4A", "5C", "5B", "5A", "6C", "6B", "6A", "7B", "8C",
];
const YEARS: YearGroup[] = [7, 8, 9, 10, 11];

const VIDEO_CAMEOS: Array<{ firstName: string; lastName: string; form: string; level: TargetLevel; score: number }> = [
  { firstName: "Jose", lastName: "Bandaras", form: "9A", level: "4A", score: 41 },
  { firstName: "Roshni", lastName: "Patel", form: "9A", level: "4B", score: 43 },
  { firstName: "Kevin", lastName: "Giffley", form: "9B", level: "3A", score: 58 },
  { firstName: "Kara", lastName: "Copper", form: "9B", level: "4C", score: 73 },
  { firstName: "Tiffany", lastName: "Donaghan", form: "9C", level: "4B", score: 62 },
  { firstName: "Rebecca", lastName: "Cantabrigian", form: "9C", level: "3A", score: 40 },
  { firstName: "Hilda", lastName: "Carter", form: "9C", level: "3A", score: 73 },
  { firstName: "Stephanie", lastName: "Delori", form: "9D", level: "5C", score: 74 },
  { firstName: "Patricia", lastName: "Dubling", form: "9D", level: "8C", score: 59 },
  { firstName: "Wesley", lastName: "Anderton", form: "9D", level: "5C", score: 68 },
  { firstName: "Courtney", lastName: "Aldridge", form: "9E", level: "6B", score: 85 },
  { firstName: "Hollie", lastName: "Nibblers", form: "9E", level: "5C", score: 47 },
  { firstName: "Jay", lastName: "El Aswar", form: "9F", level: "5A", score: 21 },
  { firstName: "Neil", lastName: "Bollard", form: "9F", level: "5C", score: 74 },
  { firstName: "Louise", lastName: "Debeney", form: "9G", level: "6C", score: 70 },
  { firstName: "Mark", lastName: "Gordon", form: "9G", level: "5B", score: 75 },
  { firstName: "Lewis", lastName: "Ewert", form: "9H", level: "5C", score: 58 },
  { firstName: "Thabie", lastName: "Dalli", form: "9H", level: "5B", score: 21 },
  { firstName: "Michaela", lastName: "Charmin", form: "9A", level: "6B", score: 57 },
  { firstName: "Andrew", lastName: "Bristol", form: "9C", level: "6A", score: 54 },
];

export interface GeneratedSchool {
  pupils: Pupil[];
  classes: SchoolClass[];
  initialEvents: BehaviourEvent[];
  initialNotes: PupilNote[];
  monitoringPupilIds: string[];
}

const BASE_NOW = new Date("2026-12-02T14:30:00Z").getTime();

function shuffleInPlace<T>(arr: T[], rand: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export function generateSchoolData(): GeneratedSchool {
  const rand = mulberry32(20261202);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]!;

  const pupils: Pupil[] = [];
  const classes: SchoolClass[] = [];

  // 1. Create 40 Form Groups (8 per year x 5 years) and 1,200 Pupils (30 per form)
  let pupilCounter = 1;
  let cameoIndex = 0;

  for (const year of YEARS) {
    for (let fIdx = 0; fIdx < FORM_LETTERS.length; fIdx++) {
      const letter = FORM_LETTERS[fIdx]!;
      const formCode = `${year}${letter}`;
      const house = HOUSES[Math.floor(fIdx / 2)]!;
      const formClassId = `form-${formCode}`;
      const formClass: SchoolClass = {
        id: formClassId,
        code: formCode,
        name: `Form ${formCode} (${house} House)`,
        subject: "Tutor Time",
        year,
        teacher: STAFF_NAMES[(year * 3 + fIdx) % STAFF_NAMES.length]!,
        room: `T${year}${fIdx + 1}`,
        isForm: true,
        house,
        pupilIds: [],
        rows: 5,
        cols: 8,
      };
      classes.push(formClass);

      for (let seat = 0; seat < 30; seat++) {
        const id = `p-${String(pupilCounter).padStart(4, "0")}`;
        pupilCounter++;

        let firstName = pick(FIRST_NAMES);
        let lastName = pick(LAST_NAMES);
        let targetLevel = pick(TARGET_LEVELS);
        let basePositive = Math.floor(rand() * 72) + 18;
        let baseNegative = Math.floor(rand() * 14);

        if (year === 9 && cameoIndex < VIDEO_CAMEOS.length && seat < 3) {
          const c = VIDEO_CAMEOS[cameoIndex]!;
          cameoIndex++;
          firstName = c.firstName;
          lastName = c.lastName;
          targetLevel = TARGET_LEVELS.includes(c.level) ? c.level : "4A";
          basePositive = c.score + Math.floor(rand() * 8);
          baseNegative = basePositive - c.score;
        }

        const cohortRoll = rand();
        let longTermPct: number;
        let shortTermPct: number;
        if (cohortRoll < 0.04) {
          longTermPct = Math.floor(78 + rand() * 18);
          shortTermPct = Math.floor(24 + rand() * 32);
          baseNegative += Math.floor(10 + rand() * 16);
        } else if (cohortRoll < 0.09) {
          longTermPct = Math.floor(44 + rand() * 18);
          shortTermPct = Math.floor(94 + rand() * 7);
          basePositive += Math.floor(12 + rand() * 18);
        } else {
          const baseRatio = Math.round(
            (basePositive / Math.max(1, basePositive + baseNegative)) * 100
          );
          longTermPct = Math.max(30, Math.min(99, baseRatio + Math.floor((rand() - 0.5) * 10)));
          shortTermPct = Math.max(25, Math.min(100, baseRatio + Math.floor((rand() - 0.5) * 14)));
        }

        const trendHistory: number[] = [];
        for (let t = 0; t < 14; t++) {
          const progress = t / 13;
          const interp = longTermPct + (shortTermPct - longTermPct) * progress;
          const jitter = (rand() - 0.5) * 26;
          trendHistory.push(Math.max(10, Math.min(100, Math.round(interp + jitter))));
        }

        const pupil: Pupil = {
          id,
          firstName,
          lastName,
          year,
          form: formCode,
          house,
          avatarHue: Math.floor(rand() * 360),
          fsm: rand() < 0.22,
          sen: rand() < 0.16,
          gifted: rand() < 0.14,
          eal: rand() < 0.13,
          targetLevel,
          ks2Reading: (3.8 + rand() * 2.4).toFixed(1),
          positivePoints: basePositive,
          negativePoints: baseNegative,
          shortTermPct,
          longTermPct,
          trendHistory,
          seatingPref: "none",
          pinned: false,
          classIds: [formClassId],
        };

        pupils.push(pupil);
        formClass.pupilIds.push(id);
      }
    }
  }

  // 2. Assign every year group (240 pupils) into C Band (120) and H Band (120), 3 sets of 40 each.
  // - KS3 (Years 7-9): C & H bands are parallel and randomised.
  // - KS4 / GCSE (Years 10-11): C Band is Higher (above H Band); H Band is Foundation.
  // - Humanities (Hi, Ge, Re), Computer Science (Cs), French (Fr) and Welsh (Cy) share identical sets.
  const pupilMap = new Map<string, Pupil>();
  for (const p of pupils) pupilMap.set(p.id, p);

  const targetRank = (lvl: TargetLevel): number => TARGET_LEVELS.indexOf(lvl);

  for (const year of YEARS) {
    const isGcse = year >= 10;
    const yearPupils = pupils.filter((p) => p.year === year);

    let bandCPupils: Pupil[];
    let bandHPupils: Pupil[];

    if (isGcse) {
      // Once in Year 10, C Band is higher than H Band
      const ranked = [...yearPupils].sort((a, b) => {
        const diff = targetRank(b.targetLevel) - targetRank(a.targetLevel);
        if (diff !== 0) return diff;
        return b.longTermPct - a.longTermPct;
      });
      bandCPupils = ranked.slice(0, 120);
      bandHPupils = ranked.slice(120, 240);
    } else {
      // Years 7-9: randomised C & H bands
      const shuffled = shuffleInPlace([...yearPupils], rand);
      bandCPupils = shuffled.slice(0, 120);
      bandHPupils = shuffled.slice(120, 240);
    }

    // Build shared cohort sets (used by History, Geography, RE, Computer Science, French & Welsh)
    const sharedC = shuffleInPlace([...bandCPupils], rand);
    const sharedH = shuffleInPlace([...bandHPupils], rand);
    if (year === 9) {
      const cameoSet = new Set(VIDEO_CAMEOS.map((c) => `${c.firstName} ${c.lastName}`));
      const prioritizeCameos = (list: Pupil[]) =>
        list.sort((a, b) => {
          const aC = cameoSet.has(`${a.firstName} ${a.lastName}`) ? 0 : 1;
          const bC = cameoSet.has(`${b.firstName} ${b.lastName}`) ? 0 : 1;
          return aC - bC;
        });
      prioritizeCameos(sharedC);
    }

    const sharedCohorts: Record<BandLetter, Record<SetNumber, Pupil[]>> = {
      C: {
        1: sharedC.slice(0, 40),
        2: sharedC.slice(40, 80),
        3: sharedC.slice(80, 120),
      },
      H: {
        1: sharedH.slice(0, 40),
        2: sharedH.slice(40, 80),
        3: sharedH.slice(80, 120),
      },
    };

    for (let sIdx = 0; sIdx < SUBJECT_DEFS.length; sIdx++) {
      const subj = SUBJECT_DEFS[sIdx]!;
      const subjectName = isGcse ? subj.gcseName : subj.ks3Name;

      // Shared-set subjects reuse the exact same C1/C2/C3/H1/H2/H3 groups
      const cohorts: Record<BandLetter, Record<SetNumber, Pupil[]>> = subj.sharedSetGroup
        ? sharedCohorts
        : (() => {
            const cPool = shuffleInPlace([...bandCPupils], rand);
            const hPool = shuffleInPlace([...bandHPupils], rand);
            return {
              C: {
                1: cPool.slice(0, 40),
                2: cPool.slice(40, 80),
                3: cPool.slice(80, 120),
              },
              H: {
                1: hPool.slice(0, 40),
                2: hPool.slice(40, 80),
                3: hPool.slice(80, 120),
              },
            };
          })();

      for (const band of BANDS) {
        const bandTier = isGcse ? (band === "C" ? "Higher" : "Foundation") : undefined;
        for (const setNum of SET_NUMBERS) {
          const cohort = cohorts[band][setNum];
          const code = `${year}${band}${setNum}/${subj.code}`;
          const classId = `cls-${year}-${subj.code.toLowerCase()}-${band.toLowerCase()}-${setNum}`;
          const room = subj.rooms[(year + setNum + (band === "C" ? 0 : 1)) % subj.rooms.length]!;
          const teacher =
            code === "9C1/Re" || code === "9C1/Sc"
              ? "Mr D Wilson"
              : STAFF_NAMES[(year * 5 + sIdx * 2 + setNum + (band === "H" ? 3 : 0)) % STAFF_NAMES.length]!;

          const tierSuffix = bandTier ? ` (${bandTier})` : "";
          const cls: SchoolClass = {
            id: classId,
            code,
            name: `${code} — Year ${year} ${subjectName}${tierSuffix}`,
            subject: subjectName,
            subjectCode: subj.code,
            year,
            teacher,
            room,
            isForm: false,
            band,
            setNumber: setNum,
            isGcse,
            ...(bandTier ? { bandTier } : {}),
            ...(subj.sharedSetGroup ? { sharedSetGroup: subj.sharedSetGroup } : {}),
            pupilIds: cohort.map((p) => p.id),
            rows: 5,
            cols: 8,
          };
          classes.push(cls);
          for (const p of cohort) {
            p.classIds.push(classId);
          }
        }
      }
    }
  }

  // 3. Generate 320 realistic initial behaviour events over the last 30 days
  const posTypes = DEFAULT_BEHAVIOUR_TYPES.filter((b) => b.polarity === "positive");
  const negTypes = DEFAULT_BEHAVIOUR_TYPES.filter((b) => b.polarity === "negative");
  const initialEvents: BehaviourEvent[] = [];

  const featuredRe = classes.find((c) => c.code === "9C1/Re") ?? classes.find((c) => !c.isForm)!;
  const featuredPupils = featuredRe.pupilIds.slice(0, 6);

  const recentSeeds = [
    { pupilId: featuredPupils[0]!, beh: posTypes[8]!, minsAgo: 4 },
    { pupilId: featuredPupils[0]!, beh: posTypes[1]!, minsAgo: 12 },
    { pupilId: featuredPupils[0]!, beh: posTypes[0]!, minsAgo: 19 },
    { pupilId: featuredPupils[4]!, beh: negTypes[9]!, minsAgo: 28 },
    { pupilId: featuredPupils[1]!, beh: posTypes[5]!, minsAgo: 41 },
    { pupilId: featuredPupils[2]!, beh: negTypes[2]!, minsAgo: 55 },
  ];

  recentSeeds.forEach((s, idx) => {
    initialEvents.push({
      id: `evt-seed-${idx + 1}`,
      pupilId: s.pupilId,
      classId: featuredRe.id,
      classCode: featuredRe.code,
      room: featuredRe.room,
      teacher: featuredRe.teacher,
      behaviourId: s.beh.id,
      behaviourLabel: s.beh.label,
      polarity: s.beh.polarity,
      points: s.beh.points,
      isDetention: Boolean(s.beh.triggersDetention),
      timestamp: BASE_NOW - s.minsAgo * 60_000,
    });
  });

  for (let i = 0; i < 314; i++) {
    const p = pick(pupils);
    const classId = pick(p.classIds);
    const cls = classes.find((c) => c.id === classId) ?? featuredRe;
    const isPos = rand() < 0.71;
    const beh = isPos ? pick(posTypes) : pick(negTypes);
    const daysAgo = rand() * 29;
    initialEvents.push({
      id: `evt-init-${i + 1}`,
      pupilId: p.id,
      classId: cls.id,
      classCode: cls.code,
      room: cls.room,
      teacher: cls.teacher,
      behaviourId: beh.id,
      behaviourLabel: beh.label,
      polarity: beh.polarity,
      points: beh.points,
      isDetention: Boolean(beh.triggersDetention),
      timestamp: BASE_NOW - Math.floor(daysAgo * 86_400_000) - Math.floor(rand() * 20_000_000),
    });
  }

  initialEvents.sort((a, b) => b.timestamp - a.timestamp);

  // 4. Generate initial pastoral notes
  const NOTE_TEMPLATES: Array<{ cat: PupilNote["category"]; text: string }> = [
    { cat: "Pastoral", text: "Checked in during morning registration — settled well after uniform reminder." },
    { cat: "Parent Contact", text: "Called home to praise improved focus in Maths and Welsh this week." },
    { cat: "SEN", text: "Needs printed slide handouts and seating near the front left of the classroom." },
    { cat: "Pastoral", text: "Placed on Pastoral Stage 1 green monitoring card for two weeks." },
    { cat: "Safeguarding", text: "Pastoral check-in logged; student aware of drop-in support in Pastoral Hub." },
    { cat: "Academic", text: "Attending after-school catch-up club every Tuesday in Room M2." },
  ];

  const initialNotes: PupilNote[] = [];
  for (let i = 0; i < 65; i++) {
    const p = i < 6 ? pupilMap.get(featuredPupils[i % featuredPupils.length]!)! : pick(pupils);
    const tmpl = pick(NOTE_TEMPLATES);
    initialNotes.push({
      id: `note-init-${i + 1}`,
      pupilId: p.id,
      author: pick(STAFF_NAMES),
      category: tmpl.cat,
      text: tmpl.text,
      timestamp: BASE_NOW - Math.floor(rand() * 21 * 86_400_000),
    });
  }
  initialNotes.sort((a, b) => b.timestamp - a.timestamp);

  const monitoringPupilIds = pupils
    .filter((p) => p.shortTermPct < 55)
    .slice(0, 25)
    .map((p) => p.id);

  return { pupils, classes, initialEvents, initialNotes, monitoringPupilIds };
}

export function getPairInfluence(pupilAId: string, pupilBId: string): "positive" | "neutral" | "negative" {
  if (pupilAId === pupilBId) return "neutral";
  const [first, second] = pupilAId < pupilBId ? [pupilAId, pupilBId] : [pupilBId, pupilAId];
  let hash = 2166136261;
  const str = `${first}:${second}`;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const val = (hash >>> 0) % 100;
  if (val < 18) return "negative";
  if (val < 42) return "positive";
  return "neutral";
}

export function buildDefaultSeatingGrid(cls: SchoolClass): DeskSlot[] {
  const totalSlots = cls.rows * cls.cols; // 5 x 8 = 40 slots
  const slots: DeskSlot[] = Array.from({ length: totalSlots }, () => ({ kind: "empty" }));
  let pIdx = 0;
  for (let r = 0; r < cls.rows; r++) {
    for (let c = 0; c < cls.cols; c++) {
      const idx = r * cls.cols + c;
      if ((r === 0 && c === 6) || (r === 2 && c === 5)) {
        slots[idx] = { kind: "empty" };
        continue;
      }
      const pid = cls.pupilIds[pIdx];
      if (pid) {
        slots[idx] = { kind: "pupil", pupilId: pid };
        pIdx++;
      } else {
        slots[idx] = { kind: "empty" };
      }
    }
  }
  for (let i = 0; i < slots.length && pIdx < cls.pupilIds.length; i++) {
    if (slots[i]?.kind === "empty") {
      slots[i] = { kind: "pupil", pupilId: cls.pupilIds[pIdx]! };
      pIdx++;
    }
  }
  return slots;
}
