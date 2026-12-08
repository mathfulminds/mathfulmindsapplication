"use client";

import StepSolver from "@/components/solver/StepSolver";
import { generateSubstitutionInstance } from "@/lib/skills/systemsSubstitution";

export default function SystemsSubstitutionPage() {
  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "48px 24px 80px" }}>
      <h1
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 30,
          marginBottom: 8,
        }}
      >
        Solving systems of equations: substitution
      </h1>
      <p style={{ color: "var(--ink-soft)", fontSize: 15, marginBottom: 32 }}>
        The goal is to isolate, substitute, and solve.
      </p>
      <StepSolver generate={() => generateSubstitutionInstance()} skillName="Systems of equations: substitution" />
    </div>
  );
}
