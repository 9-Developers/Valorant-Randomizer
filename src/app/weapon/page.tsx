"use client";

import { type ChangeEvent, type ReactNode, useEffect, useReducer } from "react";

import { WeaponCategory, WeaponSettings } from "~/app/weapon/_components";
import { weaponCategories } from "~/data/category";
import { Loadout, Shields } from "~/data/loadout";
import { classic, type Weapon, weapons } from "~/data/weapons";
import {
  contains,
  getAffordable,
  invertMany,
  invertOne,
} from "~/lib/functions";

/**
 * Random weapon UI actions.
 */
type Action = Readonly<
  | { type: "GET_WEAPON" }
  | { type: "SELECT_CATEGORY"; weapons: ReadonlyArray<Weapon> }
  | { type: "SELECT_WEAPON"; weapon: Weapon }
  | { type: "SET_LOADOUT"; loadout: Loadout }
  | { type: "SET_MONEY"; money: number }
  | { type: "SET_SHIELDS"; shields: Shields }
>;

/**
 * Random weapon UI state.
 */
type WeaponState = Readonly<{
  affordable: ReadonlyArray<Weapon>;
  loadout: Loadout;
  money: number;
  selectable: ReadonlyArray<Weapon>;
  selected: ReadonlyArray<Weapon>;
  shields: Shields;
  weapon: Weapon;
}>;

/**
 * Get selectable weapons from affordable and selected.
 *
 * @param {Weapon[]} affordable Weapons the user can afford.
 * @param {Weapon[]} selected Weapons the user has selected.
 * @returns {Weapon[]} Weapons that can be randomly selected.
 */
function getSelectable(
  affordable: ReadonlyArray<Weapon>,
  selected: ReadonlyArray<Weapon>,
): ReadonlyArray<Weapon> {
  return selected.filter((weapon) => contains(weapon, affordable));
}

/**
 * Get random weapon from selectable.
 *
 * @param {Weapon[]} selectable Weapons that can be randomly selected.
 */
function getWeapon(selectable: ReadonlyArray<Weapon>): Weapon {
  return selectable[Math.floor(Math.random() * selectable.length)] ?? classic;
}

/**
 * Random weapon state reducer.
 *
 * @param {WeaponState} state Previous state.
 * @param {Action} action UI action.
 * @returns {WeaponState} New state.
 */
function weaponReducer(
  state: Readonly<WeaponState>,
  action: Readonly<Action>,
): Readonly<WeaponState> {
  switch (action.type) {
    case "GET_WEAPON":
      return { ...state, weapon: getWeapon(state.selectable) };
    case "SELECT_CATEGORY": {
      const selected = invertMany(action.weapons, state.selected);
      const selectable = getSelectable(state.affordable, selected);
      const weapon = getWeapon(selectable);

      return { ...state, selectable, selected, weapon };
    }
    case "SELECT_WEAPON": {
      const selected = invertOne(action.weapon, state.selected);
      const selectable = getSelectable(state.affordable, selected);
      const weapon = getWeapon(selectable);

      return { ...state, selectable, selected, weapon };
    }
    case "SET_LOADOUT":
      return { ...state, loadout: action.loadout };
    case "SET_MONEY": {
      const affordable = getAffordable(action.money, weapons);
      const selectable = getSelectable(affordable, state.selected);
      const weapon = getWeapon(selectable);

      return { ...state, affordable, money: action.money, selectable, weapon };
    }
    case "SET_SHIELDS":
      return { ...state, shields: action.shields };
  }
}

export default function WeaponPage(): ReactNode {
  const [weaponState, dispatch] = useReducer(weaponReducer, {
    affordable: weapons,
    loadout: Loadout.BOTH,
    money: 9000,
    selectable: weapons,
    selected: weapons,
    shields: Shields.SHIELDS,
    weapon: classic,
  });

  useEffect(() => dispatch({ type: "GET_WEAPON" }), []);

  function saveLoadout(event: ChangeEvent<HTMLInputElement>) {
    const loadout: Loadout = event.currentTarget.value as Loadout;

    dispatch({ type: "SET_LOADOUT", loadout });
    localStorage.setItem("loadout", loadout);
  }

  function saveShields(event: ChangeEvent<HTMLInputElement>) {
    const shields: Shields = event.currentTarget.value as Shields;

    dispatch({ type: "SET_SHIELDS", shields });
    localStorage.setItem("shields", shields);
  }

  return (
    <>
      <h1 className="text-center">Valorant Weapons</h1>

      <p className="info">
        Get a random weapon from the list below.
        <br />
        All weapons are selected by default. Click on a heading (Sidearms, SMGs,
        etc.) to toggle all weapons in that category. Click on an individual
        weapon to toggle it.
      </p>

      <hr />

      <WeaponSettings
        getWeapon={() => dispatch({ type: "GET_WEAPON" })}
        loadout={weaponState.loadout}
        money={weaponState.money}
        setLoadout={saveLoadout}
        setMoney={(money) => dispatch({ type: "SET_MONEY", money })}
        setShields={saveShields}
        shields={weaponState.shields}
        weapon={weaponState.weapon}
      />

      <hr />

      <div className="weapons-select">
        {weaponCategories.map((category) => (
          <WeaponCategory
            key={category.category}
            category={category.category}
            isAffordable={(weapon) => contains(weapon, weaponState.affordable)}
            isSelected={(weapon) => contains(weapon, weaponState.selected)}
            items={category.items}
            onCategoryClick={() =>
              dispatch({ type: "SELECT_CATEGORY", weapons: category.items })
            }
            onWeaponClick={(weapon) =>
              dispatch({ type: "SELECT_WEAPON", weapon })
            }
          />
        ))}
      </div>
    </>
  );
}
