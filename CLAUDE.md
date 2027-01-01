# Sail Navigator – guide for AI assistants

A small 3D boating game for teaching Danish navigation students (afmærkning, kompas, kursretning, pejling, bestiksejlads). The owner teaches navigation and writes in Danish.

## Read first

- **[docs/beslutninger.md](docs/beslutninger.md)**: every decision, the version plan, open questions, and teaching data (kursretteskema format, deviation table, chart symbols). Check it before changing behaviour, and update it when a new decision is made.
- [README.md](README.md): how to run and deploy, file overview.

## Hard constraints

- Static site only: no backend, no build step, must run from any plain web host. Plain JavaScript ES modules + HTML/CSS. Three.js comes from jsDelivr via the importmap in `index.html`.
- Keep it small: no model, texture or audio files. Build geometry from primitives in code and compute as much as possible in the browser.
- Danish first, English optional: all visible text goes in `js/i18n.js` (both languages), never hard-coded in other files. Exception: exercise texts live in `js/tasks.js`, lesson texts in `js/lessons.js` and the questions of the quiz in `js/quiz-questions.js` (both languages) so the teacher edits them in one place. The load screen's few texts are in `index.html`, as it shows before any script has loaded.
- Must work on desktop, phone and tablet (touch controls, responsive HUD).
- Use the teaching terms and conventions from `docs/beslutninger.md` exactly (e.g. beh.K.rv, sejl.K.rv, st.K.rv, st.K.mv, st.K.dv; signs v+ ø−, BB− SB+; IALA region A).

## Conventions

- World units are metres. x = east, z = south (north is −z), y up, sea level 0. Headings are degrees true, clockwise from north.
- Pure logic (`terrain.js`, `boat.js`, `marks.js`, `nav.js`, `lights.js`, `traffic.js`, `colregs.js`, `bridge.js`, `noise.js`, `config.js`, `world-data.js`, `maps.js`, `lesson-world.js`, `lesson-coast.js`, `lesson-ships.js`, `meetings.js`, `lessons.js`, `quiz-questions.js`) has no Three.js or DOM imports, so it can be tested with Node.
- Load only what is needed at once: files only lessons use are imported in `lessonCode` in `js/main.js` (and preloaded from `index.html`; keep the two lists the same), and heavy things (chart raster, clouds) are built the first time they are shown.
- Buttons must not jump about: one that comes and goes stands last in its row.
- Boats are data in `js/config.js`.
- Questions of the quiz are our own: never copy them from the books, the teaching material or the real exam; use those only to check facts. `?view=quizcheck` shows them all with the answers.
- Hand-placed map features for the default seed live in `js/world-data.js`; marks are placed from them by rules in `js/marks.js`. Use `node tools/mapimage.mjs out.png` (or `--raw`) to see the map from above with a 100 m grid before placing things.
- Lessons (`?lesson=<id>`) run on their own small map, `js/lesson-world.js` (`node tools/mapimage.mjs out.png --lesson`), or on the coast map, `js/lesson-coast.js` (`--coast`), when the lesson has `map: 'coast'` in `LESSON_TITLES`. Both can also be sailed freely (`?map=training`, `?map=coast`, see `js/maps.js`). In tests, `sn.card()` presses the card's main button and `sn.card(n)` picks an answer.
- `?start=x,z,heading` and `?view=chart` help with testing specific spots in headless screenshots.
- Code and comments in English; user-facing text and project docs in Danish.

## Run and test

- F5 in VS Code or `npm start` → http://localhost:8080 (`tools/serve.mjs`, dev only).
- Logic can be tested with Node scripts that import the pure modules (`package.json` has `"type": "module"`).
- Preferred for checks in the running game: `node tools/probe.mjs --headless --url "?place=broen" skip 60 status events console shot out.png` (see the top of the file; `window.sn` is in `js/debug.js`). Add `--phone` for a phone as in the browser's developer tools (touch, sharp screen), and `tap "<selector>"` for a finger. In the teacher's own window (no `--headless`), only read (`status`, `notes`, `events`, `shot`) unless asked to change something.
- The teacher's comments on the chart: `node tools/probe.mjs notes`, or `--headless --profile notes` when that window is closed.
- Without the diagnostics: headless Chrome screenshot, e.g. `chrome --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=8000 --window-size=1280,800 --screenshot=out.png http://localhost:8080/`. Headless Chrome can't go narrower than ~500 px; for phone sizes, screenshot a page that embeds the game in a 390×844 iframe.

## Before every push

Run `node --check` on every file in `js/` and `tools/`, and load the page once (e.g. a headless screenshot) after the last change. A syntax error in any module stops the whole game on GitHub Pages.

## Web app (PWA)

`sw.js` lists every file to keep for offline use. When adding a file under `js/`, add it to `FILES` and bump `CACHE`. The worker is network-first, so online users always get the newest files. It asks the server for every file (`cache: 'no-cache'`), because GitHub Pages otherwise lets browsers reuse files for 10 minutes and mix old and new versions.

## Keeping docs current

When a decision changes or a version is finished, update `docs/beslutninger.md` (and the plan section in it) in the same change.
