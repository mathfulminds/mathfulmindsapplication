"use client";

// The Domain and Range button: it opens a drop-down menu of the three kinds
// of problem (or all three mixed). Used on the practice page and on "Solve
// your own problem".

import { type CSSProperties, useState } from "react";
import type { DomainForm } from "@/lib/graph/graphingPoints";

export type DomainChoice = DomainForm | "mixed";

export const DOMAIN_CHOICES: [DomainChoice, string][] = [
  ["mixed", "All three, mixed"],
  ["map", "Mapping diagram"],
  ["sets", "Domain and range sets"],
  ["relation", "Relation"],
];

export default function DomainMenu({
  label,
  buttonStyle,
  current,
  onPick,
  className,
}: {
  label: string;
  buttonStyle: CSSProperties;
  current?: DomainChoice; // the one being practiced, shown with a check
  onPick: (c: DomainChoice) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      <button type="button" className={className} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} style={buttonStyle}>
        {label}
        <span aria-hidden="true" style={{ display: "inline-block", marginLeft: 6, fontSize: 10, transform: open ? "rotate(180deg)" : "none" }}>
          ▼
        </span>
      </button>
      {open && (
        <>
          {/* a click anywhere else closes the menu */}
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 40 }} />
          <div
            role="menu"
            style={{
              position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 41, minWidth: 220,
              background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12, padding: 6,
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
            }}
          >
            {DOMAIN_CHOICES.map(([c, text]) => (
              <button
                key={c}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onPick(c);
                }}
                style={{
                  display: "flex", justifyContent: "space-between", width: "100%", textAlign: "left", gap: 12,
                  padding: "9px 12px", border: 0, borderRadius: 8, fontSize: 14, cursor: "pointer",
                  background: c === current ? "#eef3fa" : "transparent", color: "var(--ink)", fontWeight: c === current ? 700 : 400,
                }}
              >
                {text}
                {c === current && <span style={{ color: "var(--blue)" }}>✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </span>
  );
}
