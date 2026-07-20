# Media exhibits (both modes)

Media block types, file handling, and publication cautions shared by both modes.

## Kinds

- **`image`** — single photo, caption + credit.
- **Photo gallery** — multi-photo click-through (single block, owner adds N photos).
- **`video`** — local file (H.264/AAC MP4), poster image, click-to-play.
- **YouTube embed** — **click-to-load**: render a local poster/placeholder until the
  reader clicks, then inject the iframe. Keeps pages self-contained offline.
- **`audio`** — voice memos, calls; `preload="metadata"`, explicit play button.
- **`ba`** — before/after comparison: two images under a clip-path slider.
- **`chat`** — typed message bubbles (screenshot-style conversations as structured data,
  not images, so they stay editable and accessible).

**Implementation status (2026-07-20):** the vendored story-scroll engine (v1) ships
`image`/`video`/`audio`/`ba`/`chat`; the recharge-3d v2 engine adds **galleries**
(media arrays cycled with ‹ › arrows). **YouTube click-to-load exists in neither yet**
— it's contract, pending the step-2 build. Don't imply a template already does a kind
it doesn't; the placeholder pattern covers the gap honestly.

## Graceful fallback — the site never looks broken

A missing media file renders a **labeled placeholder naming the expected path** (e.g. a
dashed "EVIDENCE SLOT — media/farm-aerial.jpg" box), never a broken element. This is what
lets an owner draft a story before all media exists.

## File prep & conventions

- Images: web-size, ~1800px on the long edge.
- Video: H.264/AAC MP4; give every video a poster frame.
- Narration/voice audio: mono ~64 kbps MP3.
- **Filename discipline is the #1 owner error**: prefer a pick-and-copy flow (file picker
  copies into `media/` and sets `src` automatically). If the owner copies manually, names
  must match exactly.
- Media loading must be user-gesture-safe: `preload="metadata"` for audio,
  `preload="none"` for big video; audio playback starts only after the start-gate tap.

## Publication cautions

- **Consent / legal review before publishing** any exhibit involving identifiable people,
  private communications, medical situations, or active litigation. Note which files need
  review in the delivery README — don't silently publish them.
- **Host file-size limits** — e.g. Cloudflare Pages rejects files over 25 MB; compress or
  externally host large video.
- Personal/sensitive source media never gets committed to a public repo — stories keep
  media local/co-deployed, and any *template or engine* committed publicly carries dummy
  content only.
