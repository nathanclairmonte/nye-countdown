import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// function to combine tailwind classes. inspired by shadcn.
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}
