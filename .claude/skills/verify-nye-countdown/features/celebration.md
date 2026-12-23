# Celebration

When the countdown reaches local midnight, the page replaces the countdown with `Happy`, `New`, `Year!!!` in a script font, with fireworks and confetti canvases behind it. The celebration stays for all of Jan 1 in the visitor's timezone, including on a fresh page load. On Jan 2 the page returns to counting down to the following year.

## Sub-features

- `cel-transition` switches from the final seconds to the celebration without a reload.
- `cel-visuals` renders the three words plus 2 canvases (fireworks and confetti).
- `cel-jan1-load` shows the celebration on a fresh load at any time on Jan 1.
- `cel-timezone` triggers at the browser's local midnight.
- `cel-reset` shows the countdown again from Jan 2.

## How to get to it (user POV)

- Keep the page open across local midnight on Dec 31.
- Open `/` at any time on Jan 1 local time.

## Driving it with agent-browser

Preconditions:

- `nyev doctor <run-id>` reports healthy.

- **Before midnight.** Run `nyev browser <run-id> midnight --tz America/Toronto --at 2026-12-31T23:59:50-05:00`. Wait for the bare seconds view with `agent-browser --session nyev-<run-id>-midnight wait --fn '/^\d+$/.test(document.querySelector("main").innerText.split("\n")[0].trim())'`. Run `nyev capture <run-id> midnight 01-final-seconds`. The `.txt` shows a single number and `canvases: 0`.
- **Transition.** Run `agent-browser --session nyev-<run-id>-midnight wait --text "Year!!!"`, then `agent-browser --session nyev-<run-id>-midnight wait 1500` so the scale-in animation finishes. Run `nyev capture <run-id> midnight 02-celebration`. The `.txt` shows `Happy`, `New`, `Year!!!`, `canvases: 2`, and `browser_now` on Jan 1. The `.png` shows the words over fireworks.
- **Jan 1 fresh load.** Run `nyev browser <run-id> jan1 --tz Asia/Tokyo --at 2027-01-01T15:00:00+09:00`, then `wait --text "Year!!!"`. The celebration shows with no countdown.
- **Timezone.** Open two sessions at the same instant, `2027-01-01T04:00:00Z`. Tokyo (`--tz Asia/Tokyo --at 2027-01-01T13:00:00+09:00`) shows the celebration. Toronto (`--tz America/Toronto --at 2026-12-31T23:00:00-05:00`) shows `59 minutes` left.
- **Reset.** Run `nyev browser <run-id> jan2 --tz America/Toronto --at 2027-01-02T00:00:05-05:00`, wait for `of the way to`. The countdown shows about 12 months to 2028 and `canvases` is `0`.
- **Proof.** Pair `01-final-seconds` and `02-celebration` captures. Both `.errors.txt` files are empty.

## Gotchas

- The celebration starts at `23:59:59` local, one second before midnight. The screen shows `3`, `2`, `1`, then the celebration. Observed on 2026-12-23 at commit `9c38c46` (the end of year is computed as `23:59:59.999`). Treat a change in this timing as a behavior change to report, in either direction.
- On a fresh Jan 1 load the celebration appears after the first 1 s tick. Before that the countdown region is empty. Always `wait --text "Year!!!"`.
- The words fade and scale in over about 1 s. A screenshot taken at once can show them faint or missing.
- Fireworks and confetti are canvases with no accessible text. Prove them with the canvas count and the screenshot.
