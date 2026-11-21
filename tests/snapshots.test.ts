// Phase 1, check 2: a saved copy of what every skill produces today, for
// three seeded problems each. When a later phase changes a skill, the
// difference shows up here line by line. After a change the owner has
// approved, refresh the saved copies with:  npm run test:update
import { describe, expect, it } from "vitest";
import { GENERATORS, isInstance, withSeed } from "./helpers";

const SEEDS = [1, 2, 3];

describe("snapshots of current behavior", () => {
  for (const g of GENERATORS) {
    if (!isInstance(withSeed(1, g.run))) continue;
    it(g.name, async () => {
      const problems = SEEDS.map((seed) => ({ seed, instance: withSeed(seed, g.run) }));
      const file = g.name.replace(/[()]/g, "_").replace(/_$/, "");
      await expect(JSON.stringify(problems, null, 2) + "\n").toMatchFileSnapshot(`./snapshots/${file}.json`);
    });
  }
});
