import { PT_Mono } from "next/font/google";
import clsx from "clsx";
import { cellFills } from "@/lib/bar";
import styles from "./ProgressBar.module.css";

const mono = PT_Mono({ weight: ["400"], subsets: ["latin"] });

// adds more decimal places when progress is close to 100, caps at 99.999
const formatProgress = (progress) => {
    if (progress >= 99.9995) return "99.999";
    if (progress >= 99.995) return progress.toFixed(3); // e.g., "99.998"
    if (progress >= 99.95) return progress.toFixed(2); // e.g., "99.97"
    return progress.toFixed(1); // e.g., "87.3"
};

function Cells({ fills }) {
    return (
        <div className={styles.cells}>
            {fills.map((fill, i) => (
                <div
                    key={i}
                    data-cell
                    className={styles.cell}
                    style={{ "--i": i }}
                >
                    <div
                        className={styles.fill}
                        style={{ width: `${fill * 100}%` }}
                    />
                    {fill > 0 && fill < 1 && (
                        <div
                            className={styles.edge}
                            style={{ left: `calc(${fill * 100}% - 2px)` }}
                        />
                    )}
                </div>
            ))}
        </div>
    );
}

export default function ProgressBar({ progress, nextYear }) {
    const fills = cellFills(progress);

    return (
        <div className="absolute left-1/2 top-1/2 w-[94%] max-w-[720px] -translate-x-1/2 -translate-y-1/2">
            <div className="transition-[scale] duration-[160ms] ease-out group-data-[hidden=true]:[scale:0.92] motion-reduce:transition-none">
                <div className={styles.glass} data-bar>
                    <Cells fills={fills} />
                    <span className={styles.gloss} />
                </div>
                <div className={styles.reflection} aria-hidden="true">
                    <div className={styles.glass}>
                        <Cells fills={fills} />
                    </div>
                </div>
            </div>
            <p
                className={clsx(
                    "absolute inset-x-0 top-[calc(50%+46px)] text-center text-[clamp(16px,4.8vw,24px)] leading-[1.2] text-gray-50",
                    mono.className
                )}
            >{`${formatProgress(progress)}% of the way to ${nextYear}!`}</p>
        </div>
    );
}
