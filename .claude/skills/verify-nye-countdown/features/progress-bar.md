# Progress bar

Above the countdown, a green 20-segment bar and a line such as `97.5% of the way to 2027!` show how much of the current year has passed in the visitor's timezone. Near the end of the year the percentage gains decimal places. The bar and the line disappear in the final minute.

## Sub-features

- `pb-text` shows `<percent>% of the way to <next year>!`.
- `pb-format` uses 1 decimal normally, 2 decimals at 99.95 or more, 3 decimals at 99.995 or more, and caps at `99.999`.
- `pb-segments` fills up to 20 segments in proportion to the percentage.
- `pb-year` names the year after the current local year.
- `pb-hide` hides the bar and text when less than 1 minute remains.

## How to get to it (user POV)

- Open `/` in a browser. The bar is above the countdown.

## Driving it with agent-browser

Preconditions:

- `nyev doctor <run-id>` reports healthy.

- **Normal format.** Run `nyev browser <run-id> midyear --tz Europe/London --at 2026-07-01T12:00:00+01:00`, wait for `of the way to`, read `get text 'main > div'`. The first line is `49.7% of the way to 2027!`.
- **Segments.** In the same session, run `agent-browser --session nyev-<run-id>-midyear eval 'document.querySelectorAll("main .bg-gray-600 > div").length'`. The result is `10` (half of 20).
- **Two decimals.** Run `nyev browser <run-id> lasthour --tz America/Toronto --at 2026-12-31T23:30:00-05:00`, wait for `of the way to`. The line is `99.99% of the way to 2027!` and the segment count is `20`.
- **Three decimals and cap.** Run `nyev browser <run-id> lastmins --tz America/Toronto --at 2026-12-31T23:57:00-05:00`, wait for `of the way to`. The value has 3 decimals and never exceeds `99.999`.
- **Hide in last minute.** Run `nyev browser <run-id> lastmin --tz America/Toronto --at 2026-12-31T23:59:20-05:00`, `wait 1500`. `get text 'main > div'` has no `of the way to`. The segment count is `0`.
- **Next year.** Run `nyev browser <run-id> jan2 --tz America/Toronto --at 2027-01-02T00:00:05-05:00`, wait for `of the way to`. The line is `0.3% of the way to 2028!`.
- **Proof.** Capture each scenario with `nyev capture`. The `.png` shows the bar fill and the text in the PT Mono font.

## Gotchas

- The segment selector `main .bg-gray-600 > div` depends on Tailwind class names. After a Tailwind change, confirm a zero count with a screenshot before you call it a regression.
- The server meta description uses UTC, the page uses the browser zone. They can differ by 0.1 (observed `97.6%` vs `97.5%` for Toronto). This is expected.
- The exact percentage depends on the real seconds that pass after `--at`. Assert the format and range, not the last digit, for the 2 and 3 decimal cases.
