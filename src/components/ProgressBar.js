import { PT_Mono } from "next/font/google";
import clsx from "clsx";
import { cellFills } from "@/lib/bar";

const mono = PT_Mono({ weight: ["400"], subsets: ["latin"] });

// adds more decimal places when progress is close to 100, caps at 99.999
const formatProgress = (progress) => {
    if (progress >= 99.9995) return "99.999";
    if (progress >= 99.995) return progress.toFixed(3); // e.g., "99.998"
    if (progress >= 99.95) return progress.toFixed(2); // e.g., "99.97"
    return progress.toFixed(1); // e.g., "87.3"
};

export default function ProgressBar({ progress, nextYear }) {
    return (
        <div className="w-[95%] max-w-[571px] flex flex-col gap-3 items-center justify-center">
            <div className="bg-gray-600 rounded p-0.5 w-full grid grid-cols-[repeat(20,minmax(0,1fr))] gap-0.5">
                {cellFills(progress).map((fill, i) => (
                    <div
                        key={i}
                        data-cell
                        className="h-7 rounded-[1px] overflow-hidden first:rounded-l-sm last:rounded-r-sm"
                    >
                        <div
                            className="h-full bg-green-500 opacity-90"
                            style={{ width: `${fill * 100}%` }}
                        />
                    </div>
                ))}
            </div>
            <p
                className={clsx(
                    "text-base min-[390px]:text-xl sm:text-2xl text-gray-50",
                    mono.className
                )}
            >{`${formatProgress(progress)}% of the way to ${nextYear}!`}</p>
        </div>
    );
}
