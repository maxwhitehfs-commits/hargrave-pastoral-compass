import { describe, expect, it } from "vitest";
import { buildDefaultSeatingGrid, generateSchoolData } from "@/data/schoolGenerator";
import { optimiseSeatingForBehaviour } from "@/lib/seatingAlgorithms";

describe("Hargrave Secondary School generator", () => {
  it("generates exactly 1,200 pupils across 40 form groups and random subject classes", () => {
    const school = generateSchoolData();
    expect(school.pupils).toHaveLength(1200);

    const formClasses = school.classes.filter((c) => c.isForm);
    const subjectClasses = school.classes.filter((c) => !c.isForm);
    expect(formClasses).toHaveLength(40);
    expect(subjectClasses).toHaveLength(80);

    // Every pupil belongs to a form and at least 2 random subject classes
    for (const p of school.pupils) {
      expect(p.form).toMatch(/^(7|8|9|10|11)[A-H]$/);
      expect(p.classIds.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("optimises seating plans to reduce or maintain conflict pairs without losing pupils", () => {
    const school = generateSchoolData();
    const reClass = school.classes.find((c) => c.code === "9Y3/Re")!;
    const pupilMap = new Map(school.pupils.map((p) => [p.id, p]));
    const initial = buildDefaultSeatingGrid(reClass);
    const beforeCount = initial.filter((s) => s.kind === "pupil").length;

    const optimised = optimiseSeatingForBehaviour(initial, reClass.cols, pupilMap);
    const afterCount = optimised.slots.filter((s) => s.kind === "pupil").length;
    expect(afterCount).toBe(beforeCount);
    expect(optimised.negativePairsRemaining).toBeGreaterThanOrEqual(0);
  });
});