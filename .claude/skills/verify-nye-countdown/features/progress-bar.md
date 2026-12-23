# Progress bar

Above the countdown, a glass bar with 20 green cells and a line such as `97.5% of the way to 2027!` show how much of the current year has passed in the visitor's timezone. Near the end of the year the percentage gains decimal places. The bar and the line disappear in the final minute.

## Sub-features

- `pb-text` shows `<percent>% of the way to <next year>!`.
- `pb-format` uses 1 decimal normally, 2 decimals at 99.95 or more, 3 decimals at 99.995 or more, and caps at `99.999`.
- `pb-segments` draws 20 cells of equal width at every screen size. Each cell stands for 5% of the year and fills from left to right.
- `pb-glass` draws the glass look: gloss, green glow, a bright edge on the cell that is filling, one sweep of light from left to right when the page loads, and a faint reflection. Empty cells stay visible. With reduced motion the sweep and the edge pulse stop.
- `pb-year` names the year after the current local year.
- `pb-hide` fades the bar and text out when 59 seconds remain.

## How to get to it (user POV)

- Open `/` in a browser. The bar is above the countdown.

## Driving it with agent-browser

Preconditions:

- `nyev doctor <run-id>` reports healthy.

- **Normal format.** Run `nyev browser <run-id> midyear --tz Europe/London --at 2026-07-01T12:00:00+01:00`, wait for `of the way to`, read `get text 'main > div'`. The first line is `49.7% of the way to 2027!`.
- **Segments.** In the same session, run `agent-browser --session nyev-<run-id>-midyear eval '[...document.querySelectorAll("[data-bar] [data-cell]")].map((c) => c.getBoundingClientRect().width.toFixed(1)).join()'`. The result is 20 equal widths. Repeat at 320, 390 and 768 wide with `agent-browser --session nyev-<run-id>-midyear set viewport <w> 800`.
- **Two decimals.** Run `nyev browser <run-id> lasthour --tz America/Toronto --at 2026-12-31T23:30:00-05:00`, wait for `of the way to`. The line is `99.99% of the way to 2027!`.
- **Three decimals and cap.** Run `nyev browser <run-id> lastmins --tz America/Toronto --at 2026-12-31T23:57:00-05:00`, wait for `of the way to`. The value has 3 decimals and never exceeds `99.999`.
- **Hide in last minute.** Run `nyev browser <run-id> lastmin --tz America/Toronto --at 2026-12-31T23:59:20-05:00`, `wait 1500`. `get text 'main > div'` has no `of the way to` and the screenshot shows no bar. The cells stay in the DOM with `visibility: hidden`, so do not count them.
- **Next year.** Run `nyev browser <run-id> jan2 --tz America/Toronto --at 2027-01-02T00:00:05-05:00`, wait for `of the way to`. The line is `0.3% of the way to 2028!`.
- **Reduced motion.** In any session run `agent-browser --session <session> set media dark reduced-motion`, then `agent-browser --session <session> eval 'document.getAnimations().length'`. The result is `0`.
- **Proof.** Capture each scenario with `nyev capture`. The `.png` shows the bar fill and the text in the PT Mono font.

## Gotchas

- The bar always has 20 cells, so the cell count does not tell you the progress. Read the fill from the screenshot or the percentage line.
- The server meta description uses UTC, the page uses the browser zone. They can differ by 0.1 (observed `97.6%` vs `97.5%` for Toronto). This is expected.
- The exact percentage depends on the real seconds that pass after `--at`. Assert the format and range, not the last digit, for the 2 and 3 decimal cases.
