import type {
  BehaviourEvent,
  DeskSlot,
  HouseName,
  Pupil,
  PupilNote,
  SchoolClass,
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

const SUBJECT_DEFS = [
  { code: "Re", name: "Religious Education", rooms: ["H1", "H2", "H3", "Standard Room"] },
  { code: "Ma", name: "Mathematics", rooms: ["M1", "M2", "M3", "M4"] },
  { code: "En", name: "English", rooms: ["E1", "E2", "E3", "E4"] },
  { code: "Sc", name: "Science", rooms: ["B1", "S1", "S2", "S3"] },
  { code: "Hi", name: "History", rooms: ["H4", "H5", "H6"] },
  { code: "Ge", name: "Geography", rooms: ["G1", "G2", "G3"] },
  { code: "Co", name: "Computing", rooms: ["IT1", "IT2", "IT3"] },
  { code: "Fr", name: "French", rooms: ["L1", "L2", "L3"] },
] as const;

const FORM_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;
const HOUSES: HouseName[] = ["Oak", "Ash", "Elm", "Beech"];
const TARGET_LEVELS: TargetLevel[] = [
  "3A", "4C", "4B", "4A", "5C", "5B", "5A", "6C", "6B", "6A", "7B", "8C",
];
const YEARS: YearGroup[] = [7, 8, 9, 10, 11];

// Featured video pupils placed into Year 9 so 9Y3/Re matches the video closely
const VIDEO_CAMEOS: Array<{ firstName: string; lastName: string; form: string; level: TargetLevel; score: number }> = [
  { firstName: "Jose", lastName: "Bandaras", form: "9A", level: "4A", score: 41 },
  { firstName: "Roshni", lastName: "Patel", form: "9A", level: "4B", score: 43 },
  { firstName: "Kevin", lastName: "Giffley", form: "9B", level: "3A", score: 58 },
  { firstName: "Kara", lastName: "Copper", form: "9B", level: "4C", score: 73 },
  { firstName: "Tiffany", lastName: "Donaghan", form: "9C", level: "4B", score: 62 },
  { firstName: "Rebecca", lastName: "Cantabrigian", form: "9C", level: "3A", score: 40 },
  { firstName: "Hilda", lastName: "Carter", form: "9C", level: "3C" as TargetLevel, score: 73 },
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

export function generateSchoolData(): GeneratedSchool {
  const rand = mulberry32(20261202);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]!;

  const pupils: Pupil[] = [];
  const classes: SchoolClass[] = [];
  const formClassesByKey = new Map<string, SchoolClass>();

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
      formClassesByKey.set(formCode, formClass);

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

        // Create realistic deteriorating & improving cohorts for pastoral analytics
        const cohortRoll = rand();
        let longTermPct: number;
        let shortTermPct: number;
        if (cohortRoll < 0.04) {
          // Deteriorating behaviour (needs pastoral support)
          longTermPct = Math.floor(78 + rand() * 18);
          shortTermPct = Math.floor(24 + rand() * 32);
          baseNegative += Math.floor(10 + rand() * 16);
        } else if (cohortRoll < 0.09) {
          // Improving behaviour (matches frame 26: short-term 95-100%, long-term 45-60%)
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

  // 2. Assign all 1,200 pupils into random subject classes per year group
  // Each year (240 pupils) is split across 8 subject classes per core band (16 classes/year = 80 subject classes)
  const pupilMap = new Map<string, Pupil>();
  for (const p of pupils) pupilMap.set(p.id, p);

  for (const year of YEARS) {
    const yearPupils = pupils.filter((p) => p.year === year);

    // 2 random subject bands per year covering all 8 subjects (each pupil gets ~6 random classes!)
    for (let sIdx = 0; sIdx < SUBJECT_DEFS.length; sIdx++) {
      const subj = SUBJECT_DEFS[sIdx]!;
      // Shuffle year pupils deterministically for this subject
      const shuffled = [...yearPupils];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = shuffled[i]!;
        shuffled[i] = shuffled[j]!;
        shuffled[j] = tmp;
      }

      // Put Year 9 cameo pupils first into 9Y3/Re so it feels exactly like the video
      if (year === 9 && subj.code === "Re") {
        const cameoSet = new Set(VIDEO_CAMEOS.map((c) => `${c.firstName} ${c.lastName}`));
        shuffled.sort((a, b) => {
          const aC = cameoSet.has(`${a.firstName} ${a.lastName}`) ? 0 : 1;
          const bC = cameoSet.has(`${b.firstName} ${b.lastName}`) ? 0 : 1;
          return aC - bC;
        });
      }

      // Create 2 random classes of ~28 pupils per subject per year (16 subject classes/year = 80 total)
      // And ensure every pupil in the year is placed across classes by rotating offset
      const setsPerSubject = 2;
      for (let setNum = 1; setNum <= setsPerSubject; setNum++) {
        const band = setNum === 1 ? "Y" : "X";
        const code =
          year === 9 && subj.code === "Re" && setNum === 1
            ? "9Y3/Re"
            : year === 9 && subj.code === "Sc" && setNum === 1
              ? "9Y/Sc1"
              : `${year}${band}${setNum}/${subj.code}`;
        const classId = `cls-${year}-${subj.code.toLowerCase()}-${setNum}`;
        const startOffset = ((sIdx * 30 + (setNum - 1) * 120) % Math.max(1, shuffled.length - 28));
        const slice =
          year === 9 && subj.code === "Re" && setNum === 1
            ? shuffled.slice(0, 26)
            : shuffled.slice(startOffset, startOffset + 28);

        const room = subj.rooms[(year + setNum) % subj.rooms.length]!;
        const teacher =
          code === "9Y3/Re" || code === "9Y/Sc1"
            ? "Mr D Wilson"
            : STAFF_NAMES[(year * 5 + sIdx * 2 + setNum) % STAFF_NAMES.length]!;

        const cls: SchoolClass = {
          id: classId,
          code,
          name: `${code} — Year ${year} ${subj.name}`,
          subject: subj.name,
          year,
          teacher,
          room,
          isForm: false,
          pupilIds: slice.map((p) => p.id),
          rows: 5,
          cols: 8,
        };
        classes.push(cls);
        for (const p of slice) {
          p.classIds.push(classId);
        }
      }
    }

    // Guarantee every single pupil has at least 2 random subject classes
    const yearSubjectClasses = classes.filter((c) => !c.isForm && c.year === year);
    for (const p of yearPupils) {
      while (p.classIds.length < 3) {
        const targetCls = pick(yearSubjectClasses);
        if (!targetCls.pupilIds.includes(p.id)) {
          targetCls.pupilIds.push(p.id);
          p.classIds.push(targetCls.id);
        }
      }
    }
  }

  // 3. Generate 320 realistic initial behaviour events over the last 30 days
  const posTypes = DEFAULT_BEHAVIOUR_TYPES.filter((b) => b.polarity === "positive");
  const negTypes = DEFAULT_BEHAVIOUR_TYPES.filter((b) => b.polarity === "negative");
  const initialEvents: BehaviourEvent[] = [];

  const featuredRe = classes.find((c) => c.code === "9Y3/Re")!;
  const featuredPupils = featuredRe.pupilIds.slice(0, 6);

  // Seed top recent feed events mirroring video frame 21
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
    { cat: "Parent Contact", text: "Called home to praise improved focus in Maths and English this week." },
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

// Deterministic AI influence score between any two pupils (-1 = negative, 0 = neutral, +1 = positive)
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

// Build default seating plan grid (pairs of 2 desks with aisles + a few orange empty seats like video)
export function buildDefaultSeatingGrid(cls: SchoolClass): DeskSlot[] {
  const totalSlots = cls.rows * cls.cols; // 5 x 8 = 40 slots
  const slots: DeskSlot[] = Array.from({ length: totalSlots }, () => ({ kind: "empty" }));
  let pIdx = 0;
  for (let r = 0; r < cls.rows; r++) {
    for (let c = 0; c < cls.cols; c++) {
      const idx = r * cls.cols + c;
      // Leave realistic empty orange desks near edges like frames 02, 17, 18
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
  // If any remaining pupils didn't fit due to reserved empty desks, fill empty slots
  for (let i = 0; i < slots.length && pIdx < cls.pupilIds.length; i++) {
    if (slots[i]?.kind === "empty") {
      slots[i] = { kind: "pupil", pupilId: cls.pupilIds[pIdx]! };
      pIdx++;
    }
  }
  return slots;
}