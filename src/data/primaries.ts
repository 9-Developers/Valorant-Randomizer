import type { Primary } from "~/data";
import { getPrimary } from "~/lib";

/**
 * List of SMGs.
 */
export const smgs: ReadonlyArray<Primary> = [
  getPrimary("Stinger", 1100),
  getPrimary("Spectre", 1600),
];

/**
 * List of rifles.
 */
export const rifles: ReadonlyArray<Primary> = [
  getPrimary("Bulldog", 2050),
  getPrimary("Guardian", 2250),
  getPrimary("Warden", 2900),
  getPrimary("Phantom", 2900),
  getPrimary("Vandal", 2900),
];

/**
 * List of shotguns.
 */
export const shotguns: ReadonlyArray<Primary> = [
  getPrimary("Bucky", 850),
  getPrimary("Judge", 1850),
];

/**
 * List of snipers.
 */
export const snipers: ReadonlyArray<Primary> = [
  getPrimary("Marshal", 950),
  getPrimary("Outlaw", 2400),
  getPrimary("Operator", 4700),
];

/**
 * List of LMGs.
 */
export const lmgs: ReadonlyArray<Primary> = [
  getPrimary("Ares", 1600),
  getPrimary("Odin", 3200),
];

/**
 * List of non-sidearm weapons.
 */
export const primaries: ReadonlyArray<Primary> = [
  ...smgs,
  ...rifles,
  ...shotguns,
  ...snipers,
  ...lmgs,
];
