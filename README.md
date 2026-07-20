# Story-Map-Visuals

Build **cinematic, narrated story maps with data visualizations** — a scrollytelling / flyover experience over a map, with chapter-by-chapter dashboards, charts, and optional voiceover — and compile it to **self-contained HTML you can host anywhere**.

It ships with:

- **`engine/`** — a small, dependency-free timeline + sprite engine (a `Stage` that scales to any screen, `Sprite` time-slices, easing/tween helpers, and a playback bar). This is generic and reusable.
- **`stories/`** — each story is a folder: one `story.jsx` (your chapters, map layers, and charts), a `config.json` (titles + branding), and `assets/` (basemap image + optional narration audio).
- **`build/`** — a config-driven build that inlines fonts/React and emits both a **single self-contained `.html`** and a **fast multi-file folder** (assets streamed separately). No server or framework required.
- **`.claude/skills/story-map/`** — a **Claude skill**: a prompted guide that walks you (with Claude) from a brief to a finished, deployed story map. See "Make a new story" below.

The included example, **`water-abundance`**, is a fully narrated California water-infrastructure tour (9 chapters, satellite basemap, 11 voiceover tracks) — a working reference to copy from.

![Story Map build process](.claude/skills/story-map/reference/process-diagram.svg)

---

## Quickstart

```bash
npm install
npm run build:water      # builds the example -> dist/
npm run serve            # preview at http://localhost:8080/water-abundance.html
```

`npm run build:water` produces:

- `dist/water-abundance.html` — one self-contained file (~2.8 MB). Drag it onto any host.
- `dist/water-abundance/` — `index.html` (~480 KB) + `basemap.jpg` + `audio/` (loads faster; upload the folder).

To build a different story: `node build/build.mjs <story-name>` (add `--single` or `--multi` to emit just one form).

---

## What you get in the page

- A **"Begin with sound" start screen** (the one tap iOS requires to enable audio; it also requests fullscreen and starts the story from the top).
- **Web-Audio narration** that plays through iPhone speakers even on silent/vibrate, with a **mute toggle**.
- A **flyover camera**, chapter rail, scrubbable playback bar, and per-chapter dashboards.
- **Mobile-aware**: big touch controls, a "rotate to landscape" hint on phones only, safe-area insets.
- **Every visit starts from the beginning** (no resuming mid-story).

---

## Make a new story

The fastest path is with **Claude + the bundled skill**. Open this repo in Claude Code (or any agent that reads `.claude/skills/`) and say, for example:

> "Use the story-map skill to make a story map about \<subject\>, with \<these data points / metrics\>, over \<this map\>."

**Install it globally** (so it's available in every project, not just this repo) by copying it into your user skills folder:

```bash
cp -r .claude/skills/story-map ~/.claude/skills/story-map     # macOS / Linux
# Windows (PowerShell):  xcopy /E /I .claude\skills\story-map "$env:USERPROFILE\.claude\skills\story-map"
```

The skill (`.claude/skills/story-map/SKILL.md`) guides the whole flow — see the diagram above,
or in full at `.claude/skills/story-map/reference/process-diagram.svg`: gather the brief (including
whether you want charts/diagrams, interactivity, a spreadsheet ingested, a narrative source cited
per card, voiceover, music, or an admin edit mode) → scaffold `stories/<name>/` → source a
**real** basemap (never AI-generated, see `.claude/skills/story-common/reference/basemap.md`) → author chapters and charts
against the engine → build, preview, deploy.

Prefer to do it by hand? Copy `stories/water-abundance/` to `stories/<name>/`, edit `config.json`, replace `assets/basemap.jpg` (and `assets/audio/*.mp3` if you want voiceover), and rewrite `story.jsx`. The engine API and story structure are documented in **`.claude/skills/story-map/reference/data-model.md`**, chart patterns in **`reference/chart-recipes.md`**, real-basemap sourcing in **`reference/basemap.md`**, and optional add-ons (voiceover preview workflow, music, admin edit mode, source-linked cards, spreadsheet ingestion, interactivity) in **`reference/optional-features.md`**.

---

## Deploy

The output is static — host it on **Cloudflare Pages, GitHub Pages, Netlify, S3**, or any static server. For Cloudflare Pages: dashboard → Workers & Pages → Create → Pages → Upload assets → drop the `dist/<story>/` folder (or the single `.html`) → Deploy. Full notes (incl. iPhone "Add to Home Screen" for true fullscreen) in `.claude/skills/story-common/reference/deploy.md`.

---

## Project layout

```
engine/animations.jsx        generic timeline + sprite + Stage engine
stories/<name>/
  ├─ story.jsx               your chapters, map layers, dashboards (attaches window.<AppGlobal>)
  ├─ config.json             title, start-gate copy, optional support "ticket" (label + url)
  └─ assets/
     ├─ basemap.jpg          the map image
     └─ audio/narration-*.mp3   optional voiceover, one clip per segment id
build/build.mjs              config-driven build -> dist/ (single file + folder)
build/serve.mjs              tiny static preview server
examples/                    a prebuilt single-file example you can open immediately
.claude/skills/story-map/   the skill + reference docs
```

## License

MIT — see `LICENSE`. Contributions welcome: new stories, new chart recipes, new basemap styles, and engine improvements. The `water-abundance` example's content/branding is illustrative; swap it for your own.
