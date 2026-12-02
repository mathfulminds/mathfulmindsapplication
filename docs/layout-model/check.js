// Model check: walks both problems, leaving every Why? unopened (so each shows
// "N new"), and reports any action or Why? button that reaches into the
// multiple-choice column.
window.__overlapCheck = async function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const answer = async () => {
    for (const b of [...document.querySelectorAll(".choice")]) {
      if (document.querySelector(".choice.ok")) break;
      b.click(); await sleep(30);
      const g = document.getElementById("got");
      if (g) { g.click(); await sleep(30); }
    }
  };
  const out = [];
  for (const prob of ["two", "quad"]) {
    document.querySelector(`[data-prob=${prob}]`).click();
    await sleep(80);
    for (let s = 0; s < 12; s++) {
      await answer(); await sleep(40);
      const mcq = document.querySelector(".mcq").getBoundingClientRect().left;
      document.querySelectorAll(".acts .a").forEach((a) => {
        if (getComputedStyle(a).visibility === "hidden") return;
        a.querySelectorAll(".t, .why").forEach((el) => {
          if (getComputedStyle(el).visibility === "hidden") return;
          const r = el.getBoundingClientRect();
          if (r.right > mcq - 4) out.push(`${prob} step ${s + 1}: "${el.textContent}" reaches ${Math.round(r.right)}, choices start at ${Math.round(mcq)}`);
        });
      });
      const n = document.querySelector("#buttons [data-b=next]");
      if (!n) break;
      n.click(); await sleep(40);
    }
  }
  return { width: innerWidth, problems: [...new Set(out)].slice(0, 6) };
};
