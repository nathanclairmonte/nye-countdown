import { DotGothic16 } from "next/font/google";
import { cn } from "@/lib/utils";

const gothic = DotGothic16({ weight: ["400"], subsets: ["latin"] });

// the text grows as the larger units drop away
const SIZES = {
    months: "text-[0.6rem] min-[320px]:text-xs min-[377px]:text-sm sm:text-lg md:text-2xl text-center",
    days: "text-xs min-[320px]:text-sm min-[390px]:text-base sm:text-lg md:text-xl",
    hours: "text-sm min-[320px]:text-base min-[390px]:text-xl sm:text-2xl md:text-3xl",
    minutes: "text-xl min-[390px]:text-3xl sm:text-5xl md:text-6xl",
};
const UNITS = ["months", "days", "hours", "minutes", "seconds"];

export default function Countdown({ timeLeft, isFinal }) {
    const shown = UNITS.filter((unit) => timeLeft[unit] > 0);

    if (isFinal) {
        return (
            <div
                className={cn(
                    "text-[12rem] sm:text-[14rem] md:text-[17rem] text-gray-50",
                    gothic.className
                )}
            >
                {timeLeft.seconds}
            </div>
        );
    }

    return (
        <div
            className={cn(
                "absolute bottom-20 text-gray-50",
                SIZES[shown[0]],
                gothic.className
            )}
        >
            {shown
                .map((unit) => {
                    const count = timeLeft[unit];
                    return `${count} ${count === 1 ? unit.slice(0, -1) : unit}`;
                })
                .join(", ")}
        </div>
    );
}
