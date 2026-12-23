import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { DateTime } from "luxon";

// function to combine tailwind classes. inspired by shadcn.
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}

// get the next year based on the user's timezone
export function getNextYear(timeZone) {
    return DateTime.local().setZone(timeZone).plus({ years: 1 }).year;
}

/**
 *
 * @param {string (IANA Timezone format)} timeZone
 * @returns {object} time left in year
 *
 * This function calculates the time left in the year based on the user's time zone.
 * It uses Luxon to calculate the difference between now and the end of the year, then
 * returns the difference as an object with months, days, hours, minutes, and seconds.
 *
 * Also, if it's Jan 1st, it returns all zeros so the <Celebration/> component will display
 * for the whole day that day only, then reset to counting down to the end of the year.
 */
export function calculateTimeLeftInYear(timeZone) {
    const now = DateTime.local().setZone(timeZone);
    const endOfYear = DateTime.local().setZone(timeZone).endOf("year");
    // const endOfYear = DateTime.fromISO("2024-01-05T17:01");

    let diff;
    if (now.day === 1 && now.month === 1) {
        // specifically on Jan 1st, show "Happy New Year" for the whole day
        // returning all zeros will make the countdown component show "Happy New Year"
        diff = {
            months: 0,
            days: 0,
            hours: 0,
            minutes: 0,
            seconds: 0,
        };
    } else {
        // otherwise we want time left in year
        diff = endOfYear
            .diff(now, ["months", "days", "hours", "minutes", "seconds", "milliseconds"])
            .toObject();
    }

    return diff;
}

/**
 *
 * @param {string (IANA Timezone format)} timeZone
 * @returns {number} percent progress so far in the year, granularity of days
 *
 * Get current DateTime, use it to get end and start of the year.
 * Use end and start to calculate total days in year, use start and now to
 * calculate days passed so far in the year. Then just calculate a percentage.
 */
export function calculatePercentProgressSoFar(timeZone) {
    const now = DateTime.local().setZone(timeZone);
    const startOfThisYear = DateTime.local(now.year).setZone(timeZone).startOf("year");
    const endOfThisYear = DateTime.local(now.year).setZone(timeZone).endOf("year");

    const totalDaysInYear = endOfThisYear.diff(startOfThisYear, "days").days;
    const daysPassedSoFar = now.diff(startOfThisYear, "days").days;

    return (daysPassedSoFar / totalDaysInYear) * 100;
}
