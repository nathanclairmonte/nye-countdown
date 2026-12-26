import { createBalloons } from "./balloons";
import { createSky } from "./fireworks";
import {
    createLetters,
    drawLetters,
    explodeLetters,
    lightLetters,
    paintGold,
    relayoutLetters,
    stepLetters,
} from "./letters";
import { clamp, progress, smooth } from "./math";
import { clearGlows } from "./paint";
import {
    BREATH,
    FIRST_NUMBER,
    WIND_UP,
    createNumber,
    drawNumber,
    paintNumber,
    windUpDots,
} from "./numbers";

export { loadBalloons } from "./balloons";

const MAX_STEP = 0.034; // longest step of a spring, in seconds
const LATE = 1.5; // seconds after midnight from which the explosion counts as missed
// the first rockets rise unseen, so the explosion has the dark to itself
const SKY_SHOWS = [0.8, 1]; // seconds after the explosion

/**
 * The last 59 seconds of the year and the celebration, on two canvases.
 *
 * The countdown is a pure function of the clock, so a tab that wakes up late draws the
 * right number at the right moment of its motion. The celebration is a simulation that
 * starts at midnight, or at once when the page loads on Jan 1.
 *
 * @param {object} options
 * @param {HTMLElement} options.root element that sets the size and takes the pointer
 * @param {HTMLCanvasElement} options.back canvas for the sky
 * @param {HTMLCanvasElement} options.front canvas for the numbers, letters and balloons
 * @param {number} options.midnight epoch milliseconds of the new year
 * @param {number} options.year the new year
 * @returns {() => void} stops the show and removes every listener
 */
export function createShow({ root, back, front, midnight, year }) {
    const sky = back.getContext("2d");
    const stage = front.getContext("2d");
    const view = { width: 0, height: 0, ratio: 1 };
    const prefersLess = window.matchMedia("(prefers-reduced-motion: reduce)");

    let party = null;
    let hasPlayed = false; // something was on screen already, so a late party starts in place
    let isStopped = false;
    let number = null;
    let pointer = null;
    let lastFrame = null;
    let frameId = 0;
    let timerId = 0;

    const elapsed = () => (Date.now() - midnight) / 1000;

    function requestFrame() {
        cancelAnimationFrame(frameId);
        if (isStopped) return;
        frameId = requestAnimationFrame(frame);
    }

    function wakeAt(seconds) {
        clearTimeout(timerId);
        lastFrame = null;
        timerId = setTimeout(
            requestFrame,
            Math.max(0, (seconds - elapsed()) * 1000)
        );
    }

    function startParty(isExploding) {
        const balloons = createBalloons(year, view, requestFrame);
        const isStill = prefersLess.matches;
        const show = {
            isStill,
            isExploding,
            now: 0,
            balloons,
            letters: null,
            fireworks: null,
        };
        show.fireworks = createSky(view, (burst) =>
            lightLetters(show.letters, burst, show.now)
        );
        show.letters = isExploding
            ? explodeLetters(windUpDots(1, view), view)
            : createLetters(view);
        if (!isStill) show.fireworks.volley();
        return show;
    }

    function endParty() {
        if (!party) return;
        party = null;
        hasPlayed = true;
        sky.clearRect(0, 0, view.width, view.height);
    }

    function drawCountdown(time) {
        const value = Math.ceil(-time);
        if (value > FIRST_NUMBER) return wakeAt(-FIRST_NUMBER);

        hasPlayed = true;
        const age = prefersLess.matches ? BREATH : value + time;
        if (number?.value !== value)
            number = { value, ...createNumber(value, view) };
        drawNumber(stage, number, age, view);
        // nothing moves between a landed number and the next second
        if (age < BREATH) requestFrame();
        else wakeAt(1 - value);
    }

    function drawStillParty() {
        paintGold(stage, party.letters);
        party.balloons.drawStill(stage);
    }

    function drawParty(dt) {
        party.fireworks.step(sky, dt);
        // the springs need short steps, or a slow frame makes them overshoot
        const steps = Math.ceil(dt / MAX_STEP);
        for (let i = 0; i < steps; i++) {
            const step = dt / steps;
            party.now += step;
            stepLetters(party.letters, step, party.now);
            party.balloons.step(step, pointer);
        }
        back.style.opacity = party.isExploding
            ? smooth(progress(party.now, ...SKY_SHOWS))
            : 1;
        drawLetters(stage, party.letters, view, party.now);
        party.balloons.draw(stage, party.fireworks.lights);
        requestFrame();
    }

    function frame(timestamp) {
        const dt =
            lastFrame === null
                ? 0.016
                : clamp((timestamp - lastFrame) / 1000, 0.001, 0.1);
        lastFrame = timestamp;
        stage.clearRect(0, 0, view.width, view.height);

        // compared here because Chrome can skip the change event while frames are running
        if (party && party.isStill !== prefersLess.matches) endParty();

        const time = elapsed();
        if (time < 0) {
            endParty();
            drawCountdown(time);
            return;
        }
        if (prefersLess.matches) {
            party ??= startParty(false);
            drawStillParty();
            return;
        }
        if (!party && hasPlayed && time < WIND_UP) {
            paintNumber(stage, windUpDots(time / WIND_UP, view));
            requestFrame();
            return;
        }
        party ??= startParty(!hasPlayed || time < LATE);
        drawParty(dt);
    }

    function resize() {
        view.width = root.clientWidth;
        view.height = root.clientHeight;
        view.ratio = Math.min(2, window.devicePixelRatio || 1);
        for (const ctx of [sky, stage]) {
            ctx.canvas.width = Math.round(view.width * view.ratio);
            ctx.canvas.height = Math.round(view.height * view.ratio);
            ctx.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
        }
        if (!view.width || !view.height) return;
        number = null;
        if (party) {
            relayoutLetters(party.letters, view);
            party.balloons.layout();
        }
        // a resized canvas is blank, so draw now instead of one frame later
        frame(performance.now());
    }

    // the browser gives back blank canvases after it loses the graphics process
    function restore() {
        clearGlows();
        resize();
    }

    const toPoint = (event) => {
        const box = root.getBoundingClientRect();
        return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const movePointer = (event) => (pointer = toPoint(event));
    const dropPointer = () => (pointer = null);
    const launchRocket = (event) => {
        if (!party || prefersLess.matches) return;
        const { x, y } = toPoint(event);
        party.fireworks.launch(x, y);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(root);
    prefersLess.addEventListener("change", requestFrame);
    for (const canvas of [back, front])
        canvas.addEventListener("contextrestored", restore);
    root.addEventListener("pointermove", movePointer);
    root.addEventListener("pointerleave", dropPointer);
    root.addEventListener("pointerdown", launchRocket);

    return () => {
        isStopped = true;
        cancelAnimationFrame(frameId);
        clearTimeout(timerId);
        observer.disconnect();
        prefersLess.removeEventListener("change", requestFrame);
        for (const canvas of [back, front])
            canvas.removeEventListener("contextrestored", restore);
        root.removeEventListener("pointermove", movePointer);
        root.removeEventListener("pointerleave", dropPointer);
        root.removeEventListener("pointerdown", launchRocket);
    };
}
