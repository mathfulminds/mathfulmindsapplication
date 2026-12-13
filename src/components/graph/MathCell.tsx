"use client";

// One box of a table the student types into, built on MathLive like the main
// problem box: typing "/" builds a stacked fraction right in the box, and a
// space before it keeps a mixed number together ("-6 1/2" shows as -6 1/2,
// not 61 over 2). The value is LaTeX, which parseNumber reads.
//
// MathLive is a browser-only web component, so it's loaded in useEffect.

import { useEffect, useRef } from "react";

interface Field extends HTMLElement {
  value: string;
  [option: string]: unknown;
}

export default function MathCell({
  value,
  label,
  onChange,
  onEnter,
  width = 100,
}: {
  value: string;
  label: string;
  onChange: (latex: string) => void;
  onEnter: () => void;
  width?: number;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<Field | null>(null);
  // the latest callbacks, so the listeners attached once never go stale
  const cb = useRef({ onChange, onEnter });
  useEffect(() => {
    cb.current = { onChange, onEnter };
  });

  useEffect(() => {
    let cancelled = false;
    let field: Field | null = null;
    (async () => {
      const { MathfieldElement } = await import("mathlive");
      if (cancelled || !hostRef.current) return;
      MathfieldElement.fontsDirectory = null;
      MathfieldElement.soundsDirectory = null;
      field = new MathfieldElement() as unknown as Field;
      field.setAttribute("aria-label", label);
      field.addEventListener("input", (e: Event) => {
        if ((e as InputEvent).inputType === "insertLineBreak") {
          cb.current.onEnter();
          return;
        }
        cb.current.onChange(field!.value);
      });
      // One space is all a mixed number needs ("6 1/2"): a space at the
      // start, or right after another space, is ignored.
      field.addEventListener(
        "keydown",
        (e: Event) => {
          const ke = e as KeyboardEvent;
          if (ke.key !== " ") return;
          const f = field as unknown as { position: number; getValue: (a: number, b: number, format: string) => string };
          const pos = f.position;
          const before = pos > 0 ? f.getValue(pos - 1, pos, "latex").trim() : "";
          if (pos === 0 || before === "\\," || before === "") {
            ke.preventDefault();
            ke.stopImmediatePropagation();
          }
        },
        { capture: true }
      );
      hostRef.current.appendChild(field);
      // options can only be set once the field is on the page
      requestAnimationFrame(() => {
        if (!field) return;
        field.mathVirtualKeyboardPolicy = "manual";
        field.popoverPolicy = "off";
        field.menuItems = [];
        field.smartFence = false;
        // a space is kept, so "-6 1/2" stays a mixed number
        field.mathModeSpace = "\\,";
        field.value = value;
      });
      fieldRef.current = field;
    })();
    return () => {
      cancelled = true;
      field?.remove();
      fieldRef.current = null;
    };
    // made once; later values come in through the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // a value set from outside (an example loaded, a row cleared)
  useEffect(() => {
    const f = fieldRef.current;
    if (f && f.value !== value) f.value = value;
  }, [value]);

  return (
    <div ref={hostRef} className="math-cell-host" style={{ width }}>
      <style>{`
        .math-cell-host math-field {
          display: block;
          width: 100%;
          box-sizing: border-box;
          min-height: 40px;
          font-size: 18px;
          padding: 4px 6px;
          border: none;
          background: transparent;
          color: var(--ink);
          text-align: center;
          --caret-color: var(--blue);
          --selection-background-color: rgba(46,111,163,0.18);
          --contains-highlight-background-color: transparent;
        }
        .math-cell-host math-field:focus-within { outline: 2px solid var(--blue); outline-offset: -2px; }
        .math-cell-host math-field::part(virtual-keyboard-toggle),
        .math-cell-host math-field::part(menu-toggle) { display: none; }
        .math-cell-host math-field::part(content) { justify-content: center; }
      `}</style>
    </div>
  );
}
