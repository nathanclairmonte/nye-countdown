import { useEffect, useRef, useState } from "react";
import { PT_Mono } from "next/font/google";
import clsx from "clsx";

const mono = PT_Mono({ weight: ["400"], subsets: ["latin"] });

const PRELOAD_SECONDS = 600;
const PATIENCE = 2000; // ms of empty screen before plain text steps in

/**
 * Loads the canvas code and the balloons shortly before they are needed, so that the
 * rest of the year never downloads them. Tries again when the show starts. Until the code
 * is here, a late or failed download makes the text itself take the stage.
 */
function useShowModule(phase, isSoon, year) {
    const [module, setModule] = useState(null);
    const [isLate, setIsLate] = useState(false);
    const isNeeded = isSoon || phase !== "countdown";

    useEffect(() => {
        if (!isNeeded || module) return;
        let isCurrent = true;
        import("@/show/createShow").then(
            (loaded) => {
                if (!isCurrent) return;
                // the show has its own fallback for balloons that do not load
                loaded.loadBalloons(year).catch(() => {});
                setModule(loaded);
            },
            () => isCurrent && setIsLate(true)
        );
        return () => {
            isCurrent = false;
        };
    }, [isNeeded, module, phase, year]);

    useEffect(() => {
        if (phase === "countdown" || module) return;
        const timer = setTimeout(() => setIsLate(true), PATIENCE);
        return () => clearTimeout(timer);
    }, [phase, module]);

    return { module, isPlain: isLate && !module };
}

function Stage({ createShow, midnight, year }) {
    const root = useRef(null);
    const back = useRef(null);
    const front = useRef(null);

    useEffect(
        () =>
            createShow({
                root: root.current,
                back: back.current,
                front: front.current,
                midnight,
                year,
            }),
        [createShow, midnight, year]
    );

    return (
        <div
            ref={root}
            aria-hidden="true"
            className="absolute inset-0 touch-manipulation"
        >
            <canvas ref={back} className="absolute inset-0 h-full w-full" />
            <canvas ref={front} className="absolute inset-0 h-full w-full" />
        </div>
    );
}

/** The last 59 seconds and the celebration, with the same content as text for screen readers. */
export default function Show({ phase, secondsLeft, year, midnight }) {
    const { module, isPlain } = useShowModule(
        phase,
        secondsLeft <= PRELOAD_SECONDS,
        year
    );

    return (
        <>
            {module && phase !== "countdown" && (
                <Stage
                    createShow={module.createShow}
                    midnight={midnight}
                    year={year}
                />
            )}
            {phase === "final" && (
                <p
                    role="timer"
                    className={clsx(
                        isPlain ? "text-[12rem] text-gray-50" : "sr-only",
                        mono.className
                    )}
                >
                    {secondsLeft}
                    <span className="sr-only">
                        {secondsLeft === 1 ? " second left" : " seconds left"}
                    </span>
                </p>
            )}
            {/* always in the page, because screen readers only announce changes to a region they know */}
            <p
                role="status"
                className={clsx(
                    isPlain
                        ? "px-5 text-center text-6xl text-[#ffe9b8]"
                        : "sr-only",
                    mono.className
                )}
            >
                {phase === "celebration" && `Happy New Year ${year}!`}
            </p>
        </>
    );
}
