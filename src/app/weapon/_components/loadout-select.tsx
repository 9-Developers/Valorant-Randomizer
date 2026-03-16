import type { ReactNode } from "react";

import { SelectIcon } from "~/app/weapon/_components";
import {
  type Armor,
  armors,
  type Buyable,
  lmgs,
  type Primary,
  rifles,
  shotguns,
  type Sidearm,
  sidearms,
  smgs,
  snipers,
} from "~/data";

export function LoadoutSelect({
  isAffordable,
  isArmorSelected,
  isPrimarySelected,
  isSidearmSelected,
  onArmorSelect,
  onSidearmSelect,
  onPrimarySelect,
}: Readonly<{
  isAffordable: (buyable: Readonly<Buyable>) => boolean;
  isArmorSelected: (buyable: Readonly<Armor>) => boolean;
  isPrimarySelected: (buyable: Readonly<Primary>) => boolean;
  isSidearmSelected: (buyable: Readonly<Sidearm>) => boolean;
  onArmorSelect: (armor: Readonly<Armor>) => void;
  onPrimarySelect: (primary: Readonly<Primary>) => void;
  onSidearmSelect: (sidearm: Readonly<Sidearm>) => void;
}>): ReactNode {
  return (
    <div className="loadout-select">
      <div className="loadout-column flex-1">
        <h5>Sidearms</h5>

        {sidearms.map((sidearm) => (
          <SelectIcon
            key={sidearm.name}
            isAffordable={isAffordable(sidearm)}
            isSelected={isSidearmSelected(sidearm)}
            onClick={() => onSidearmSelect(sidearm)}
            size="small"
            weapon={sidearm}
          />
        ))}
      </div>

      <div className="loadout-row flex-6">
        <div className="loadout-column">
          <div className="loadout-column flex-5">
            <h5>SMGs</h5>

            {smgs.map((smg) => (
              <SelectIcon
                key={smg.name}
                isAffordable={isAffordable(smg)}
                isSelected={isPrimarySelected(smg)}
                onClick={() => onPrimarySelect(smg)}
                size="large"
                weapon={smg}
              />
            ))}
          </div>

          <div className="loadout-column flex-4">
            <h5>Shotguns</h5>

            {shotguns.map((shotgun) => (
              <SelectIcon
                key={shotgun.name}
                isAffordable={isAffordable(shotgun)}
                isSelected={isPrimarySelected(shotgun)}
                onClick={() => onPrimarySelect(shotgun)}
                size="large"
                weapon={shotgun}
              />
            ))}
          </div>
        </div>

        <div className="loadout-column">
          <h5>Rifles</h5>

          {rifles.map((rifle) => (
            <SelectIcon
              key={rifle.name}
              isAffordable={isAffordable(rifle)}
              isSelected={isPrimarySelected(rifle)}
              onClick={() => onPrimarySelect(rifle)}
              size="large"
              weapon={rifle}
            />
          ))}
        </div>

        <div className="loadout-column">
          <div className="loadout-column flex-5">
            <h5>Sniper Rifles</h5>

            {snipers.map((sniper) => (
              <SelectIcon
                key={sniper.name}
                isAffordable={isAffordable(sniper)}
                isSelected={isPrimarySelected(sniper)}
                onClick={() => onPrimarySelect(sniper)}
                size="large"
                weapon={sniper}
              />
            ))}
          </div>

          <div className="loadout-column flex-4">
            <h5>Machine Guns</h5>

            {lmgs.map((lmg) => (
              <SelectIcon
                key={lmg.name}
                isAffordable={isAffordable(lmg)}
                isSelected={isPrimarySelected(lmg)}
                onClick={() => onPrimarySelect(lmg)}
                size="large"
                weapon={lmg}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="loadout-column flex-1">
        <h5>Defense</h5>

        {armors.map((armor) => (
          <SelectIcon
            key={armor.name}
            isAffordable={isAffordable(armor)}
            isSelected={isArmorSelected(armor)}
            onClick={() => onArmorSelect(armor)}
            size="small"
            weapon={armor}
          />
        ))}
      </div>
    </div>
  );
}
