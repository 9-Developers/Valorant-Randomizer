import type { Agent, Armor, Primary, Sidearm } from "~/data";

/**
 * Get the icon image path for an agent.
 *
 * @param {string} agent Agent name to get icon path for.
 * @returns {string} Icon image path for an agent.
 */
function getAgentIconPath(agent: string): string {
  return `/images/agents/icons/${agent}.webp`;
}

/**
 * Get the portrait image path for an agent.
 *
 * @param {string} agent Agent name to get portrait path for.
 * @returns {string} Portrait image path for an agent.
 */
function getAgentPortraitPath(agent: string): string {
  return `/images/agents/portraits/${agent}.webp`;
}

/**
 * Get the icon image path for armor.
 *
 * @param {string} armor Armor name to get icon path for.
 * @return {string} Icon image path for armor.
 */
function getArmorIconPath(armor: string): string {
  return `/images/armors/${armor}.webp`;
}

/**
 * Get the icon image path for a primary.
 *
 * @param {string} primary Primary name to get icon path for.
 * @return {string} Icon image path for a primary.
 */
function getPrimaryIconPath(primary: string): string {
  return `/images/primaries/${primary}.webp`;
}

/**
 * Get the icon image path for a sidearm.
 *
 * @param {string} sidearm Sidearm name to get icon path for.
 * @return {string} Icon image path for a sidearm.
 */
function getSidearmIconPath(sidearm: string): string {
  return `/images/sidearms/${sidearm}.webp`;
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
    icon: getArmorIconPath(armor),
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
    icon: getAgentIconPath(agent),
    portrait: getAgentPortraitPath(agent),
    type: "agent",
  };
}

/**
 * Get a weapon.
 *
 * @param {string} weapon Weapon name.
 * @param {number} price Weapon price.
 * @returns {Buyable} Weapon.
 */
export function getPrimary(weapon: string, price: number): Primary {
  return {
    name: weapon,
    icon: getPrimaryIconPath(weapon),
    price: price,
    type: "primary",
  };
}

/**
 * Get a weapon.
 *
 * @param {string} weapon Weapon name.
 * @param {number} price Weapon price.
 * @returns {Buyable} Weapon.
 */
export function getSidearm(weapon: string, price: number): Sidearm {
  return {
    name: weapon,
    icon: getSidearmIconPath(weapon),
    price: price,
    type: "sidearm",
  };
}
