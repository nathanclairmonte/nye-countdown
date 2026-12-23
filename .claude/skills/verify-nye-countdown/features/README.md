# NYE Countdown verification map

This directory is the maintained source for verifying the user-facing behavior of NYE Countdown. Read this index before you drive the app, then use the matching feature file as the recipe.

## Baseline preconditions

- A run started with `nyev launch` (prod mode for proofs) and `nyev doctor <run-id>` reports `doctor: healthy`.
- `nyev` means `.claude/skills/verify-nye-countdown/scripts/nyev`, run from the repo root.
- Each scenario uses its own browser session from `nyev browser <run-id> <label> --tz <zone> --at <time>`.
- Never drive a server or browser session that this run did not start.

## Driving conventions

- Pick the timezone and clock for each scenario explicitly. Do not rely on the real date.
- The `--at` offset must match `--tz` on that date. Toronto is `-05:00` in December and January. Tokyo is `+09:00`. London is `+00:00` in winter and `+01:00` in summer.
- `wait` for visible text before reading. The countdown renders only after client mount.
- Prefer visible text (`of the way to`, `seconds left`, `Happy New Year`, link `Nathan`) over CSS selectors. Use `main > div` for the countdown region.
- The fake clock ticks in real time. To see a transition, start a few seconds before it and `wait` for the new text. Do not sleep for a fixed time and assume.

## Proof and skip reporting

- Capture with `nyev capture <run-id> <label> <step>` before and after each transition.
- A screenshot alone is not proof. Pair it with the `.txt` (text, `browser_now`, timezone) and `.errors.txt`.
- Check `.network.txt` for requests to hosts other than `127.0.0.1`.
- Record the feature file, sub-feature IDs, timezone, and `--at` value for every artifact set.
- Report an unreachable state with the exact command and the unmet precondition. Do not report it as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order: `Sub-features`, `How to get to it (user POV)`, `Driving it with agent-browser`, `Gotchas`. Keep implementation details out unless they explain a trap.

## Features

- [Countdown](./countdown.md) covers the live countdown text, its unit phases, pluralization, and the pixel numbers of the last 59 seconds.
- [Progress bar](./progress-bar.md) covers the year-progress percentage, its decimal formatting, the segmented bar, the target year, and hiding in the last minute.
- [Celebration](./celebration.md) covers the midnight explosion, the lettering, balloons and fireworks, reduced motion, the all-day Jan 1 celebration, and the return to the countdown on Jan 2.
- [Share preview](./share-preview.md) covers the server-rendered meta tags and the `/api/og` share image.
