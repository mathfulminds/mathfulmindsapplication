/// <reference types="vite/client" />
// Shared by the tests: a repeatable source of "random" numbers, and the
// list of every problem generator in the app.
import { vi } from "vitest";
import type { SolverInstance } from "@/lib/skills/types";

// mulberry32: the same seed always gives the same sequence.
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Runs fn with Math.random replaced by a seeded sequence.
export function withSeed<T>(seed: number, fn: () => T): T {
  const spy = vi.spyOn(Math, "random").mockImplementation(seeded(seed));
  try {
    return fn();
  } finally {
    spy.mockRestore();
  }
}

export function isInstance(v: unknown): v is SolverInstance {
  return !!v && typeof v === "object" && Array.isArray((v as SolverInstance).steps) && "initialRow" in (v as object);
}

// Every `generate…` export in src/lib/skills and src/lib/demo, found
// automatically so a new skill is covered without touching the tests.
// Generators that take an option are run once per option.
const OPTIONS: Record<string, unknown[]> = {
  "oneStepRational.generateOneStepRational": ["fraction", "decimal"],
  "oneStepRational.generateOneStepRationalInstance": ["fraction", "decimal"],
  "nonIntegerSolutions.generateNonIntegerEquation": [undefined, "fraction", "decimal"],
  "nonIntegerSolutions.generateNonIntegerInstance": [undefined, "fraction", "decimal"],
  "nonIntegerSolutionsInequalities.generateNonIntegerInequality": [undefined, "fraction", "decimal"],
  "nonIntegerSolutionsInequalities.generateNonIntegerInequalityInstance": [undefined, "fraction", "decimal"],
  "systemsElimination.generateElimination": [undefined, "direct", "scaleOne", "scaleBoth"],
  "systemsElimination.generateEliminationInstance": [undefined, "direct", "scaleOne", "scaleBoth"],
};

export interface Generator {
  name: string; // "twoStepEquations.generateTwoStepInstance" (+ "(decimal)")
  run: () => unknown;
}

const modules = {
  ...import.meta.glob("../src/lib/skills/*.ts", { eager: true }),
  ...import.meta.glob("../src/lib/demo/*.ts", { eager: true }),
} as Record<string, Record<string, unknown>>;

export const GENERATORS: Generator[] = Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b))
  .flatMap(([path, mod]) => {
    const file = path.split("/").pop()!.replace(/\.ts$/, "");
    return Object.entries(mod)
      .filter(([key, value]) => /^generate/.test(key) && typeof value === "function")
      .sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([key, value]) => {
        const id = `${file}.${key}`;
        const fn = value as (arg?: unknown) => unknown;
        return (OPTIONS[id] ?? [undefined]).map((opt) => ({ name: opt === undefined ? id : `${id}(${String(opt)})`, run: () => fn(opt) }));
      });
  });
