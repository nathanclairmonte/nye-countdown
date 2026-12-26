# Celebration

At local midnight the last `1` squeezes for 0.26 s and explodes into a burst of gold and green pixels on a dark sky. The pixels then form the words HAPPY NEW YEAR in gold. The new year rises below them as foil balloons, with fireworks behind. The celebration stays for all of Jan 1 in the visitor's timezone, including on a fresh page load. On Jan 2 the page returns to counting down to the following year.

## Sub-features

- `cel-transition` switches from the final seconds to the celebration without a reload.
- `cel-burst` throws only gold and green square pixels out of the `1`. Some are bright and some are dim, and individual pixels stay visible in the middle. No firework opens in the centre. The first rockets show from about 0.8 s after the explosion.
- `cel-letters` draws HAPPY NEW YEAR on one line in landscape and on three lines in portrait. The letters never move after they land. A nearby burst tints them slightly.
- `cel-balloons` shows the year as balloons that bob, have strings, and drift away from the cursor.
- `cel-fireworks` launches shells on its own. A click on the sky launches one more.
- `cel-jan1-load` shows the celebration on a fresh load at any time on Jan 1, with no countdown first.
- `cel-timezone` triggers at the browser's local midnight.
- `cel-reset` shows the countdown again from Jan 2.
- `cel-reduced` shows still letters and balloons, with no explosion or fireworks, when the visitor prefers reduced motion.
- `cel-fallback` shows the year in gold pixels if a balloon image does not load, and the greeting as plain text if the canvas code does not load.
- `cel-text` puts `Happy New Year YYYY!` in a `role="status"` region, so screen readers announce it once.

## How to get to it (user POV)

- Keep the page open across local midnight on Dec 31.
- Open `/` at any time on Jan 1 local time.

## Driving it with agent-browser

Preconditions:

- `nyev doctor <run-id>` reports healthy.

- **Before midnight.** Run `nyev browser <run-id> midnight --tz America/Toronto --at 2026-12-31T23:59:50-05:00`. Wait with `agent-browser --session nyev-<run-id>-midnight wait --text "seconds left"`. Run `nyev capture <run-id> midnight 01-final-seconds`. The `.png` shows a white pixel number and the `.txt` shows `canvases: 2`.
- **Burst.** Run `agent-browser --session <session> record start <file>.webm` before midnight and `record stop` about 3 s after it. Step through the first second after the explosion. The frames show separate square pixels around a short soft flash, never one flat yellow shape, and no rockets until about 0.8 s.
- **Transition.** Run `agent-browser --session nyev-<run-id>-midnight wait --text "Happy New Year"`, then `agent-browser --session nyev-<run-id>-midnight wait 4000` so the letters land and the balloons rise. Run `nyev capture <run-id> midnight 02-celebration`. The `.txt` shows `Happy New Year 2027!` and `browser_now` on Jan 1. The `.png` shows the letters, four balloons and fireworks.
- **Jan 1 fresh load.** Run `nyev browser <run-id> jan1 --tz Asia/Tokyo --at 2027-01-01T18:00:00+09:00`, then `wait --text "Happy New Year"` and `wait 4000`. Capture it. The celebration shows with no countdown.
- **Portrait and rotation.** Repeat with `--viewport 390x844`. In a landscape session, run `agent-browser --session <session> set viewport 390 844` and capture. The words move to three lines at once and nothing is cut off.
- **Reduced motion.** Run `nyev browser <run-id> calm --tz UTC --at 2026-12-31T23:59:50Z`, then `agent-browser --session nyev-<run-id>-calm set media dark reduced-motion`. After midnight, take two captures 2 s apart. The two `.png` files are identical.
- **Balloon failure.** Run `agent-browser --session <session> network route "**/balloons/*" --abort`, then reload on Jan 1. The year shows in gold pixels.
- **Timezone.** Open two sessions at the same instant, `2027-01-01T04:00:00Z`. Tokyo (`--tz Asia/Tokyo --at 2027-01-01T13:00:00+09:00`) shows the celebration. Toronto (`--tz America/Toronto --at 2026-12-31T23:00:00-05:00`) shows `59 minutes` left.
- **Reset.** Run `nyev browser <run-id> jan2 --tz America/Toronto --at 2027-01-02T00:00:05-05:00`, wait for `of the way to`. The countdown shows about 12 months to 2028 and `canvases` is `0`.
- **Reset without a reload.** Run `nyev browser <run-id> jan1end --tz Europe/London --at 2027-01-01T23:59:55Z`, then `wait --text "of the way to"`. The page leaves the celebration by itself at midnight.
- **Proof.** Pair `01-final-seconds` and `02-celebration` captures. Both `.errors.txt` files are empty.

## Gotchas

- The celebration starts at `00:00:00` local, never earlier. The screen shows `1` for all of `23:59:59`. Expect each change within about 20 ms of the second boundary.
- On a fresh Jan 1 load the celebration text appears as soon as the page hydrates. It must not wait for a tick.
- The letters need about 3 s to land. A screenshot taken earlier shows loose dots.
- A tab that was hidden at midnight shows the letters already in place, with no explosion. That is intended.
- The text is not visible on screen. Prove the picture with a screenshot, never with the text alone.
- Fireworks are random, so two celebration screenshots never match. Compare the letters and the layout.
