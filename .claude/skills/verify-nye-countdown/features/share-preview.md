# Share preview

When someone shares the site link, social sites read the server-rendered meta tags of `/` and fetch the image at `/api/og?progress=<n>`. The image is 1200 x 630 and shows a black background, a glass bar with green cells and a faint reflection, and the text `<n>% of the way to <next year>!`. The meta description carries the same sentence, computed in UTC at request time.

## Sub-features

- `og-meta` renders title, description, `og:*`, and `twitter:*` tags in the server HTML of `/`.
- `og-meta-progress` puts the current UTC progress into the description and the `og:image` URL.
- `og-image` returns a 1200 x 630 PNG for any `progress` value.
- `og-image-render` draws the same 20 equal cells as the page, filled to `progress` percent, and the text with PT Mono.

## How to get to it (user POV)

- Paste the site URL into a social app or messenger. The app reads the meta tags and fetches the `og:image` URL.
- Open `/api/og?progress=<n>` directly in a browser.

## Driving it with agent-browser

Preconditions:

- `nyev doctor <run-id>` reports healthy. This feature needs no browser session for the meta and image checks.

- **Meta tags.** Run `curl -s <URL>/ | grep -oE '<meta (name|property)="(description|og:[a-z]+|twitter:[a-z]+)"[^>]*>'`. Expect `description` and `og:description` as `NN.N% of the way to YYYY!`, `og:image` as `https://www.nyecount.com/api/og?progress=<float>`, and `twitter:card` as `summary_large_image`. Save the output to `evidence/og/meta.txt`.
- **Image endpoint.** Run `nyev og <run-id> 97.5`. Expect `PNG image data, 1200 x 630`. Read `evidence/og/og-97.5.png`: about 97.5% of the bar is green and the text reads `97.5% of the way to <next year>!`.
- **Edge values.** Run `nyev og <run-id> 0`, `nyev og <run-id> 50`, and `nyev og <run-id> 100`. Each returns a PNG. At `0` all 20 cells are empty but visible. At `100` it is full.
- **Browser entry.** Run `nyev browser <run-id> og --tz UTC` and `agent-browser --session nyev-<run-id>-og open <URL>/api/og?progress=50`, then `nyev capture <run-id> og 01-direct`. The screenshot shows the image.
- **Proof.** Keep `meta.txt`, the PNGs, and their `.headers.txt` (`content-type: image/png`).

## Gotchas

- The `og:image` and canonical URLs are hard-coded to `https://www.nyecount.com`. Locally, check the local `/api/og` endpoint, not the URL in the tag. Do not fetch production as proof of local code.
- The meta description uses the real server clock. The fake browser clock does not affect it.
- The image text uses the server's real year plus 1. A `progress` value does not change the year.
- `/api/og` runs on the Node.js runtime and reads `public/fonts/PTMono-Regular.ttf` from disk. If the read fails, the endpoint returns an error, not a fallback font.
- The image response is cached as `immutable` for a year. Use a new `progress` value to bypass a CDN or browser cache when you compare versions.
