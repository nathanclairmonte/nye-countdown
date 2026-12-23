import { TAU, clamp, pick, random } from "./math";

// pairs of hues that look good together: the shell and the heart of a double shell
const HUES = [
    [44, 48],
    [140, 140],
    [338, 338],
    [196, 200],
    [18, 44],
    [270, 290],
    [140, 48],
];
const OPENING_HUES = [0, 1, 0, 2, 0, 3, 1].map((i) => HUES[i]);
export const MIDNIGHT_HUES = HUES[6];

const SHELLS = {
    peony: { count: 130, life: 1.5, drag: 3, gravity: 60, width: 1.9 },
    ring: { count: 64, life: 1.5, drag: 3, gravity: 60, width: 1.9 },
    willow: { count: 95, life: 2.9, drag: 2.5, gravity: 95, width: 1.3 },
    palm: { count: 34, life: 2, drag: 2.2, gravity: 120, width: 3 },
    crackle: { count: 90, life: 1.5, drag: 3, gravity: 60, width: 1.9 },
    double: { count: 140, life: 1.6, drag: 3, gravity: 60, width: 1.9 },
};
const DUST = { drag: 1, gravity: 40, width: 1 };
const MIX = ["peony", "peony", "ring", "willow", "palm", "crackle", "double"];

const FADE = 7.5; // how fast the previous frames fade out, per second
const fadeAfter = (dt) => 1 - Math.exp(-FADE * dt);
// faster fades are lost to 8-bit rounding, which leaves the sky grey on fast screens
const SHORTEST_FADE = 1 / 61;
// the glow of a burst adds up over the frames, so it needs one reference frame rate.
// tuned for 60 per second, because more washes out the letters
const TUNED_AT = 1 / 60;

/**
 * The sky: rockets, sparks and the light they give off.
 *
 * @param {{ width: number, height: number }} view live size of the screen
 * @param {(burst: { x: number, y: number, reach: number, hue: number }) => void} onBurst
 */
export function createSky(view, onBurst) {
    let now = 0;
    let rockets = [];
    let sparks = [];
    let queue = []; // launches with a start time, in sky seconds
    let nextShell = 1.7;
    let shells = 0;
    let unfaded = 0; // seconds drawn since the last fade
    const sky = { lights: [], launch, burst, volley, step };
    return sky;

    function addSpark(x, y, vx, vy, kind, spark) {
        sparks.push({
            x,
            y,
            px: x,
            py: y,
            vx,
            vy,
            kind,
            maxLife: spark.life,
            ...spark,
        });
    }

    function launch(targetX, targetY, type = pick(MIX), hues = pick(HUES)) {
        const { width, height } = view;
        const gravity = height * 0.9;
        const vy = -Math.sqrt(2 * gravity * Math.max(1, height - targetY));
        const time = -vy / gravity;
        const x = clamp(targetX + random(-0.12, 0.12) * width, 0, width);
        rockets.push({
            x,
            y: height,
            vx: (targetX - x) / time,
            vy,
            gravity,
            time,
            type,
            hues,
        });
    }

    function burst(x, y, type, hues, scale = 1) {
        const { width, height } = view;
        const shell = SHELLS[type];
        const radius =
            Math.min(Math.max(width, 520), height * 1.25) * 0.62 * scale;
        const count = Math.round(shell.count * (width > 700 ? 1 : 0.7));
        const spin = random(0, TAU);
        const tilt = random(0.25, 0.9);

        for (let i = 0; i < count; i++) {
            let dx;
            let dy;
            let speed = 1;
            if (type === "ring") {
                const angle = (i / count) * TAU;
                const a = Math.cos(angle);
                const b = Math.sin(angle) * tilt;
                dx = a * Math.cos(spin) - b * Math.sin(spin);
                dy = a * Math.sin(spin) + b * Math.cos(spin);
            } else {
                // points on a sphere seen from the front, which reads as a round shell
                const z = 1 - (2 * (i + 0.5)) / count;
                const r = Math.sqrt(1 - z * z);
                const angle = i * 2.39996 + spin;
                dx = r * Math.cos(angle);
                dy = r * Math.sin(angle);
                speed =
                    type === "palm" ? random(0.8, 1.05) : random(0.88, 1.04);
            }
            const isHeart = type === "double" && i % 2 === 1;
            if (isHeart) speed *= 0.5;
            const push = speed * radius * 1.5;
            addSpark(x, y, dx * push, dy * push, type, {
                ...shell,
                life: shell.life * random(0.75, 1.1),
                hue: hues[isHeart ? 1 : 0],
            });
        }
        sky.lights.push({ x, y, hue: hues[0], life: 1, reach: radius * 1.5 });
        onBurst({ x, y, reach: radius * 0.9, hue: hues[0] });
    }

    function volley() {
        const spots =
            view.width > 700
                ? [0.14, 0.86, 0.3, 0.7, 0.5, 0.08, 0.92]
                : [0.2, 0.8, 0.5, 0.3, 0.7];
        spots.forEach((x, i) => {
            const type = i === 4 ? "willow" : i % 3 ? "peony" : "double";
            queue.push({
                at: now + i * 0.19,
                x,
                y: i % 2 ? 0.2 : 0.27,
                type,
                hues: OPENING_HUES[i],
            });
        });
    }

    function launchNextShell() {
        shells++;
        if (shells % 9 === 0) {
            volley();
            nextShell = 2.6;
            return;
        }
        // mostly at the sides, so the text in the middle stays clear
        const side = Math.random();
        const x =
            side < 0.42
                ? random(0.06, 0.3)
                : side < 0.84
                  ? random(0.7, 0.94)
                  : random(0.3, 0.7);
        launch(view.width * x, view.height * random(0.12, 0.42));
        nextShell = random(0.45, 1.15);
    }

    function drawLights(ctx, dt) {
        const strength = fadeAfter(dt) / fadeAfter(TUNED_AT);
        for (const light of sky.lights) {
            const { x, y, hue, reach } = light;
            const alpha = 0.13 * light.life ** 2 * strength;
            const bloom = ctx.createRadialGradient(x, y, 0, x, y, reach * 0.55);
            bloom.addColorStop(0, `hsla(${hue},100%,75%,${alpha})`);
            bloom.addColorStop(1, `hsla(${hue},100%,50%,0)`);
            ctx.fillStyle = bloom;
            ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
            light.life -= dt * 1.5;
        }
        sky.lights = sky.lights.filter((light) => light.life > 0);
    }

    function drawRockets(ctx, dt) {
        ctx.strokeStyle = "hsla(42,100%,78%,.9)";
        ctx.lineWidth = 2;
        rockets = rockets.filter((rocket) => {
            const { x, y } = rocket;
            rocket.x += rocket.vx * dt;
            rocket.vy += rocket.gravity * dt;
            rocket.y += rocket.vy * dt;
            rocket.time -= dt;
            line(ctx, x, y, rocket.x, rocket.y);
            if (Math.random() < 0.7) {
                addSpark(
                    rocket.x,
                    rocket.y,
                    random(-14, 14),
                    random(10, 50),
                    "dust",
                    { ...DUST, life: 0.45, hue: 38 }
                );
            }
            if (rocket.time > 0.04) return true;
            burst(rocket.x, rocket.y, rocket.type, rocket.hues);
            return false;
        });
    }

    function drawSparks(ctx, dt) {
        for (const spark of [...sparks]) {
            const drag = Math.exp(-spark.drag * dt);
            spark.vx *= drag;
            spark.vy = spark.vy * drag + spark.gravity * dt;
            spark.px = spark.x;
            spark.py = spark.y;
            spark.x += spark.vx * dt;
            spark.y += spark.vy * dt;
            spark.life -= dt;

            const left = clamp(spark.life / spark.maxLife, 0, 1);
            const isWillow = spark.kind === "willow";
            let alpha = Math.min(1, left * 1.7);
            if (!isWillow && left < 0.45 && Math.random() < 0.35) alpha *= 0.25; // twinkle
            if (
                spark.kind === "crackle" &&
                spark.life < 0.12 &&
                !spark.hasCracked
            ) {
                spark.hasCracked = true;
                for (let i = 0; i < 3; i++) {
                    addSpark(
                        spark.x,
                        spark.y,
                        random(-90, 90),
                        random(-90, 90),
                        "dust",
                        {
                            drag: 3,
                            gravity: 20,
                            width: 1.4,
                            life: 0.28,
                            hue: 48,
                        }
                    );
                }
            }
            ctx.strokeStyle = `hsla(${spark.hue},${isWillow ? 85 : 100}%,${48 + 42 * left * left}%,${alpha})`;
            ctx.lineWidth = spark.width * (0.5 + left * 0.6);
            line(ctx, spark.px, spark.py, spark.x, spark.y);
        }
        sparks = sparks.filter((spark) => spark.life > 0);
    }

    /** Moves everything by dt seconds and draws it over the fading previous frame. */
    function step(ctx, dt) {
        now += dt;
        unfaded += dt;
        if (unfaded >= SHORTEST_FADE) {
            ctx.globalCompositeOperation = "destination-out";
            ctx.fillStyle = `rgba(0,0,0,${fadeAfter(unfaded)})`;
            ctx.fillRect(0, 0, view.width, view.height);
            unfaded = 0;
        }
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        drawLights(ctx, dt);
        drawRockets(ctx, dt);
        drawSparks(ctx, dt);

        const due = queue.filter((shot) => shot.at <= now);
        queue = queue.filter((shot) => shot.at > now);
        for (const { x, y, type, hues } of due)
            launch(x * view.width, y * view.height, type, hues);
        nextShell -= dt;
        if (nextShell < 0) launchNextShell();
    }
}

function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
}
