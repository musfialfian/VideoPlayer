import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 142 -> "2j 22m" */
export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}j` : `${hours}j ${rest}m`;
}

/** 1240 -> "1,2rb" (Indonesian short number) */
export function formatCount(value: number) {
  if (value < 1000) return String(value);
  const thousands = value / 1000;
  return `${thousands.toFixed(thousands >= 10 ? 0 : 1).replace(".", ",")}rb`;
}

/** Stable 0-359 hue from any string, so dummy posters keep their colour. */
export function hueFromSeed(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 360;
  }
  return hash;
}
