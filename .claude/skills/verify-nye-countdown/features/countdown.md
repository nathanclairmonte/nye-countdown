# Countdown

The page shows how long remains until the next new year in the visitor's own timezone, as text such as `8 days, 23 hours, 15 minutes, 56 seconds`. It updates every second. As the year ends, larger units drop away and the text grows, until the last 59 seconds show only a large pixel number on a canvas. Once per second the number squeezes, swaps its dots, swells and lands. Then it is still until the next second.

## Sub-features

- `cd-render` shows the countdown text after the page loads.
- `cd-tick` decrements once per second, on the second boundary of the clock.
- `cd-phases` drops zero leading units: months, then days, then hours, then minutes.
- `cd-plural` uses singular units for 1 (`1 day`) and plural otherwise.
- `cd-final-seconds` shows only the seconds number in the last 59 seconds. Each change takes 0.56 s, then the number is still for 0.44 s.
- `cd-first-number` fades the bar out in 0.16 s while `59` swells out of the centre.
- `cd-hidden-tab` shows the right number at once when a hidden tab returns.
- `cd-reduced` changes the number in place, with no motion, when the visitor prefers reduced motion.
- `cd-timezone` counts to midnight in the browser's timezone, not the server's.

## How to get to it (user POV)

- Open `/` in a browser. There is no other entry point.

## Driving it with agent-browser

Preconditions:

- `nyev doctor <run-id>` reports healthy.

- **Mid-year render.** Run `nyev browser <run-id> midyear --tz Europe/London --at 2026-07-01T12:00:00+01:00`, then `agent-browser --session nyev-<run-id>-midyear wait --text "of the way to"` and `agent-browser --session nyev-<run-id>-midyear get text 'main > div'`. The text contains `5 months, 30 days, 11 hours, 59 minutes, NN seconds` (exactly `12 hours` with no smaller unit during the first second).
- **Tick.** Read `get text 'main > div'` twice about 2 s apart. The seconds value differs.
- **Last hour.** Run `nyev browser <run-id> lasthour --tz America/Toronto --at 2026-12-31T23:30:00-05:00`, wait for `of the way to`, read `main > div`. The text is `29 minutes, NN seconds` with no months, days, or hours.
- **Final seconds.** Run `nyev browser <run-id> lastmin --tz America/Toronto --at 2026-12-31T23:59:20-05:00`, `wait 1500`, read `main > div`. The text is `38 seconds left` or close, with no progress line. Capture it: the `.png` shows the same number in white dots and the `.txt` shows `canvases: 2`.
- **Timezone.** Open two sessions at the same instant in different zones, for example `--tz Asia/Tokyo --at 2026-12-31T23:59:00+09:00` and `--tz America/Toronto --at 2026-12-31T09:59:00-05:00`. Tokyo shows under a minute left. Toronto shows about 14 hours left.
- **Proof.** Run `nyev capture <run-id> <label> <step>` for each scenario. The `.txt` shows the countdown text and `browser_now`. The `.png` shows the text in the DotGothic16 pixel font, white on black. The final numbers are hand-drawn, not in that font.

## Gotchas

- Server HTML contains no countdown. A `curl` of `/` cannot prove this feature.
- Months in the diff are calendar months. Jul 1 12:00 gives `5 months, 30 days`, not a day count.
- The final-seconds view shows `N` from `N` seconds left until `N - 1` seconds left, so at `23:59:56.5` the screen shows `4`. `1` is on screen for all of `23:59:59`.
- The final number has `role="timer"`, so screen readers can read it but do not announce every second. The longer countdown has no role. Read both by text in `main > div`.
- The canvas code and the balloons load 10 minutes before midnight. Before that, `.network.txt` must show no `/balloons/` request.
- Browsers driven by automation often report a background tab as visible. Check `document.visibilityState` before you claim a hidden-tab proof.
