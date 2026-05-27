import type { Agent, Armor, Primary, Sidearm } from "~/data";

/**
 * Get the image path for an item.
 *
 * @param item Item to get image path for.
 * @param folder Type of the item (folder the image is in).
 * @param size Image size.
 * @returns {string} Image path.
 */
function getPath(
  item: Readonly<string>,
  folder: "agents" | "armors" | "primaries" | "roles" | "sidearms",
  size: "icon" | "portrait",
): Readonly<string> {
  return `/images/${folder}/${size}s/${item}.png`;
}

/**
 * Get armor.
 *
 * @param {string} armor Armor name.
 * @param {number} price Armor price.
 * @return {Buyable} Armor.
 */
export function getArmor(armor: string, price: number): Armor {
  return {
    name: armor,
    icon: getPath(armor, "armors", "icon"),
    portrait: getPath(armor, "armors", "portrait"),
    price: price,
    type: "armor",
  };
}

/**
 * Get an agent.
 *
 * @param {string} agent Agent name.
 * @returns {Agent} Agent.
 */
export function getAgent(agent: string): Agent {
  return {
    name: agent,
    icon: getPath(agent, "agents", "icon"),
    portrait: getPath(agent, "agents", "portrait"),
    type: "agent",
  };
}

/**
 * Get a primary weapon.
 *
 * @param {string} weapon Weapon name.
 * @param {number} price Weapon price.
 * @returns {Primary} Primary.
 */
export function getPrimary(weapon: string, price: number): Primary {
  return {
    name: weapon,
    icon: getPath(weapon, "primaries", "icon"),
    portrait: getPath(weapon, "primaries", "portrait"),
    price: price,
    type: "primary",
  };
}

/**
 * Get a sidearm.
 *
 * @param {string} weapon Sidearm name.
 * @param {number} price Sidearm price.
 * @returns {Sidearm} Sidearm.
 */
export function getSidearm(weapon: string, price: number): Sidearm {
  return {
    name: weapon,
    icon: getPath(weapon, "sidearms", "icon"),
    portrait: getPath(weapon, "sidearms", "portrait"),
    price: price,
    type: "sidearm",
  };
}
