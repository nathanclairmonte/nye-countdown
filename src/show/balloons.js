import { partyLayout, pixelYear } from "./layout";
import { paintGold } from "./letters";
import { random } from "./math";

const RISE_AFTER = 0.75; // seconds after the explosion
const PATIENCE = 3; // seconds to wait for slow images before the year shows as pixels
const LIGHT = 0.216; // how strongly a burst colours the foil

const images = new Map();

function loadDigit(digit) {
    if (!images.has(digit)) {
        const image = new Image();
        image.src = `/balloons/${digit}.webp`;
        const loading = image.decode().then(() => image);
        // a failed download may work on the next try
        loading.catch(() => images.delete(digit));
        images.set(digit, loading);
    }
    return images.get(digit);
}

/** Downloads the digits of one year. Resolves to an image per character. */
export function loadBalloons(year) {
    return Promise.all([...String(year)].map(loadDigit));
}

/**
 * The year as foil balloons.
 *
 * @param {{ width: number, height: number, ratio: number }} view live size of the screen
 * @param {() => void} onChange runs when the balloons finish loading or fail
 */
export function createBalloons(year, view, onChange) {
    let digits = null; // the images, once they are here
    let hasFailed = false;
    let start = 0;
    let now = 0;
    let balloons = [];

    loadBalloons(year).then(
        (loaded) => {
            digits = loaded;
            start = now;
            layout();
            onChange();
        },
        () => {
            hasFailed = true;
            onChange();
        }
    );

    function layout() {
        if (!digits) return;
        const { y, height } = partyLayout(view).year;
        const overlap = height * 0.02;
        const widths = digits.map(
            (image) => (height * image.naturalWidth) / image.naturalHeight
        );
        let x =
            view.width / 2 -
            (widths.reduce((a, b) => a + b) - overlap * (digits.length - 1)) /
                2;

        balloons = digits.map((image, i) => {
            const previous = balloons[i];
            const width = widths[i];
            const homeX = x + width / 2;
            x += width - overlap;
            const canvas = document.createElement("canvas");
            canvas.width = Math.ceil(width * view.ratio);
            canvas.height = Math.ceil(height * view.ratio);
            const ctx = canvas.getContext("2d");
            ctx.scale(view.ratio, view.ratio);
            const hasRisen = previous && now > previous.risesAt;
            return {
                image,
                canvas,
                ctx,
                width,
                height,
                homeX,
                homeY: y,
                x: hasRisen ? homeX : homeX + random(-40, 40),
                y: hasRisen ? y : view.height + height * (0.7 + i * 0.12),
                vx: 0,
                vy: 0,
                angle: hasRisen ? previous.angle : random(-0.25, 0.25),
                spin: 0,
                phase: previous?.phase ?? random(0, 9),
                risesAt:
                    previous?.risesAt ?? Math.max(start, RISE_AFTER) + i * 0.13,
            };
        });
    }

    function step(dt, pointer) {
        now += dt;
        for (const b of balloons) {
            if (now < b.risesAt) continue;
            const bob = Math.sin(now * 1.2 + b.phase) * 4;
            const sway = Math.sin(now * 0.9 + b.phase) * 0.05;
            b.vx += ((b.homeX - b.x) * 14 - b.vx * 2.6) * dt;
            b.vy += ((b.homeY + bob - b.y) * 14 - b.vy * 3.4) * dt;
            b.spin += ((sway - b.angle) * 22 - b.spin * 2.6) * dt;
            if (pointer) {
                const dx = b.x - pointer.x;
                const dy = b.y - pointer.y;
                if (Math.hypot(dx, dy) < b.height * 0.42) {
                    b.vx += Math.sign(dx) * 420 * dt;
                    b.vy += Math.sign(dy) * 300 * dt;
                    b.spin += Math.sign(dx) * 2.4 * dt;
                }
            }
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.angle += b.spin * dt;
        }
    }

    function drawString(ctx, b) {
        ctx.beginPath();
        ctx.moveTo(
            b.x - Math.sin(b.angle) * b.height * 0.45,
            b.y + b.height * 0.45
        );
        ctx.quadraticCurveTo(
            b.x + Math.sin(now + b.phase) * 26,
            b.y + b.height * 0.8,
            b.homeX + (b.homeX - view.width / 2) * -0.3,
            view.height + 20
        );
        ctx.stroke();
    }

    function drawBalloon(ctx, b, lights) {
        // light the foil on its own canvas, so the colour stays inside the balloon
        const foil = b.ctx;
        foil.globalCompositeOperation = "source-over";
        foil.clearRect(0, 0, b.width, b.height);
        foil.drawImage(b.image, 0, 0, b.width, b.height);
        foil.globalCompositeOperation = "source-atop";
        for (const light of lights) {
            const x = light.x - b.x + b.width / 2;
            const y = light.y - b.y + b.height / 2;
            const shine = foil.createRadialGradient(x, y, 0, x, y, light.reach);
            shine.addColorStop(
                0,
                `hsla(${light.hue},100%,62%,${LIGHT * light.life})`
            );
            shine.addColorStop(1, `hsla(${light.hue},100%,55%,0)`);
            foil.fillStyle = shine;
            foil.fillRect(0, 0, b.width, b.height);
        }
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        ctx.drawImage(b.canvas, -b.width / 2, -b.height / 2, b.width, b.height);
        ctx.restore();
    }

    function draw(ctx, lights) {
        if (!digits) {
            if (hasFailed || now > PATIENCE)
                paintGold(ctx, pixelYear(year, view));
            return;
        }
        const risen = balloons.filter((b) => now >= b.risesAt);
        ctx.strokeStyle = "rgba(240,215,160,.38)";
        ctx.lineWidth = 1.2;
        for (const b of risen) drawString(ctx, b);
        for (const b of risen) drawBalloon(ctx, b, lights);
    }

    /** Draws every balloon at rest, for visitors who prefer no motion. */
    function drawStill(ctx) {
        if (!digits) {
            paintGold(ctx, pixelYear(year, view));
            return;
        }
        for (const b of balloons)
            Object.assign(b, { x: b.homeX, y: b.homeY, angle: 0 });
        ctx.strokeStyle = "rgba(240,215,160,.38)";
        ctx.lineWidth = 1.2;
        for (const b of balloons) drawString(ctx, b);
        for (const b of balloons) drawBalloon(ctx, b, []);
    }

    return { layout, step, draw, drawStill };
}
