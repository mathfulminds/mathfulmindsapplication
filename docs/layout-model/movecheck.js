// Model check: walks both problems (with a wrong answer first on each
// question, opening and closing Why? now and then) and reports every piece of
// work that moved, even by a fraction of a pixel, and what was clicked.
window.__moveCheck = async function (openWhy) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pos = () => {
    const out = {};
    document.querySelectorAll(".row").forEach((row) => {
      row.querySelectorAll(".math .ver.cur .katex, .math .pairs .katex").forEach((el, k) => {
        const r = el.getBoundingClientRect();
        out[row.id + ":" + el.textContent + ":" + k] = [r.left, r.top + scrollY];
      });
    });
    return out;
  };
  const moved = [];
  let before;
  const cmp = (label) => {
    const after = pos();
    for (const k in before) {
      if (!(k in after)) continue;
      const dx = after[k][0] - before[k][0], dy = after[k][1] - before[k][1];
      if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) moved.push(`${label}: ${k.split(":").slice(0, 2).join(" ")} moved ${dx.toFixed(1)}, ${dy.toFixed(1)}`);
    }
    before = after;
  };
  for (const prob of ["two", "quad"]) {
    document.querySelector(`[data-prob=${prob}]`).click();
    await sleep(80);
    before = pos();
    for (let s = 0; s < 12; s++) {
      for (const b of [...document.querySelectorAll(".choice")]) {
        if (document.querySelector(".choice.ok")) break;
        b.click(); await sleep(30); cmp(`${prob} q${s + 1} pick`);
        const g = document.getElementById("got");
        if (g) { g.click(); await sleep(30); cmp(`${prob} q${s + 1} understood`); }
      }
      if (openWhy && s % 3 === 1) {
        const w = [...document.querySelectorAll(".why")].find((x) => getComputedStyle(x).visibility !== "hidden");
        if (w) { w.click(); await sleep(30); cmp(`${prob} q${s + 1} open Why?`); document.body.click(); await sleep(30); cmp(`${prob} q${s + 1} close Why?`); }
      }
      const n = document.querySelector("#buttons [data-b=next]");
      if (!n) break;
      n.click(); await sleep(30); cmp(`${prob} q${s + 1} next`);
    }
  }
  return { width: innerWidth, moves: moved.length, first: moved.slice(0, 8) };
};
