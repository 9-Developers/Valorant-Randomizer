/**
 * Type which contains a name and icon.
 */
export type Named = Readonly<{
  /** Item name. */
  name: string;
  /** Icon file path (e.g. "/images/agents/icons/Jett.webp"). */
  icon: string;
}>;

/**
 * Agent data.
 */
export type Agent = Named & {
  /** Portrait file path (e.g. "/images/agents/portraits/Jett.webp"). */
  portrait: string;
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

export type Armor = Buyable & { type: "armor" };

export type Primary = Buyable & { type: "primary" };

export type Sidearm = Buyable & { type: "sidearm" };

/**
 * Random loadout.
 */
export type Loadout = Readonly<{
  /** Optional armor. */
  armor?: Armor;
  /** Optional primary. */
  primary?: Primary;
  /** Sidearm. */
  sidearm: Sidearm;
}>;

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
export type LoadoutSetting = "both" | "primary" | "sidearm";
