# Real basemaps — no exceptions

An AI-generated "satellite-style" image has no coordinate reality behind it. It might look
right at a glance, but your state borders, city pins, and routes are projected from *real*
geographic data — they will not line up with an image that was never georeferenced to begin
with. That mismatch reads as broken (users notice a coastline in the wrong place, a border
crossing through the wrong terrain) even when every other part of the story is solid. So:
**always source real imagery**, fetched at the exact bounding box your projection uses.

## The free, no-API-key method: Esri World Imagery export

Esri's public ArcGIS REST sample server serves real satellite/aerial imagery for any bounding
box, rendered directly to a flat image — no account, no API key, no rate-limit trouble for
one-off fetches.

```
https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export
  ?bbox={lonMin},{latMin},{lonMax},{latMax}
  &bboxSR=4326
  &size={W},{H}
  &imageSR=4326
  &format=jpg
  &f=image
```

- `bbox` is plain lon/lat (`bboxSR=4326`), `imageSR=4326` keeps the output in an equirectangular
  (plate-carrée) projection — i.e. a simple linear lon/lat → pixel mapping, no distortion
  correction to account for.
- `size` is your exact `W,H` canvas dimensions from `story.jsx`.

**The critical part — make your projection formula and this bbox describe the *same*
rectangle.** If your world-space projection is (as in the `ca-tx-power-race` example):

```js
// x = (lon - LON_MIN) * SX,  y = (LAT_MAX - lat) * SY
const LON_MIN = -125.2, LAT_MAX = 42.6, SX = 92, SY = 108;
const W = 3000, H = 1880;
// → lonMax = W/SX + LON_MIN = -92.6,  latMin = LAT_MAX - H/SY = 25.2
```

then fetch exactly `bbox=-125.2,25.2,-92.6,42.6&size=3000,1880`. Pixel (0,0) in the returned
image is now precisely (lon=-125.2, lat=42.6) and pixel (3000,1880) is precisely
(lon=-92.6, lat=25.2) — which is exactly what the projection formula assumes. Every vector
you've projected with that formula (state outlines from Census/PublicaMundi GeoJSON, city
pins, routes) will land exactly on the real terrain feature it represents, with zero manual
alignment.

```bash
curl -G "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export" \
  --data-urlencode "bbox=-125.2,25.2,-92.6,42.6" \
  --data-urlencode "bboxSR=4326" \
  --data-urlencode "size=3000,1880" \
  --data-urlencode "imageSR=4326" \
  --data-urlencode "format=jpg" \
  --data-urlencode "f=image" \
  -o stories/<name>/assets/basemap.jpg
```

Work out your bbox algebraically from your projection constants *before* fetching — don't
guess-and-check. Getting `bbox`/`size` even slightly off from what the formula assumes is the
single most common way this goes wrong.

## Getting real vector geometry to match

For real administrative boundaries (state/country outlines) to project onto that imagery, pull
a public GeoJSON source — e.g.
`https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json`
for US states — and run your own small Node script to: extract the feature(s) you need, apply
the *same* `x = (lon - LON_MIN) * SX` / `y = (LAT_MAX - lat) * SY` projection, and decimate
points (keep a vertex only if it's some minimum pixel distance from the last kept one) to a
manageable count for a stylized SVG path. This gives an outline that's accurate, not hand-traced.

## Optional: a true "hybrid" look

Esri also serves a transparent reference layer with real place-name labels, roads, and
boundaries, meant to be composited over `World_Imagery` for a Google-Maps-"Hybrid" style look:

```
https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/export
  ?bbox=...&bboxSR=4326&size=...&imageSR=4326&format=png32&transparent=true&f=image
```

Same bbox/size as your imagery fetch. Use this if you want Esri's own labels baked into the
basemap texture — but if your story already draws its own city labels and callouts (as most
will, styled to match the dashboard), skip this: two label systems in different fonts/sizes
tends to read as cluttered rather than "hybrid." Plain `World_Imagery` plus your own vector
overlay is the more common and cleaner choice.

## What NOT to do

- Don't call an image-generation model for "a satellite view of X" and ship it as the basemap.
  It's fine as a placeholder while you're still deciding on a look, but replace it with real
  imagery before delivering — flag this explicitly to the user if you do use one temporarily.
- Don't eyeball-align a real vector overlay onto an ungeoreferenced image "close enough." Either
  the image is georeferenced to your exact bbox, or the overlay won't line up under zoom.
- If the user supplies their own basemap (a scan, a floor plan, a stylized board), this rule
  doesn't apply the same way — that's a deliberate non-satellite basemap, not a substitute for
  one. The rule is specifically: when the subject is real-world geography, the imagery must be real.
