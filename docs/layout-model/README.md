# Layout model (settled with the owner, 2026-12-02)

`index.html` is the clickable model the owner approved; build the solver layout to it. `movecheck.js` and `check.js` are the checks used on it (nothing moves; nothing reaches the multiple choice).

To open it: copy this folder to `public/__model/`, copy `node_modules/katex/dist/katex.min.css`, `katex.min.js` and the `fonts/` folder next to it, run the dev server, and go to `/__model/index.html`. Do not leave it in `public/` when merging, or it ships on the live site.
