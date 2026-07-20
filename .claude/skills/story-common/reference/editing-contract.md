# Editing contract (both modes)

What "the owner can edit this story without code" means, in either mode. Source of the
product decision: `docs/platform-requirements.md`. Mode-specific implementations:
story-scroll's `#edit` visual editor (see its SKILL.md) and story-map's admin edit mode +
Director panel (see `../../story-map/reference/optional-features.md`).

## What must be editable

- **Card text AND numbers** — narrative copy, KPI/stat values, chart rows. Numbers are
  content, not code.
- **Media** — swap/add/remove exhibits, edit captions and credits.
- **Order** — add / delete / reorder chapters. Any global structure indexed by chapter
  (pins, lines, camera anchors) must be **remapped on every insert/delete/swap** — the
  classic corruption bug in both modes.
- **Camera** — where the story flies per chapter (place picker / lat-lon / zoom, live
  preview). In story-map this includes Director timing (dwell, transition, zoom-out).
- **Basemap style** — hybrid aerial ⇄ simpler base switch after creation (see
  `basemap.md`).
- **Cover/gate** — kicker, title, subtitle, button text, background media + opacity.

## Gating

- Edit mode is **password/soft-gated** — a convenience gate for casual editing, *never*
  real access control; never imply it's secure.
- Edit affordances (pencil button etc.) render only on `file://` / `localhost` — a public
  deploy must not advertise an edit surface.
- **Live-site editing** (the deployed reference: recharge-3d on the kevin-water worker):
  an `/admin` sign-in (worker-held token) reveals the pencil on the live domain;
  **Publish** writes the story to KV (previous version kept for one-step revert) and
  media uploads go to object storage — the deployed data file becomes the fallback,
  KV wins. This is the pattern to follow when a story needs owner editing *after*
  deploy without a local checkout.

## Draft → publish

- Every change re-renders live and auto-saves as a **draft to localStorage** (drafts are
  per-browser; visitors never see them).
- **Publish exports the story data** — as the rewritten data file (File System Access API
  with download fallback) and/or a JSON export — so edits can be committed back into the
  story source. Edits must not be trapped in one browser's localStorage.

## Safety rules (mandatory)

- **Empty-payload guard**: refuse to write/export if the serialized story is
  empty/implausibly short (length + marker + chapters.length > 0). A page error must
  never wipe the data file.
- Keep a `*.backup.js` (or equivalent) beside the data file.
- The engine **fails soft** if the data file is missing/corrupt: console message and a
  visible hint, never a white screen.
- Editor panel state must be remapped on add/delete/reorder or the panel silently edits
  the wrong chapter.
