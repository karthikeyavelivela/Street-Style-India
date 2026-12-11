import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merges class names and lets a later Tailwind class win over an earlier one. */
export const cn = (...inputs) => twMerge(clsx(inputs));
export default cn;
