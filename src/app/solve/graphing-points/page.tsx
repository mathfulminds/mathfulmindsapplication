"use client";

// Graphing Points: plot every point the problem asks for, then Check.
// Problems come four ways (a list, a table, a domain and range, a story);
// see docs/graphing-points-design.md. The buttons at the top pick one kind,
// or All for a mix. Domain and Range opens a menu of its three kinds.

import { type CSSProperties, useEffect, useState } from "react";
import GraphingActivity from "@/components/graph/GraphingActivity";
import DomainMenu, { DOMAIN_CHOICES, type DomainChoice } from "@/components/graph/DomainMenu";
import { type GraphProblem, type ProblemKind, domainProblem, generateGraphingProblem, makeGraphingProblem } from "@/lib/graph/graphingPoints";

type Choice = "all" | ProblemKind;
const CHOICES: [Choice, string][] = [
  ["all", "All"],
  ["list", "Points"],
  ["table", "Tables"],
  ["domain", "Domain and Range"],
  ["story", "Word problems"],
];

export default function GraphingPointsPage() {
  const [choice, setChoice] = useState<Choice>("all");
  const [domainForm, setDomainForm] = useState<DomainChoice>("mixed");
  const [problem, setProblem] = useState<GraphProblem | null>(null);
  const [count, setCount] = useState(0);
  // made in the browser only, so the page and the server agree
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- random, so made after the page loads
    setProblem(generateGraphingProblem());
  }, []);

  // a new problem of the chosen kind (All: a different kind from the last one)
  function next(c: Choice, form: DomainChoice, last?: ProblemKind) {
    setProblem(
      c === "all" ? generateGraphingProblem(last) : c === "domain" ? domainProblem(form === "mixed" ? undefined : form) : makeGraphingProblem(c)
    );
    setCount((n) => n + 1);
  }

  const pill = (active: boolean): CSSProperties => ({
    border: `1px solid ${active ? "var(--blue)" : "var(--line)"}`,
    borderRadius: 999,
    padding: "7px 16px",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
    background: active ? "var(--blue)" : "var(--card)",
    color: active ? "#fff" : "var(--ink)",
  });

  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "48px 24px 80px" }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 30, marginBottom: 8 }}>Graphing points</h1>
      <p style={{ color: "var(--ink-soft)", fontSize: 15, marginBottom: 16 }}>Plot every point on the graph, then press Check.</p>
      <div role="group" aria-label="Kind of problem" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 20 }}>
        {CHOICES.map(([c, label]) => {
          const active = c === choice;
          if (c === "domain") {
            const formName = DOMAIN_CHOICES.find(([f]) => f === domainForm)![1];
            return (
              <DomainMenu
                key={c}
                label={active && domainForm !== "mixed" ? `${label}: ${formName}` : label}
                buttonStyle={pill(active)}
                current={active ? domainForm : undefined}
                onPick={(f) => {
                  setChoice("domain");
                  setDomainForm(f);
                  next("domain", f);
                }}
              />
            );
          }
          return (
            <button
              key={c}
              type="button"
              aria-pressed={active}
              onClick={() => {
                if (active) return;
                setChoice(c);
                next(c, domainForm, problem?.kind);
              }}
              style={{ ...pill(active), cursor: active ? "default" : "pointer" }}
            >
              {label}
            </button>
          );
        })}
      </div>
      {problem ? (
        <GraphingActivity key={count} problem={problem} onNew={() => next(choice, domainForm, problem.kind)} />
      ) : (
        <div style={{ minHeight: 600 }} />
      )}
    </div>
  );
}
