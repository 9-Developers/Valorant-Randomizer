import type { Buyable, Named, RandomResult } from "~/data/types";

/**
 * Check if a list contains an item.
 *
 * @param item Item to check presence of.
 * @param list List to check.
 * @return true if item is contained in list, otherwise false.
 */
export function contains<T extends Named>(
  item: T,
  list: ReadonlyArray<T>,
): boolean {
  return list.find((element) => element.name === item.name) !== undefined;
}

/**
 * Get random buyable from selected.
 *
 * @param {Buyable[]} selected Buyables that can be randomly selected.
 * @param {number} money Money used to calculate which items are affordable.
 * @returns {Buyable | undefined} Random buyable.
 */
export function getBuyable<T extends Buyable>(
  selected: ReadonlyArray<T>,
  money: Readonly<number>,
): RandomResult<T | undefined> {
  const affordable = selected.filter((buyable) => buyable.price <= money);
  const item: T | undefined =
    affordable[Math.floor(Math.random() * affordable.length)];

  return {
    item,
    money: money - (item?.price ?? 0),
  };
}

/**
 * Invert the selection of subset.
 *
 * If all items in the subset are contained within selected, then the subset is
 * removed.
 * Otherwise, the missing items in the subset will be added to selection.
 *
 * @param items Items to add or remove.
 * @param list Parent list.
 * @return New selection.
 */
export function invertMany<T extends Named>(
  items: ReadonlyArray<T>,
  list: ReadonlyArray<T>,
): ReadonlyArray<T> {
  const containsAll: boolean = items.every((item) => contains(item, list));
  const filtered: ReadonlyArray<T> = list.filter(
    (element) => !contains(element, items),
  );

  if (containsAll) {
    return filtered;
  } else {
    return [...filtered, ...items];
  }
}

/**
 * Toggle item selection.
 *
 * If the item is contained in selected, then remove it, otherwise add it.
 *
 * @param item Item to toggle.
 * @param list Parent list.
 * @return New selection.
 */
export function invertOne<T extends Named>(
  item: T,
  list: ReadonlyArray<T>,
): ReadonlyArray<T> {
  return contains(item, list)
    ? list.filter((element) => element.name !== item.name)
    : [...list, item];
}
