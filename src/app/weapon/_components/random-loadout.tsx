import type { ReactNode } from "react";

import type { Loadout, LoadoutSetting } from "~/data";

import { LoadoutItem } from "./loadout-item";

export function RandomLoadout({
  getLoadout,
  loadout,
  loadoutSetting,
}: Readonly<{
  getLoadout: () => void;
  loadout: Loadout;
  loadoutSetting: LoadoutSetting;
}>): ReactNode {
  return (
    <div className="loadout">
      <h2>Random loadout</h2>

      <div className="loadout-items">
        {loadoutSetting !== "primary" && (
          <LoadoutItem
            name={loadout.sidearm.name}
            icon={loadout.sidearm.icon}
            size="small"
          />
        )}

        {loadout.primary && (
          <LoadoutItem
            name={loadout.primary.name}
            icon={loadout.primary.icon}
            size="large"
          />
        )}

        {loadout.armor && (
          <LoadoutItem
            name={loadout.armor.name}
            icon={loadout.armor.icon}
            size="small"
          />
        )}
      </div>

      <button onClick={getLoadout}>New loadout</button>
    </div>
  );
}
