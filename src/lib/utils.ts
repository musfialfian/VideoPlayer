export { cn } from "cn"

/** Stable 0-359 hue from any string, so dummy posters keep their colour. */
export function hueFromSeed(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 360;
  }
  return hash;
}
