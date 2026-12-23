import { DateTime } from "luxon";

const UNITS = ["months", "days", "hours", "minutes", "seconds"];

/**
 * Everything the page needs to know about one instant of the year.
 *
 * The phase is "celebration" for all of Jan 1, "final" for the last 59 seconds of
 * the year, and "countdown" for the rest.
 *
 * @param {number} ms epoch milliseconds
 * @param {string} zone IANA zone, or "local" for the zone of this machine
 */
export function readYear(ms, zone = "local") {
    // whole seconds, so that "1" stays up until midnight instead of turning into 0 early
    const now = DateTime.fromMillis(ms, { zone }).startOf("second");
    const start = now.startOf("year");
    const nextStart = start.plus({ years: 1 });
    const secondsLeft = (nextStart - now) / 1000;

    const isNewYearsDay = now.month === 1 && now.day === 1;
    let phase = "countdown";
    if (isNewYearsDay) phase = "celebration";
    else if (secondsLeft < 60) phase = "final";

    return {
        phase,
        nextYear: now.year + 1,
        // the new year that the page counts to, or celebrates on Jan 1
        party: {
            year: isNewYearsDay ? now.year : now.year + 1,
            midnight: (isNewYearsDay ? start : nextStart).toMillis(),
        },
        secondsLeft,
        timeLeft: nextStart.diff(now, UNITS).toObject(),
        progress: ((now - start) / (nextStart - start)) * 100,
    };
}
