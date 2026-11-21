// Phase 1, check 1: every problem generator, run many times with seeded
// random numbers. A generator must never crash, and every question it makes
// must have a correct choice, no repeated choices, and a mistake label
// (misconceptionTag) on every wrong choice.
import { describe, expect, it } from "vitest";
import { GENERATORS, isInstance, withSeed } from "./helpers";
import { KNOWN_PROBLEMS } from "./knownProblems";

const RUNS = 300;

function problemsIn(instance: { steps: { stepId: string; choices: { text: string; isCorrect: boolean; misconceptionTag: string | null }[] }[] }): string[] {
  const out: string[] = [];
  for (const step of instance.steps) {
    if (!step.choices.some((c) => c.isCorrect)) out.push(`${step.stepId}: no correct choice`);
    const texts = step.choices.map((c) => c.text);
    if (new Set(texts).size !== texts.length) out.push(`${step.stepId}: duplicate choice text`);
    if (step.choices.some((c) => !c.isCorrect && !c.misconceptionTag)) out.push(`${step.stepId}: wrong choice without a misconceptionTag`);
  }
  return out;
}

describe("generators", () => {
  it("finds the generators", () => {
    expect(GENERATORS.length).toBeGreaterThan(60);
    expect(GENERATORS.filter((g) => isInstance(withSeed(1, g.run))).length).toBeGreaterThan(30);
  });

  for (const g of GENERATORS) {
    it(`${g.name}: ${RUNS} seeded runs`, () => {
      // kind of problem -> one example ("seed 12, step_id: ...")
      const found = new Map<string, string>();
      for (let seed = 1; seed <= RUNS; seed++) {
        const result = withSeed(seed, g.run); // (a crash fails the test here)
        if (!isInstance(result)) continue;
        for (const p of problemsIn(result)) {
          // step ids with a number in them ("clear_left_2") count as one kind
          const kind = p.replace(/\d+/g, "N");
          if (!found.has(kind)) found.set(kind, `seed ${seed}, ${p}`);
        }
      }
      // Problems that existed before the redesign started are listed in
      // knownProblems.ts (to be fixed in a later phase, with the owner's
      // approval). Anything not on that list fails.
      const known = new Set(KNOWN_PROBLEMS[g.name] ?? []);
      const fresh = [...found].filter(([kind]) => !known.has(kind)).map(([, example]) => example);
      expect(fresh, "new problems").toEqual([]);
      // ...and a listed problem that no longer happens must be taken off
      // the list, so the list stays honest.
      const gone = [...known].filter((kind) => !found.has(kind));
      expect(gone, "listed in knownProblems.ts but no longer happening").toEqual([]);
    });
  }
});
