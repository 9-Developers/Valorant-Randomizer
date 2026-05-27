import type { Armor } from "~/data";
import { getArmor } from "~/lib";

/**
 * List of armors.
 */
export const armors: ReadonlyArray<Armor> = [
  getArmor("Light Armor", 400),
  getArmor("Regen Shield", 650),
  getArmor("Heavy Armor", 1000),
];
