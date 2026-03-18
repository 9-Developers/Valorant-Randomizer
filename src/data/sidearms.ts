import type { Sidearm } from "~/data";
import { getSidearm } from "~/lib";

/**
 * Classic sidearm.
 */
export const classic: Readonly<Sidearm> = getSidearm("Classic", 0);

/**
 * List of sidearms.
 */
export const sidearms: ReadonlyArray<Sidearm> = [
  classic,
  getSidearm("Shorty", 300),
  getSidearm("Frenzy", 450),
  getSidearm("Ghost", 500),
  getSidearm("Bandit", 600),
  getSidearm("Sheriff", 800),
];
