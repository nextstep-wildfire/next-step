# Hero film brief

## The film: one home, then the street
Ten seconds, 240 frames at 24 fps, plays once, rests on the last frame. Fictional Palisades-style hillside street, no real address.

| Time | Picture |
|---|---|
| 0 to 1.5 s | One burned lot, grey dawn. Camera almost still. |
| 1.5 to 5 s | Same view. Cleared briefly, framed, roofed. |
| 5 to 8 s | Camera rises and pulls back. Neighbors at different stages. Green returns, evening comes. |
| 8 to 10 s | The whole street and the sea at dusk. Most homes lit, two framing, one bare. Rest. |

Why: the wide shot becomes the payoff, the opening is one lot instead of a whole burned street, and bare lots stay mostly out of view. Do not promise that everyone is rebuilt.

Never: flames, embers, people, personal belongings, real brands or addresses. Ash, charred trees and burned car shells are allowed, kept quiet.
It must look like real footage, never animated or like a game. If it cannot, say so plainly.

## State
- The new camera move is **not built**. `camera_at` in `scene.py` is still the old fly-in.
- Start from the fixed camera in `ideas.py` (idea C: about (-9.5, 17.5, street height + 4.4), looking at (11, 42), 30 mm) and end near the wide drone position (about (.5, -30, 19), pitch -7, 27 mm). Pull-back path untested: check poles, lamps, trees and vehicles near it.
- Unfinished lots at the end: `HOLD` in `scene.py`, off unless the variable `IDEA2` is set. Tested at 640x360. Choose the lots for the new last frame. The hero home is the right-side lot at y = 38 (index 1).
- `PORTRAIT` exists but does nothing yet. Phones need their own framing: 375 px today is a crop that loses the street.

## Known problems to fix
1. Vehicles look like toys closer than about 45 m. The blue toilets and green dumpsters look plain.
2. Cleared lots are flat, tan and all bare at once. They need different timing, ruts, damp soil. Loose lumber is one repeated scatter.
3. Day sky dissolves into dusk. The sunset should climb from the horizon.
4. Palms stay brown too long. Hill shrubs are evenly spaced.
5. Text: white headline passes 3:1 on median in all animatic frames (lowest 3.29), but the smaller line was below 4.5:1 in 119 of 121 frames, as low as 2.7. Fix it in the sky and grade. No gradient, panel or scrim on the page. Re-measure for the new camera, at the real text positions.
6. Flicker and pops were only checked on every second frame at 640x360, never at full rate. CPU and Metal renders may differ slightly: use one device for the whole film.
7. Memory builds up over a long run: 17 GB of swap after about 30 frames with persistent data on. Keep it off (the default) and use `batch.sh`.

## Measured
- M2 Pro GPU, 1600x900, 192 samples: 50.5 to 69.2 s a frame, 58.6 s on average over five frames of the old move. CPU time is not measured. Peak memory up to about 8.5 GB at 640x360.

## Run
- Blender 5.3.0. Set `BLENDER` to its path on Linux.
- `python3 fetch_assets.py` downloads 236 CC0 files, about 1.5 GB, from dl.polyhaven.org, checked by md5.
- `./run.sh out/test 20,112,239 --w 960 --h 540 --spp 48` renders and grades. `./batch.sh out/final 0 239 1 20 --w 1600 --h 900 --spp 192` is resumable: it skips frames that exist.
- `tools/sheets.py <folder>` makes contact sheets and lists the largest frame-to-frame changes. `tools/contrast.py <png...>` measures white text contrast in bands; check them against the page.
- Scene time t is frame / 239. `scene.apply(t)` sets everything. Geometry is built in code (`geo`, `house`, `detail`), materials in `mats`, finish in `grade`.
- `gate1-first` are the first stills (rejected as not real enough). `gate1` are the rebuilt ones: the current direction, never formally approved.

## Page
`dev/concepts-3d/hero3.html` and `hero3.js`, with a rough film inside. Preview: `node dev/concepts-3d/serve.mjs 8793`, then /dev/concepts-3d/hero3.html.
- Full-bleed muted inline video, transparent nav, real headline, the line under it, Start, Skip, honesty line visible on phones (now a dark strip below the film).
- Finished-home still for reduced motion, data saver, blocked autoplay, failed video and no JavaScript. Only Skip and the normal run were tested.
- Budget: desktop under 6 MB, phone under 3 MB, plus poster.
- Design: Instrument Sans at regular weight, one ink (#1B1916), one paper (#F4F1EA), 4 px corners, nothing under 15 px, contrast AA. No gradients, glows, blur, section labels, pills, icons in circles. Copy is plain: no em or en dashes, no exclamation marks, no promises of money or outcomes.
- The live landing (`public/`) is not touched. The film is meant for it later, after review by survivors and the partner.

## Delivery
Push only to `feature/hero-video`. No pull request, no main, no deploy. Run `node tests/run.mjs`. Commit the finished videos and poster, not frames. Write what changed, what was run and what was not in `dev/hero-render/REPORT.md`.
