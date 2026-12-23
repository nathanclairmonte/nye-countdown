import { DIGITS, LETTERS, ROWS } from "./glyphs";

const GREETING = "HAPPY NEW YEAR";
const DOT = 0.76; // share of its grid step that a dot covers
const DIGIT_STEP = 9.5; // columns from one digit to the next
const PAIR_WIDTH = DIGIT_STEP + 8;

/** The numbers and the balloons sit slightly above the middle. */
export const centerOf = ({ width, height }) => ({
    x: width / 2,
    y: height * 0.48,
});

function pixelsOf(glyph) {
    const pixels = [];
    glyph.forEach((row, y) =>
        [...row].forEach((mark, x) => mark === "#" && pixels.push([x, y]))
    );
    return pixels;
}

/**
 * The dots of a number, 2x2 per pixel. A dot keeps its id in every number of the same
 * length that also uses that pixel.
 */
export function numberDots(number, view) {
    const text = String(number);
    const isPair = text.length > 1;
    const pixels = [...text].flatMap((digit, i) =>
        pixelsOf(DIGITS[digit]).map(([x, y]) => [x + i * DIGIT_STEP, y])
    );
    const xs = pixels.map(([x]) => x);
    // centre on the visible pixels, not on the cell
    const middle =
        (Math.min(...xs) + (isPair ? PAIR_WIDTH : Math.max(...xs) + 1)) / 2;
    const pitch = Math.min(
        (view.height * 0.56) / ROWS,
        isPair ? (view.width * 0.72) / PAIR_WIDTH : (view.width * 0.56) / 8
    );
    const step = pitch / 2;
    const center = centerOf(view);

    return pixels.flatMap(([x, y]) =>
        [0, 1].flatMap((a) =>
            [0, 1].map((b) => ({
                id: `${text.length}:${x - middle}:${y}:${a}${b}`,
                x: center.x + (x - middle) * pitch + (a + 0.5) * step,
                y: center.y + (y - ROWS / 2) * pitch + (b + 0.5) * step,
                size: step * DOT,
            }))
        )
    );
}

function wordDots(word, centerX, centerY, pitch) {
    const pixels = [];
    let x = 0;
    for (const letter of word) {
        if (letter === " ") {
            x += 5.5;
            continue;
        }
        const offset = x;
        pixelsOf(LETTERS[letter]).forEach(([px, py]) =>
            pixels.push([offset + px, py])
        );
        x += LETTERS[letter][0].length + 1.5;
    }
    const width = x - 1.5;
    return pixels.map(([px, py]) => ({
        x: centerX + (px + 0.5 - width / 2) * pitch,
        y: centerY + (py + 0.5 - ROWS / 2) * pitch,
        size: pitch * DOT,
    }));
}

/**
 * Where the greeting and the year go: one line in landscape, three lines in portrait.
 * The dots come in the same order in both, so a rotation can move each dot to its new place.
 */
export function partyLayout(view) {
    const { width, height } = view;
    const center = centerOf(view);

    if (width / height > 0.95) {
        const pitch = Math.min(width * 0.86, 1500, height * 2) / 125;
        const y = center.y - 16 * pitch;
        return {
            letters: wordDots(GREETING, center.x, y, pitch),
            year: { y: center.y + 9.5 * pitch, height: 26 * pitch },
        };
    }

    const pitch = Math.min((width * 0.9) / 46, (height * 0.78) / 67);
    return {
        letters: GREETING.split(" ").flatMap((word, i) =>
            wordDots(word, center.x, center.y + (i - 1.5) * 17.5 * pitch, pitch)
        ),
        year: { y: center.y + 26.5 * pitch, height: 14 * pitch },
    };
}

/** The year as pixels, for when there are no balloons to show it. */
export function pixelYear(year, view) {
    const { y, height } = partyLayout(view).year;
    const pitch = height / ROWS;
    const text = String(year);
    const width = text.length * DIGIT_STEP - (DIGIT_STEP - 8);
    return [...text].flatMap((digit, i) =>
        pixelsOf(DIGITS[digit]).map(([px, py]) => ({
            x: view.width / 2 + (px + i * DIGIT_STEP + 0.5 - width / 2) * pitch,
            y: y + (py + 0.5 - ROWS / 2) * pitch,
            size: pitch * DOT,
        }))
    );
}
