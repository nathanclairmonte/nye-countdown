import { centerOf } from "./layout";
import { lerp, progress, random, smooth } from "./math";
import { drawGlow, glow } from "./paint";

export const DRAG = 3.4; // per second

const CROWD_GLOW = 0.38; // share of the glow left where pixels crowd together
const PIXEL_SIZE = 0.71;
const HEAT_VARIETY = 0.82;
const PUSH = 0.23; // how far slow pixels catch up with fast ones

// seconds after the explosion
export const EMBERS_END = 0.97;
const FLASH_FADES = [0, 0.23];
const SPARKS_COOL = [0.015, 0.5];
const PIXELS_RECOVER = [0.33, 0.87];
const PUSH_FADES = [0.33, EMBERS_END];
const GLOW_RECOVERS = [0.49, 0.94];

const eased = (now, [from, to]) => smooth(progress(now, from, to));

/** What makes one thrown dot an ember: its heat, and how much further out it is drawn. */
export function createEmber(vx, vy, view) {
    const speed = Math.hypot(vx, vy);
    const fullSpeed = Math.min(view.width, view.height * 1.1) * 1.5;
    const push = (PUSH * Math.max(0, fullSpeed - speed)) / DRAG;
    return {
        spark: random(0, 1),
        x: (vx / speed) * push,
        y: (vy / speed) * push,
    };
}

/** The dots as embers. They are back to normal at EMBERS_END. */
export function toEmbers(dots, now) {
    const mix = 1 - eased(now, PIXELS_RECOVER);
    const warmth = HEAT_VARIETY * (1 - eased(now, SPARKS_COOL));
    const push = (1 - Math.exp(-DRAG * now)) * (1 - eased(now, PUSH_FADES));
    const recovery = eased(now, GLOW_RECOVERS);

    const embers = dots.map((dot) => {
        const { spark, x, y } = dot.ember;
        const scale =
            lerp(1, PIXEL_SIZE, mix) *
            (1 + HEAT_VARIETY * mix * (spark - 0.5) * 0.64);
        return {
            ...dot,
            x: dot.x + x * push,
            y: dot.y + y * push,
            size: dot.size * scale,
            light: warmth * (0.18 + 0.82 * spark ** 2),
            alpha: 1 - HEAT_VARIETY * mix * (1 - spark) ** 1.5 * 0.78,
        };
    });
    const gains = dimCrowds(embers, Math.max(3, dots[0].size * 4.4));
    return embers.map((ember, i) => ({
        ...ember,
        gain: lerp(gains[i], 1, recovery),
    }));
}

const GRID_ROW = 8192; // more cells than fit across any screen

// hundreds of glows on top of each other add up to one flat yellow shape
function dimCrowds(dots, cell) {
    const totals = new Map();
    // a dot counts in its four nearest cells, or its light jumps as it crosses a border
    const shares = dots.map(({ x, y }) => {
        const column = Math.floor(x / cell);
        const row = Math.floor(y / cell);
        const u = x / cell - column;
        const v = y / cell - row;
        const key = column + GRID_ROW * row;
        return [
            [key, (1 - u) * (1 - v)],
            [key + 1, u * (1 - v)],
            [key + GRID_ROW, (1 - u) * v],
            [key + GRID_ROW + 1, u * v],
        ];
    });
    for (const [key, share] of shares.flat())
        totals.set(key, (totals.get(key) ?? 0) + share);

    return shares.map((corners) => {
        let neighbours = 0;
        for (const [key, share] of corners)
            neighbours += share * (totals.get(key) - share);
        const crowd = Math.max(0, neighbours - 0.55) / 4;
        return CROWD_GLOW / (CROWD_GLOW + (1 - CROWD_GLOW) * crowd);
    });
}

export function drawFlash(ctx, view, now) {
    const flash = HEAT_VARIETY * (1 - eased(now, FLASH_FADES));
    if (flash <= 0) return;
    const { x, y } = centerOf(view);
    const radius = Math.min(view.width, view.height) * (0.33 + 0.8 * now);
    ctx.globalAlpha = flash * 0.72;
    drawGlow(ctx, glow(39, 78), x, y, radius);
    ctx.globalAlpha = 1;
}
