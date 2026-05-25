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
  type LoadoutSetting,
  primaries,
  type Primary,
  type RandomResult,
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
  | {
      type: "LOADED";
      armor: ArmorSetting;
      loadout: LoadoutSetting;
      money: number;
    }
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
export type LoadoutState = Readonly<
  | {
      isLoading: true;
      selectedArmors: readonly Armor[];
      selectedPrimaries: readonly Primary[];
      selectedSidearms: readonly Sidearm[];
    }
  | {
      armor?: Armor;
      armorSetting: "armor";
      isLoading: false;
      loadoutSetting: "weapon";
      money: number;
      selectedArmors: readonly Armor[];
      selectedPrimaries: readonly Primary[];
      selectedSidearms: readonly Sidearm[];
      weapon: Primary | Sidearm;
    }
  | {
      armor?: Armor;
      armorSetting: "armor";
      isLoading: false;
      loadoutSetting: "both";
      money: number;
      primary?: Primary;
      selectedArmors: readonly Armor[];
      selectedPrimaries: readonly Primary[];
      selectedSidearms: readonly Sidearm[];
      sidearm: Sidearm;
    }
  | {
      armor?: Armor;
      armorSetting: "armor";
      isLoading: false;
      loadoutSetting: "primary";
      money: number;
      primary?: Primary;
      selectedArmors: readonly Armor[];
      selectedPrimaries: readonly Primary[];
      selectedSidearms: readonly Sidearm[];
    }
  | {
      armor?: Armor;
      armorSetting: "armor";
      isLoading: false;
      loadoutSetting: "sidearm";
      money: number;
      selectedArmors: readonly Armor[];
      selectedPrimaries: readonly Primary[];
      selectedSidearms: readonly Sidearm[];
      sidearm: Sidearm;
    }
  | {
      armorSetting: "naked";
      isLoading: false;
      loadoutSetting: "weapon";
      money: number;
      selectedArmors: readonly Armor[];
      selectedPrimaries: readonly Primary[];
      selectedSidearms: readonly Sidearm[];
      weapon: Primary | Sidearm;
    }
  | {
      armorSetting: "naked";
      isLoading: false;
      loadoutSetting: "both";
      money: number;
      primary?: Primary;
      selectedArmors: readonly Armor[];
      selectedPrimaries: readonly Primary[];
      selectedSidearms: readonly Sidearm[];
      sidearm: Sidearm;
    }
  | {
      armorSetting: "naked";
      isLoading: false;
      loadoutSetting: "primary";
      money: number;
      primary?: Primary;
      selectedArmors: readonly Armor[];
      selectedPrimaries: readonly Primary[];
      selectedSidearms: readonly Sidearm[];
    }
  | {
      armorSetting: "naked";
      isLoading: false;
      loadoutSetting: "sidearm";
      money: number;
      selectedArmors: readonly Armor[];
      selectedPrimaries: readonly Primary[];
      selectedSidearms: readonly Sidearm[];
      sidearm: Sidearm;
    }
>;

function getLoadout(
  armorSetting: ArmorSetting,
  loadoutSetting: LoadoutSetting,
  money: number,
  selectedArmors: readonly Armor[],
  selectedPrimaries: readonly Primary[],
  selectedSidearms: readonly Sidearm[],
): Readonly<LoadoutState> {
  const random: number = Math.random();

  if (loadoutSetting === "both") {
    let armor: RandomResult<Armor | undefined>;
    let primary: RandomResult<Primary | undefined>;
    let sidearm: RandomResult<Sidearm | undefined>;

    if (random <= 1 / 6) {
      primary = getBuyable(selectedPrimaries, money);
      armor =
        armorSetting === "armor"
          ? getBuyable(selectedArmors, primary.money)
          : { item: undefined, money: primary.money };
      sidearm = getBuyable(selectedSidearms, armor.money);
    } else if (random <= 2 / 6) {
      primary = getBuyable(selectedPrimaries, money);
      sidearm = getBuyable(selectedSidearms, primary.money);
      armor =
        armorSetting === "armor"
          ? getBuyable(selectedArmors, sidearm.money)
          : { item: undefined, money: sidearm.money };
    } else if (random <= 3 / 6) {
      armor =
        armorSetting === "armor"
          ? getBuyable(selectedArmors, money)
          : { item: undefined, money: money };
      primary = getBuyable(selectedPrimaries, armor.money);
      sidearm = getBuyable(selectedSidearms, primary.money);
    } else if (random <= 4 / 6) {
      armor =
        armorSetting === "armor"
          ? getBuyable(selectedArmors, money)
          : { item: undefined, money: money };
      sidearm = getBuyable(selectedSidearms, armor.money);
      primary = getBuyable(selectedPrimaries, sidearm.money);
    } else if (random <= 5 / 6) {
      sidearm = getBuyable(selectedSidearms, money) ?? classic;
      armor =
        armorSetting === "armor"
          ? getBuyable(selectedArmors, sidearm.money)
          : { item: undefined, money: sidearm.money };
      primary = getBuyable(selectedPrimaries, armor.money);
    } else {
      sidearm = getBuyable(selectedSidearms, money) ?? classic;
      primary = getBuyable(selectedPrimaries, sidearm.money);
      armor =
        armorSetting === "armor"
          ? getBuyable(selectedArmors, primary.money)
          : { item: undefined, money: primary.money };
    }

    return {
      armor: armor.item,
      armorSetting,
      isLoading: false,
      loadoutSetting,
      money,
      primary: primary.item,
      selectedArmors,
      selectedPrimaries,
      selectedSidearms,
      sidearm: sidearm.item ?? classic,
    };
  } else if (loadoutSetting === "primary") {
    let armor: RandomResult<Armor | undefined>;
    let primary: RandomResult<Primary | undefined>;

    if (random < 0.5) {
      primary = getBuyable(selectedPrimaries, money);
      armor = getBuyable(selectedArmors, primary.money);
    } else {
      armor = getBuyable(selectedArmors, money);
      primary = getBuyable(selectedPrimaries, armor.money);
    }

    return {
      armor: armor.item,
      armorSetting,
      isLoading: false,
      loadoutSetting,
      money,
      primary: primary.item,
      selectedArmors,
      selectedPrimaries,
      selectedSidearms,
    };
  } else if (loadoutSetting === "sidearm") {
    let armor: RandomResult<Armor | undefined>;
    let sidearm: RandomResult<Sidearm | undefined>;

    if (random < 0.5) {
      sidearm = getBuyable(selectedSidearms, money);
      armor = getBuyable(selectedArmors, sidearm.money);
    } else {
      armor = getBuyable(selectedArmors, money);
      sidearm = getBuyable(selectedSidearms, armor.money);
    }

    return {
      armor: armor.item,
      armorSetting,
      isLoading: false,
      loadoutSetting,
      money,
      selectedArmors,
      selectedPrimaries,
      selectedSidearms,
      sidearm: sidearm.item ?? classic,
    };
  } else {
    let armor: RandomResult<Armor | undefined>;
    let weapon: RandomResult<Primary | Sidearm | undefined>;

    if (random < 0.5) {
      weapon = getBuyable([...selectedSidearms, ...selectedPrimaries], money);
      armor = getBuyable(selectedArmors, weapon.money);
    } else {
      armor = getBuyable(selectedArmors, money);
      weapon = getBuyable(
        [...selectedSidearms, ...selectedPrimaries],
        armor.money,
      );
    }

    return {
      armor: armor.item,
      armorSetting,
      isLoading: false,
      loadoutSetting,
      money,
      selectedArmors,
      selectedPrimaries,
      selectedSidearms,
      weapon: weapon.item ?? classic,
    };
  }
}

function weaponReducer(
  state: Readonly<LoadoutState>,
  action: Readonly<Action>,
): Readonly<LoadoutState> {
  switch (action.type) {
    case "GET_LOADOUT": {
      if (state.isLoading) {
        return {
          ...state,
        };
      }

      return getLoadout(
        state.armorSetting,
        state.loadoutSetting,
        state.money,
        state.selectedArmors,
        state.selectedPrimaries,
        state.selectedSidearms,
      );
    }
    case "LOADED":
      return getLoadout(
        action.armor,
        action.loadout,
        action.money,
        state.selectedArmors,
        state.selectedPrimaries,
        state.selectedSidearms,
      );
    case "SELECT_ARMOR": {
      if (state.isLoading) {
        return {
          ...state,
        };
      }

      const selectedArmors = invertOne(action.armor, state.selectedArmors);

      return getLoadout(
        state.armorSetting,
        state.loadoutSetting,
        state.money,
        selectedArmors,
        state.selectedPrimaries,
        state.selectedSidearms,
      );
    }
    case "SELECT_PRIMARY": {
      if (state.isLoading) {
        return {
          ...state,
        };
      }

      const selectedPrimaries = invertOne(
        action.primary,
        state.selectedPrimaries,
      );

      return getLoadout(
        state.armorSetting,
        state.loadoutSetting,
        state.money,
        state.selectedArmors,
        selectedPrimaries,
        state.selectedSidearms,
      );
    }
    case "SELECT_SIDEARM": {
      if (state.isLoading) {
        return {
          ...state,
        };
      }

      const selectedSidearms = invertOne(
        action.sidearm,
        state.selectedSidearms,
      );

      return getLoadout(
        state.armorSetting,
        state.loadoutSetting,
        state.money,
        state.selectedArmors,
        state.selectedPrimaries,
        selectedSidearms,
      );
    }
    case "SET_ARMOR": {
      if (state.isLoading) {
        return {
          ...state,
        };
      }

      return getLoadout(
        action.armor,
        state.loadoutSetting,
        state.money,
        state.selectedArmors,
        state.selectedPrimaries,
        state.selectedSidearms,
      );
    }
    case "SET_LOADOUT": {
      if (state.isLoading) {
        return {
          ...state,
        };
      }

      return getLoadout(
        state.armorSetting,
        action.loadout,
        state.money,
        state.selectedArmors,
        state.selectedPrimaries,
        state.selectedSidearms,
      );
    }
    case "SET_MONEY": {
      if (state.isLoading) {
        return {
          ...state,
        };
      }

      return getLoadout(
        state.armorSetting,
        state.loadoutSetting,
        action.money,
        state.selectedArmors,
        state.selectedPrimaries,
        state.selectedSidearms,
      );
    }
  }
}

export default function WeaponPage(): ReactNode {
  const [weaponState, dispatch] = useReducer(weaponReducer, {
    isLoading: true,
    selectedArmors: armors,
    selectedPrimaries: primaries,
    selectedSidearms: sidearms,
  });

  useEffect(() => {
    const armor = (localStorage.getItem(armorKey) ?? "armor") as ArmorSetting;
    const loadout = (localStorage.getItem(loadoutKey) ??
      "both") as LoadoutSetting;
    const money = parseInt(localStorage.getItem(moneyKey) ?? "9000");

    dispatch({ type: "LOADED", armor, loadout, money });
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
          state={weaponState}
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
