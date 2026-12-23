export const CELL_COUNT = 20;

/** How full each bar cell is, from 0 to 1. Every cell stands for an equal share of the year. */
export function cellFills(percent) {
    return Array.from({ length: CELL_COUNT }, (_, i) =>
        Math.min(1, Math.max(0, (percent / 100) * CELL_COUNT - i))
    );
}
