import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Join class names; later Tailwind classes win over earlier conflicting ones (w-48 beats w-full). */
export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
