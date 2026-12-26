import { DRAG, EMBERS_END, createEmber, drawFlash, toEmbers } from "./embers";
import { partyLayout } from "./layout";
import { TAU, lerp, pick, random } from "./math";
import { drawGlow, drawPixel, glow } from "./paint";

const GOLD = 42;
const GOLD_GLOW = 40;
const TINT = 0.54; // how far a letter may shift towards a firework's colour
const SPRING = 46;
const DAMPING = 9;

function toRgb(hue, saturation, lightness) {
    const s = saturation / 100;
    const l = lightness / 100;
    const a = s * Math.min(l, 1 - l);
    return [0, 8, 4].map((n) => {
        const k = (n + hue / 30) % 12;
        return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
    });
}

/**
 * Warm gold pixels, optionally shifted towards a tint.
 * Each dot is { x, y, size, tint, hue, glow, shine, gain, light, alpha }: gain dims its glow,
 * light turns its pixel white and alpha fades its pixel.
 */
export function paintGold(ctx, dots) {
    ctx.globalCompositeOperation = "lighter";
    for (const {
        x,
        y,
        size,
        tint = 0,
        hue = GOLD,
        glow: spread = 2.7,
        gain = 1,
    } of dots) {
        ctx.globalAlpha = gain * 0.85 * (1 - tint);
        drawGlow(ctx, glow(GOLD_GLOW, 95), x, y, size * spread);
        if (tint > 0.02) {
            ctx.globalAlpha = gain * 0.85 * tint;
            drawGlow(
                ctx,
                glow(Math.round(hue / 10) * 10, 95),
                x,
                y,
                size * spread
            );
        }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    for (const {
        x,
        y,
        size,
        tint = 0,
        hue = GOLD,
        shine = 0,
        light = 0,
        alpha = 1,
    } of dots) {
        const gold = toRgb(GOLD, 90, 84 + shine * 14);
        const colour =
            tint > 0
                ? toRgb(hue, 100, 68).map((v, i) => lerp(gold[i], v, tint))
                : gold;
        const lit = colour.map((v) => Math.round(lerp(v, 255, light)));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = `rgb(${lit.join()})`;
        drawPixel(ctx, x, y, size);
    }
    ctx.globalAlpha = 1;
}

const landed = (home) => ({
    home,
    x: home.x,
    y: home.y,
    size: home.size,
    vx: 0,
    vy: 0,
    flyingUntil: 0,
    heat: 0, // how lit the dot is, from 0 to 1
    heatGoal: 0,
    blast: 0, // 1 while the opening explosion still shows its full colour
    hue: GOLD_GLOW,
    ember: null,
});

/** The greeting, already in place. */
export function createLetters(view) {
    return partyLayout(view).letters.map(landed);
}

/** The greeting, thrown out of the dots of the last number. */
export function explodeLetters(source, view) {
    const { width, height } = view;
    const homes = partyLayout(view).letters;
    const spare = [...source].sort((a, b) => a.x - b.x);
    const order = homes
        .map((_, i) => i)
        .sort((a, b) => homes[a].x - homes[b].x);
    const letters = [];

    order.forEach((index, i) => {
        const dot = landed(homes[index]);
        const isOriginal = spare.length > 0;
        const start = isOriginal
            ? spare.splice(Math.floor((i / order.length) * spare.length), 1)[0]
            : pick(source);
        const angle = isOriginal
            ? Math.atan2(start.y - height / 2, start.x - width / 2) +
              random(-0.5, 0.5)
            : random(0, TAU);
        const speed = isOriginal
            ? random(0.25, 1) * Math.max(width * 0.9, height) * 2.1
            : random(0.2, 1) * width * 1.4;

        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed * (isOriginal ? 0.85 : 1);

        letters[index] = Object.assign(dot, {
            x: start.x,
            y: start.y,
            size: start.size,
            vx,
            vy,
            // the letters form from left to right
            flyingUntil: random(0.55, 0.8) + (dot.home.x / width) * 0.5,
            heat: 1,
            blast: 1,
            hue: isOriginal ? pick([44, 44, 140]) : 44,
            ember: createEmber(vx, vy, view),
        });
    });
    return letters;
}

/** Puts every dot straight on its new place after the screen changes size. */
export function relayoutLetters(letters, view) {
    partyLayout(view).letters.forEach((home, i) => {
        const { heat, heatGoal, hue } = letters[i];
        letters[i] = { ...landed(home), heat, heatGoal, hue };
    });
}

/** Lights the letters near a burst. It never moves them. */
export function lightLetters(letters, burst, now) {
    for (const dot of letters) {
        const distance = Math.hypot(dot.x - burst.x, dot.y - burst.y);
        if (distance >= burst.reach || dot.flyingUntil > now) continue;
        const heat = (1 - distance / burst.reach) ** 1.3;
        if (heat > dot.heatGoal) {
            dot.heatGoal = heat;
            dot.hue = burst.hue;
        }
    }
}

export function stepLetters(letters, dt, now) {
    for (const dot of letters) {
        const isFlying = dot.flyingUntil > now;
        if (isFlying) {
            const drag = Math.exp(-DRAG * dt);
            dot.vx *= drag;
            dot.vy = dot.vy * drag + 130 * dt;
        } else {
            dot.vx +=
                (dot.home.x - dot.x) * SPRING * dt - dot.vx * DAMPING * dt;
            dot.vy +=
                (dot.home.y - dot.y) * SPRING * dt - dot.vy * DAMPING * dt;
            dot.blast = Math.max(0, dot.blast - dt * 3);
        }
        dot.x += dot.vx * dt;
        dot.y += dot.vy * dt;
        dot.size += (dot.home.size - dot.size) * Math.min(1, dt * 9);

        dot.heat = Math.max(0, dot.heat - dt * 1.15);
        dot.heatGoal = Math.max(0, dot.heatGoal - dt * 0.95);
        // the colour eases in, a hard switch flickers
        if (dot.heatGoal > dot.heat)
            dot.heat += (dot.heatGoal - dot.heat) * Math.min(1, dt * 9);
    }
}

export function drawLetters(ctx, letters, view, now) {
    const wave = ((now * 0.32) % 1.6) - 0.3;
    const dots = letters.map((dot) => {
        const soft = dot.heat * TINT;
        const across = dot.x / view.width + (dot.y / view.height) * 0.35;
        return {
            x: dot.x,
            y: dot.y,
            size: dot.size * (dot.flyingUntil > now ? 1 + dot.heat * 0.25 : 1),
            hue: dot.hue,
            tint: lerp(soft, Math.min(1, dot.heat * 6), dot.blast),
            glow: 2.7 + dot.heat * 2.4 * dot.blast,
            shine: Math.max(0, 1 - Math.abs(across - wave) * 9),
            ember: dot.ember,
        };
    });
    if (!letters[0].ember || now >= EMBERS_END) return paintGold(ctx, dots);
    drawFlash(ctx, view, now);
    paintGold(ctx, toEmbers(dots, now));
}
