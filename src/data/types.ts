/**
 * Type which contains a name and icon.
 */
export type Named = Readonly<{
  /** Item name. */
  name: string;
  /** Icon file path (e.g. "/images/agents/icons/Jett.webp"). */
  icon: string;
  /** Portrait file path (e.g. "/images/agents/portraits/Jett.webp"). */
  portrait: string;
}>;

/**
 * Agent data.
 */
export type Agent = Named & {
  type: "agent";
};

/**
 * Weapon data.
 */
export type Buyable = Named &
  Readonly<{
    /** Price. */
    price: number;
  }>;

/**
 * Armor buyable.
 */
export type Armor = Buyable & { type: "armor" };

/**
 * Primary weapon buyable.
 */
export type Primary = Buyable & { type: "primary" };

/**
 * Sidearm buyable.
 */
export type Sidearm = Buyable & { type: "sidearm" };

/**
 * Category of named items.
 */
export type Category<T extends Named> = Readonly<{
  /** Category name. */
  category: string;
  /** Category items. */
  items: ReadonlyArray<T>;
}>;

/**
 * Armor option.
 */
export type ArmorSetting = "armor" | "naked";

/**
 * Loadout option.
 */
export type LoadoutSetting = "both" | "primary" | "sidearm" | "weapon";

/**
 * Result of a random "purchase".
 */
export type RandomResult<T> = Readonly<{
  /** Random item. */
  item: T;
  /** Remaining money after "purchase". */
  money: number;
}>;
