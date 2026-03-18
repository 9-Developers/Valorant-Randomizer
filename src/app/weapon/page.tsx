"use client";

import { type ChangeEvent, type ReactNode, useEffect, useReducer } from "react";

import {
  LoadoutSelect,
  LoadoutSettings,
  RandomLoadout,
} from "~/app/weapon/_components";
import {
  type Armor,
  armors,
  type ArmorSetting,
  classic,
  type Loadout,
  type LoadoutSetting,
  primaries,
  type Primary,
  type Sidearm,
  sidearms,
} from "~/data";
import { contains, getBuyable, invertOne } from "~/lib";

import { Spinner } from "../_components";

/**
 * Local storage armor key.
 */
const armorKey = "armor";
/**
 * Local storage loadout key.
 */
const loadoutKey = "loadout";
/**
 * Local storage money key.
 */
const moneyKey = "money";

/**
 * Random weapon UI actions.
 */
type Action = Readonly<
  | { type: "GET_LOADOUT" }
  | { type: "LOADED" }
  | { type: "SELECT_ARMOR"; armor: Armor }
  | { type: "SELECT_PRIMARY"; primary: Primary }
  | { type: "SELECT_SIDEARM"; sidearm: Sidearm }
  | { type: "SET_ARMOR"; armor: ArmorSetting }
  | { type: "SET_LOADOUT"; loadout: LoadoutSetting }
  | { type: "SET_MONEY"; money: number }
>;

/**
 * Random weapon UI state.
 */
type LoadoutState = Readonly<{
  armorSetting: ArmorSetting;
  isLoading: boolean;
  loadout: Loadout;
  loadoutSetting: LoadoutSetting;
  money: number;
  selectedArmors: ReadonlyArray<Armor>;
  selectedPrimaries: ReadonlyArray<Primary>;
  selectedSidearms: ReadonlyArray<Sidearm>;
}>;

/**
 * Get random loadout.
 *
 * @param {LoadoutState} state Loadout state.
 * @returns {Loadout} Random loadout.
 */
function getLoadout({
  armorSetting,
  loadoutSetting,
  money,
  selectedArmors,
  selectedPrimaries,
  selectedSidearms,
}: Readonly<LoadoutState>): Readonly<Loadout> {
  if (armorSetting === "naked") {
    if (loadoutSetting === "sidearm") {
      return {
        sidearm: getBuyable<Sidearm>(selectedSidearms, money) ?? classic,
      };
    } else if (loadoutSetting === "primary") {
      return {
        primary: getBuyable(selectedPrimaries, money),
        sidearm: classic,
      };
    } else {
      if (Math.random() <= 0.5) {
        const primary = getBuyable(selectedPrimaries, money);
        const remainingMoney = money - (primary?.price ?? 0);
        const sidearm = getBuyable(selectedSidearms, remainingMoney) ?? classic;

        return { primary, sidearm };
      } else {
        const sidearm = getBuyable(selectedSidearms, money) ?? classic;
        const remainingMoney = money - sidearm.price;
        const primary = getBuyable(selectedPrimaries, remainingMoney);

        return { primary, sidearm };
      }
    }
  } else {
    if (loadoutSetting === "sidearm") {
      if (Math.random() <= 0.5) {
        const sidearm = getBuyable(selectedSidearms, money) ?? classic;
        const remainingMoney = money - sidearm.price;
        const armor = getBuyable(selectedArmors, remainingMoney);

        return { armor, sidearm };
      } else {
        const armor = getBuyable(selectedArmors, money);
        const remainingMoney = money - (armor?.price ?? 0);
        const sidearm = getBuyable(selectedSidearms, remainingMoney) ?? classic;

        return { armor, sidearm };
      }
    } else if (loadoutSetting === "primary") {
      if (Math.random() <= 0.5) {
        const primary = getBuyable(selectedPrimaries, money);
        const remainingMoney = money - (primary?.price ?? 0);
        const armor = getBuyable(selectedArmors, remainingMoney);

        return { armor, primary, sidearm: classic };
      } else {
        const armor = getBuyable(selectedArmors, money);
        const remainingMoney = money - (armor?.price ?? 0);
        const primary = getBuyable(selectedPrimaries, remainingMoney);

        return { armor, primary, sidearm: classic };
      }
    } else {
      const random = Math.random();

      if (random <= 1 / 6) {
        const primary = getBuyable(selectedPrimaries, money);
        let remainingMoney = money - (primary?.price ?? 0);
        const armor = getBuyable(selectedArmors, remainingMoney);
        remainingMoney = remainingMoney - (armor?.price ?? 0);
        const sidearm = getBuyable(selectedSidearms, remainingMoney) ?? classic;

        return { armor, primary, sidearm };
      } else if (random <= 2 / 6) {
        const primary = getBuyable(selectedPrimaries, money);
        let remainingMoney = money - (primary?.price ?? 0);
        const sidearm = getBuyable(selectedSidearms, remainingMoney) ?? classic;
        remainingMoney = remainingMoney - sidearm.price;
        const armor = getBuyable(selectedArmors, remainingMoney);

        return { armor, primary, sidearm };
      } else if (random <= 3 / 6) {
        const armor = getBuyable(selectedArmors, money);
        let remainingMoney = money - (armor?.price ?? 0);
        const primary = getBuyable(selectedPrimaries, remainingMoney);
        remainingMoney = remainingMoney - (primary?.price ?? 0);
        const sidearm = getBuyable(selectedSidearms, remainingMoney) ?? classic;

        return { armor, primary, sidearm };
      } else if (random <= 4 / 6) {
        const armor = getBuyable(selectedArmors, money);
        let remainingMoney = money - (armor?.price ?? 0);
        const sidearm = getBuyable(selectedSidearms, remainingMoney) ?? classic;
        remainingMoney = remainingMoney - sidearm.price;
        const primary = getBuyable(selectedPrimaries, remainingMoney);

        return { armor, primary, sidearm };
      } else if (random <= 5 / 6) {
        const sidearm = getBuyable(selectedSidearms, money) ?? classic;
        let remainingMoney = money - sidearm.price;
        const armor = getBuyable(selectedArmors, remainingMoney);
        remainingMoney = remainingMoney - (armor?.price ?? 0);
        const primary = getBuyable(selectedPrimaries, remainingMoney);

        return { armor, primary, sidearm };
      } else {
        const sidearm = getBuyable(selectedSidearms, money) ?? classic;
        let remainingMoney = money - sidearm.price;
        const primary = getBuyable(selectedPrimaries, remainingMoney);
        remainingMoney = remainingMoney - (primary?.price ?? 0);
        const armor = getBuyable(selectedArmors, remainingMoney);

        return { armor, primary, sidearm };
      }
    }
  }
}

/**
 * Random weapon state reducer.
 *
 * @param {LoadoutState} state Previous state.
 * @param {Action} action UI action.
 * @returns {LoadoutState} New state.
 */
function weaponReducer(
  state: Readonly<LoadoutState>,
  action: Readonly<Action>,
): Readonly<LoadoutState> {
  switch (action.type) {
    case "GET_LOADOUT": {
      const loadout = getLoadout(state);

      return {
        ...state,
        loadout,
      };
    }
    case "LOADED":
      return { ...state, isLoading: false };
    case "SELECT_ARMOR": {
      const selectedArmors = invertOne(action.armor, state.selectedArmors);
      const tempState = { ...state, selectedArmors };
      const loadout = getLoadout(tempState);

      return {
        ...tempState,
        loadout,
      };
    }
    case "SELECT_PRIMARY": {
      const selectedPrimaries = invertOne(
        action.primary,
        state.selectedPrimaries,
      );
      const tempState = { ...state, selectedPrimaries };
      const loadout = getLoadout(tempState);

      return {
        ...tempState,
        loadout,
      };
    }
    case "SELECT_SIDEARM": {
      const selectedSidearms = invertOne(
        action.sidearm,
        state.selectedSidearms,
      );
      const tempState = { ...state, selectedSidearms };
      const loadout = getLoadout(tempState);

      return {
        ...tempState,
        loadout,
      };
    }
    case "SET_ARMOR": {
      const tempState = { ...state, armorSetting: action.armor };
      const loadout = getLoadout(tempState);

      return {
        ...tempState,
        loadout,
      };
    }
    case "SET_LOADOUT": {
      const tempState = { ...state, loadoutSetting: action.loadout };
      const loadout = getLoadout(tempState);

      return {
        ...tempState,
        loadout,
      };
    }
    case "SET_MONEY": {
      const tempState = { ...state, money: action.money };
      const loadout = getLoadout(tempState);

      return {
        ...tempState,
        loadout,
      };
    }
  }
}

export default function WeaponPage(): ReactNode {
  const [weaponState, dispatch] = useReducer(weaponReducer, {
    armorSetting: "armor",
    isLoading: true,
    loadout: {
      sidearm: classic,
    },
    loadoutSetting: "both",
    money: NaN,
    selectedArmors: armors,
    selectedPrimaries: primaries,
    selectedSidearms: sidearms,
  });

  useEffect(() => {
    const armor = (localStorage.getItem(armorKey) ?? "armor") as ArmorSetting;
    const loadout = (localStorage.getItem(loadoutKey) ??
      "both") as LoadoutSetting;
    const money = parseInt(localStorage.getItem(moneyKey) ?? "9000");

    dispatch({ type: "SET_ARMOR", armor });
    dispatch({ type: "SET_LOADOUT", loadout });
    dispatch({ type: "SET_MONEY", money });
    dispatch({ type: "GET_LOADOUT" });
    dispatch({ type: "LOADED" });
  }, []);

  function saveArmor(event: ChangeEvent<HTMLInputElement>) {
    const armor: ArmorSetting = event.currentTarget.value as ArmorSetting;

    dispatch({ type: "SET_ARMOR", armor });
    localStorage.setItem(armorKey, armor);
  }

  function saveLoadout(event: ChangeEvent<HTMLInputElement>) {
    const loadout: LoadoutSetting = event.currentTarget.value as LoadoutSetting;

    dispatch({ type: "SET_LOADOUT", loadout });
    localStorage.setItem(loadoutKey, loadout);
  }

  function saveMoney(event: ChangeEvent<HTMLInputElement>) {
    const value = event.currentTarget.value || "0";
    const money = parseInt(value);

    dispatch({ type: "SET_MONEY", money });
    localStorage.setItem(moneyKey, value);
  }

  if (weaponState.isLoading) {
    return <Spinner />;
  }

  return (
    <>
      <h1 className="mb-6 text-center">Valorant Weapons</h1>

      <p className="info">
        Get a random weapon from the list below.
        <br />
        All weapons are selected by default. Click on a heading (Sidearms, SMGs,
        etc.) to toggle all weapons in that category. Click on an individual
        weapon to toggle it.
      </p>

      <hr />

      <div className="flex flex-row justify-between gap-8">
        <RandomLoadout
          getLoadout={() => dispatch({ type: "GET_LOADOUT" })}
          loadout={weaponState.loadout}
          loadoutSetting={weaponState.loadoutSetting}
        />

        <LoadoutSettings
          armorSetting={weaponState.armorSetting}
          loadoutSetting={weaponState.loadoutSetting}
          money={weaponState.money}
          setArmor={saveArmor}
          setLoadout={saveLoadout}
          setMoney={saveMoney}
        />
      </div>

      <hr />

      <LoadoutSelect
        isAffordable={(weapon) => weapon.price <= weaponState.money}
        isArmorSelected={(armor) => contains(armor, weaponState.selectedArmors)}
        isPrimarySelected={(primary) =>
          contains(primary, weaponState.selectedPrimaries)
        }
        isSidearmSelected={(sidearm) =>
          contains(sidearm, weaponState.selectedSidearms)
        }
        onArmorSelect={(armor) => dispatch({ type: "SELECT_ARMOR", armor })}
        onPrimarySelect={(primary) =>
          dispatch({ type: "SELECT_PRIMARY", primary })
        }
        onSidearmSelect={(sidearm) =>
          dispatch({ type: "SELECT_SIDEARM", sidearm })
        }
      />
    </>
  );
}
