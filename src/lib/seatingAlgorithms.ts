import type { DataFieldKey, DeskSlot, Pupil } from "@/types/classcharts";
import { getPairInfluence } from "@/data/schoolGenerator";

export type RearrangeWeights = Record<DataFieldKey, number>; // -100 (Cluster) to +100 (Disperse)

const LEVEL_RANK: Record<string, number> = {
  "3A": 1, "4C": 2, "4B": 3, "4A": 4, "5C": 5, "5B": 6,
  "5A": 7, "6C": 8, "6B": 9, "6A": 10, "7B": 11, "8C": 12,
};

export function rearrangeSeatingByData(
  slots: DeskSlot[],
  pupilById: Map<string, Pupil>,
  noteCounts: Map<string, number>,
  weights: RearrangeWeights
): DeskSlot[] {
  const seatIndices: number[] = [];
  const movable: Pupil[] = [];
  const result = slots.map((s) => ({ ...s }));

  slots.forEach((slot, idx) => {
    if (slot.kind === "pupil") {
      const p = pupilById.get(slot.pupilId);
      if (p && !p.pinned) {
        seatIndices.push(idx);
        movable.push(p);
      }
    }
  });

  const scoreOf = (p: Pupil): number => {
    let score = 0;
    const addTrait = (hasTrait: boolean, w: number) => {
      if (w === 0) return;
      // Negative weight (Cluster) groups true traits together; positive (Disperse) alternates them
      score += hasTrait ? -w * 2 : 0;
    };
    addTrait(p.eal, weights.eal);
    addTrait(p.fsm, weights.fsm);
    addTrait(p.gifted, weights.gifted);
    addTrait(p.sen, weights.sen);
    addTrait((noteCounts.get(p.id) ?? 0) > 0, weights.notes);
    if (weights.targetLevel !== 0) {
      const lvl = LEVEL_RANK[p.targetLevel] ?? 5;
      score += weights.targetLevel < 0 ? lvl * Math.abs(weights.targetLevel) : 0;
    }
    return score;
  };

  // Check if any disperse (>0) weight dominates
  const hasDisperse = Object.values(weights).some((v) => v > 15);
  movable.sort((a, b) => scoreOf(b) - scoreOf(a));

  let ordered = movable;
  if (hasDisperse && movable.length > 2) {
    // Interleave high and low trait pupils to disperse them evenly across the room
    const interleaved: Pupil[] = [];
    let left = 0;
    let right = movable.length - 1;
    while (left <= right) {
      interleaved.push(movable[left]!);
      if (left !== right) interleaved.push(movable[right]!);
      left++;
      right--;
    }
    ordered = interleaved;
  }

  // Honour front/back seating preferences
  const front = ordered.filter((p) => p.seatingPref === "front");
  const middle = ordered.filter((p) => p.seatingPref === "none");
  const back = ordered.filter((p) => p.seatingPref === "back");
  const finalOrder = [...front, ...middle, ...back];

  seatIndices.forEach((slotIdx, i) => {
    const p = finalOrder[i];
    if (p) result[slotIdx] = { kind: "pupil", pupilId: p.id };
  });
  return result;
}

// Optimise seating by AI behaviour interactions: minimise adjacent negative pairs, maximise positive pairs
export function optimiseSeatingForBehaviour(
  slots: DeskSlot[],
  cols: number,
  pupilById: Map<string, Pupil>
): { slots: DeskSlot[]; negativePairsRemaining: number; positivePairsCreated: number } {
  const grid = slots.map((s) => ({ ...s }));
  const movableIndices: number[] = [];

  grid.forEach((slot, idx) => {
    if (slot.kind === "pupil" && !pupilById.get(slot.pupilId)?.pinned) {
      movableIndices.push(idx);
    }
  });

  const pairScore = (arr: DeskSlot[]): { score: number; negs: number; poss: number } => {
    let score = 0;
    let negs = 0;
    let poss = 0;
    for (let i = 0; i < arr.length; i++) {
      const a = arr[i];
      if (a?.kind !== "pupil") continue;
      // Check right desk partner (even col paired with odd col)
      if (i % 2 === 0 && i + 1 < arr.length && Math.floor(i / cols) === Math.floor((i + 1) / cols)) {
        const b = arr[i + 1];
        if (b?.kind === "pupil") {
          const inf = getPairInfluence(a.pupilId, b.pupilId);
          if (inf === "negative") {
            score -= 10;
            negs++;
          } else if (inf === "positive") {
            score += 4;
            poss++;
          }
        }
      }
      // Check desk directly behind
      if (i + cols < arr.length) {
        const below = arr[i + cols];
        if (below?.kind === "pupil") {
          const inf = getPairInfluence(a.pupilId, below.pupilId);
          if (inf === "negative") score -= 3;
          else if (inf === "positive") score += 1;
        }
      }
    }
    return { score, negs, poss };
  };

  // Greedy pairwise swap improvement (deterministic, fast <2ms)
  let best = pairScore(grid);
  for (let pass = 0; pass < 3; pass++) {
    let improved = false;
    for (let a = 0; a < movableIndices.length; a++) {
      for (let b = a + 1; b < movableIndices.length; b++) {
        const idxA = movableIndices[a]!;
        const idxB = movableIndices[b]!;
        const tmp = grid[idxA]!;
        grid[idxA] = grid[idxB]!;
        grid[idxB] = tmp;
        const candidate = pairScore(grid);
        if (candidate.score > best.score) {
          best = candidate;
          improved = true;
        } else {
          grid[idxB] = grid[idxA]!;
          grid[idxA] = tmp;
        }
      }
    }
    if (!improved) break;
  }

  return {
    slots: grid,
    negativePairsRemaining: best.negs,
    positivePairsCreated: best.poss,
  };
}

export function applyRoomPreset(
  pupilIds: string[],
  rows: number,
  cols: number,
  preset: "pairs" | "rows" | "horseshoe" | "groups"
): DeskSlot[] {
  const total = rows * cols;
  const slots: DeskSlot[] = Array.from({ length: total }, () => ({ kind: "empty" }));
  const targetIndices: number[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      if (preset === "horseshoe") {
        if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) targetIndices.push(idx);
      } else if (preset === "groups") {
        if (c !== 3 && c !== 4) targetIndices.push(idx);
      } else if (preset === "rows") {
        targetIndices.push(idx);
      } else {
        // Standard pairs with realistic spare orange desks
        if (!(r === 0 && c === 6) && !(r === 2 && c === 5)) targetIndices.push(idx);
      }
    }
  }

  // Fill preferred indices first, then any remaining empty slots
  const used = new Set<number>();
  let pIdx = 0;
  for (const idx of targetIndices) {
    if (pIdx >= pupilIds.length) break;
    slots[idx] = { kind: "pupil", pupilId: pupilIds[pIdx]! };
    used.add(idx);
    pIdx++;
  }
  for (let i = 0; i < total && pIdx < pupilIds.length; i++) {
    if (!used.has(i)) {
      slots[i] = { kind: "pupil", pupilId: pupilIds[pIdx]! };
      pIdx++;
    }
  }
  return slots;
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (val: string | number) => {
    const str = String(val);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}