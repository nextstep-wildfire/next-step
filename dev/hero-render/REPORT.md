# Hero film report, November 30, 2026

Two finished films are on `dev/concepts-3d/hero3.html`, branch `feature/hero-video`. Not merged, not deployed, the live landing is untouched.

| | Desktop | Phone |
|---|---|---|
| File | `hero.mp4` | `hero-phone.mp4` |
| Size | 1920x1080, 5.78 MB (limit 6) | 1080x1920, 2.90 MB (limit 3) |
| Length | 240 frames, 24 fps, 10.0 s | 240 frames, 24 fps, 10.0 s |
| Encoding | H.264 High 4.1, yuv420p, bt709, two pass | same |
| Render | 192 samples, Modal L40S, OptiX, commit 6f8e709 | same |

## Does it look like real footage?
My judgment, from stills and frame sheets: mostly yes. The dusk street and the finished home are the strongest and read as footage. Weaker, said plainly:
- The rebuild is a time lapse. Walls, roofs and plants step in from one frame to the next. That is how a time lapse looks, but nobody will think it is one continuous shot.
- The change from day to sunset takes about a second and is stylised, clearest from 6 to 7 s.
- The sky behind the words is held darker than a camera would, so white text can be read. The burned opening looks gloomy because of it.
- Close up, some construction pieces are simple shapes and the ground between lots is dark and plain.
- On the phone, the lot at the bottom right of the last frame is an empty dark lawn.

## What changed
- `modal_render.py`: retries 0, containers close 2 s after their last frame. `split()` is unchanged, its TODO is still there.
- `scene.py`: end camera aimed higher so the horizon sits under the words, two extra passes for the sky, concrete walls that close a torn bank beside the steps, glossy bags hidden. `house.py`: lamps in the smaller wings, so the near left home is lit.
- `grade.py`: the old brightness ceiling greyed the clouds. Now the sky's own light is burned in broadly before the film curve, sea and headland follow the sunset, day is brighter, blacks have a small lift. A dotted leaf mask and a cyan edged lantern were found and fixed.
- `hero3.html`: the words end higher on short screens and in Spanish. No gradient, panel or scrim.
- New: `tools/motion.py`, `grade_all.sh`, `encode.sh`, `final.sh`, `../hero3-review.mjs`. `tools/contrast.py` is stricter: 4.5 to 1 for all text but the headline (it used to allow 3 to 1 at 24 px). `tools/rects.mjs` also measures 844x390 and 360x740.

## Checked, with results
- Contrast on all 480 graded frames and on all 480 frames decoded from the encoded films, 11 screen sizes, English and Spanish, worst 12 px patch: 0 frames under the limit. Worst on the graded frames: small line 4.64, nav 4.82, headline 4.83. Worst on the encoded films: small line 4.66, nav 4.91, headline 4.85.
- `node dev/hero3-check.mjs`: all 43 checks passed on the final films.
- `node tests/run.mjs`: 443 of 443, two runs in a row.
- `tools/motion.py` on all frames of both films: the jumps it lists are time lapse steps (ruins cleared at 44 to 47 and 61, roof at 103 to 104). I looked at the frames around them and at the pull-back from 128 to 152 one by one. No flash, jolt or blocked lens seen.
- Chrome playback at 1440 and 375: 240 frames, 0 dropped.
- Three review passes: (1) the page at 1440 and 375, both languages, paused at seven moments; (2) the encoded picture at pixel level, which found the lantern and the encoder level, then everything redone; (3) motion and playback. `hero3-review.mjs` makes the shots for pass 1 again.

## Money
Modal metered $5.46 in total, $0.00 billed, credits covered it (`modal billing summary`, 19:15). The meter was provisional during runs and went down afterwards. One GPU type, L40S. Average 10.0 s a frame desktop, 8.8 s phone. Both finals, the 5 frame proof and one rough desktop film ran on Modal. All frames of a film came from the same device type.

## Not tested, not done
- Safari and any real phone or tablet. WebKit is not installed here. Firefox was not run either.
- The rough phone film was not rendered whole. I checked 57 small stills before the final, then every final frame by measurement, and 31 by eye.
- I watched frames and sheets, not the film playing at full speed with my own eyes. Please watch both once.
- Phone autoplay was checked in Chrome emulation only. Battery saver on a real iPhone can block it, the fallback still was tested with blocked autoplay.
- Slow networks were simulated (film never arrives, film stalls), not measured on a real connection.
- Contrast is of white text on the film. Skip and Start have solid backgrounds and were judged by eye.
- A color managed or HDR screen, and a projector. Dark scenes can lose detail on a projector, so try it in the room before December 8.
- A native Spanish speaker, real survivors, Sabrina. Ash and ruins are shown, so that feedback is still needed before this goes live.
- GitHub Actions and Colab were not used. The old Actions run 46546075575 ended in failure on its own.
- The raw frames (about 3.5 GB, `out/`) are on this Mac and on the Modal volume `hero-film`, not in git. The volume costs $0.09 per GiB a month in Modal credit. I did not delete it, because that cannot be undone.

## Run it again
`GPU=L40S TIMEOUT=840 modal run modal_render.py --film land` (then `port`), `modal volume get hero-film <tag> out/`, then `./final.sh out/<land tag> out/<port tag>` with `node dev/concepts-3d/serve.mjs 8793` running.
