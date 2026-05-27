import type { ReactNode } from "react";

import { LoadoutItem } from "./loadout-item";
import type { LoadoutState } from "../page";

export function RandomLoadout({
  getLoadout,
  state,
}: Readonly<{
  getLoadout: () => void;
  state: LoadoutState;
}>): ReactNode {
  if (state.isLoading) {
    return null;
  }

  const weapons: ReactNode =
    state.loadoutSetting === "both" ? (
      <>
        <LoadoutItem
          name={state.sidearm.name}
          icon={state.sidearm.icon}
          size="small"
        />

        {state.primary && (
          <LoadoutItem
            name={state.primary.name}
            icon={state.primary.portrait}
            size="large"
          />
        )}
      </>
    ) : state.loadoutSetting === "primary" ? (
      state.primary ? (
        <LoadoutItem
          name={state.primary.name}
          icon={state.primary.portrait}
          size="large"
        />
      ) : null
    ) : state.loadoutSetting === "sidearm" ? (
      <LoadoutItem
        name={state.sidearm.name}
        icon={state.sidearm.icon}
        size="small"
      />
    ) : (
      <LoadoutItem
        name={state.weapon.name}
        icon={state.weapon.portrait}
        size="large"
      />
    );
  const armor: ReactNode =
    state.armorSetting === "armor" && state.armor ? (
      <LoadoutItem
        name={state.armor.name}
        icon={state.armor.icon}
        size="small"
      />
    ) : null;

  return (
    <div className="loadout">
      <h2>Random loadout</h2>

      <div className="loadout-items">
        {weapons}
        {armor}
      </div>

      <button onClick={getLoadout}>New loadout</button>
    </div>
  );
}
