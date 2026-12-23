import { centerOf, numberDots } from "./layout";
import {
    TAU,
    clamp,
    easeInOut,
    easeOut,
    lerp,
    pick,
    progress,
    random,
    shuffle,
} from "./math";
import { drawGlow, drawPixel, glow } from "./paint";

export const FIRST_NUMBER = 59;

// one breath, in seconds: squeeze in, swell out, settle. then still until the next second
const SQUEEZE = 0.228;
const SWELL = 0.278;
const SETTLE = 0.055;
export const BREATH = SQUEEZE + SWELL + SETTLE;
export const WIND_UP = 0.26; // the last squeeze of "1", from midnight to the explosion

const SMALLEST = 0.62;
const LARGEST = 1.018;
const SQUEEZED = SQUEEZE / BREATH;
const SWOLLEN = (SQUEEZE + SWELL) / BREATH;
const SWAP_START = 0.55 * SQUEEZED;
const SWAP_END = (SQUEEZE + 0.59 * SWELL) / BREATH;

function scaleAt(u) {
    if (u < SQUEEZED) return lerp(1, SMALLEST, easeInOut(u / SQUEEZED));
    if (u < SWOLLEN)
        return lerp(SMALLEST, LARGEST, easeOut(progress(u, SQUEEZED, SWOLLEN)));
    return lerp(LARGEST, 1, easeInOut(progress(u, SWOLLEN, 1)));
}

function closest(list, dot, tries = 14) {
    let best = null;
    let distance = Infinity;
    for (let i = 0; i < tries && list.length; i++) {
        const candidate = pick(list);
        const d = Math.hypot(candidate.x - dot.x, candidate.y - dot.y);
        if (d < distance) [best, distance] = [candidate, d];
    }
    return { best, distance };
}

/** Pairs the dots of the previous number with the dots of this one. */
function pairDots(number, view) {
    const to = numberDots(number, view);
    if (number === FIRST_NUMBER)
        return to.map((dot) => ({ from: { ...dot, alpha: 0 }, to: dot }));

    const old = new Map(
        numberDots(number + 1, view).map((dot) => [dot.id, dot])
    );
    const reach = Math.min(view.width, view.height) * 0.3;
    const pairs = [];
    const missing = [];
    for (const dot of to) {
        const from = old.get(dot.id);
        if (from) pairs.push({ from, to: dot });
        else missing.push(dot);
        old.delete(dot.id);
    }

    // some dots that could stay trade places, which is hidden while the number is small
    const kept = pairs.map((pair) => pair.from);
    const traders = shuffle([...pairs]).slice(
        0,
        Math.round(pairs.length * 0.4)
    );
    const seats = traders.map((pair) => pair.from);
    traders.forEach((pair, i) => (pair.from = seats[(i + 1) % seats.length]));

    const spare = [...old.values()];
    const sources = [...kept, ...spare];
    for (const dot of shuffle(missing)) {
        const near = closest(spare, dot);
        if (near.distance <= reach) {
            spare.splice(spare.indexOf(near.best), 1);
            pairs.push({ from: near.best, to: dot });
        } else {
            const { best, distance } = closest(sources, dot);
            pairs.push({
                from: { ...(distance <= reach ? best : dot), size: 0 },
                to: dot,
            });
        }
    }
    for (const dot of spare)
        pairs.push({
            from: dot,
            to: { ...dot, size: 0, alpha: 0 },
            isLeaving: true,
        });
    return pairs;
}

/** The change from the previous number into this one. Draw it at any age with drawNumber. */
export function createNumber(number, view) {
    const wander = Math.min(view.width, view.height) * 0.022;
    return {
        isFirst: number === FIRST_NUMBER,
        dots: pairDots(number, view).map((pair) => {
            const angle = random(0, TAU);
            const distance = random(0, wander);
            return {
                ...pair,
                lag: random(0, 0.07),
                wanderX: Math.cos(angle) * distance,
                wanderY: Math.sin(angle) * distance,
            };
        }),
    };
}

/** Draws a number at an age in seconds since its second began. */
export function drawNumber(ctx, number, age, view) {
    const { width, height } = view;
    const center = centerOf(view);
    let breath = clamp(age / BREATH, 0, 1);
    // the first number has nothing to squeeze, so it only swells out
    if (number.isFirst) breath = lerp(SQUEEZED, 1, breath);

    const drawn = number.dots.map(
        ({ from, to, isLeaving, lag, wanderX, wanderY }) => {
            const u = clamp((breath - lag) / (1 - lag), 0, 1);
            const swap = number.isFirst
                ? 1
                : easeInOut(progress(u, SWAP_START, SWAP_END));
            const stir = u * 1.15 < 1 ? Math.sin(Math.PI * u * 1.15) ** 2 : 0;
            const x = lerp(from.x, to.x, swap) - center.x;
            const y = lerp(from.y, to.y, swap) - center.y;

            let scale = scaleAt(u);
            if (isLeaving) scale = 1 + (scale - 1) * 0.8;
            if (scale > 1) {
                const roomX = (width / 2 - 14) / (Math.abs(x) || 1);
                const roomY = (height * 0.47 - 10) / (Math.abs(y) || 1);
                scale = Math.max(1, Math.min(scale, roomX, roomY));
            }
            const small = Math.min(1, scale);
            const fade = number.isFirst
                ? Math.min(1, age / 0.14)
                : lerp(from.alpha ?? 1, to.alpha ?? 1, swap);

            return {
                x: clamp(center.x + x * scale + wanderX * stir, 5, width - 5),
                y: center.y + y * scale + wanderY * stir,
                size:
                    lerp(from.size, to.size, swap) *
                    (isLeaving ? 1 + 0.9 * stir : 1) *
                    small ** 0.75,
                alpha: Math.min(1, fade + (isLeaving ? 0.35 * stir : 0)),
                // a dimmer glow while the dots are close together, so the number keeps its grain
                glow: small ** 2.2,
            };
        }
    );
    paintNumber(ctx, drawn);
}

/** The dots of "1" after midnight, squeezed towards the centre. u runs from 0 to 1. */
export function windUpDots(u, view) {
    const scale = lerp(1, 0.5, easeInOut(u));
    const center = centerOf(view);
    return numberDots(1, view).map((dot) => ({
        x: center.x + (dot.x - center.x) * scale,
        y: center.y + (dot.y - center.y) * scale,
        size: dot.size * scale ** 0.6,
        alpha: 1,
        glow: scale,
    }));
}

export function paintNumber(ctx, dots) {
    const halo = glow(0, 0);
    ctx.globalCompositeOperation = "lighter";
    for (const dot of dots) {
        if (dot.size < 2.4) continue;
        ctx.globalAlpha = 0.36 * dot.alpha * dot.glow;
        drawGlow(ctx, halo, dot.x, dot.y, dot.size * 3.6);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#fafafa";
    for (const dot of dots) {
        if (dot.size < 0.25) continue;
        ctx.globalAlpha = dot.alpha;
        drawPixel(ctx, dot.x, dot.y, dot.size);
    }
    ctx.globalAlpha = 1;
}
