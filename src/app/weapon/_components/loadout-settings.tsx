import type { ChangeEvent, ReactNode } from "react";

import type { ArmorSetting, LoadoutSetting } from "~/data";

export function LoadoutSettings({
  armorSetting,
  loadoutSetting,
  money,
  setArmor,
  setLoadout,
  setMoney,
}: Readonly<{
  armorSetting: ArmorSetting;
  loadoutSetting: LoadoutSetting;
  money: number;
  setArmor: (event: ChangeEvent<HTMLInputElement>) => void;
  setLoadout: (event: ChangeEvent<HTMLInputElement>) => void;
  setMoney: (event: ChangeEvent<HTMLInputElement>) => void;
}>): ReactNode {
  return (
    <div className="weapon-settings">
      <div className="weapon-setting">
        <h2>Money</h2>

        <form className="money-setting">
          <label htmlFor="money">Money: &#x20B9;</label>
          <input
            autoComplete="off"
            defaultValue={money}
            id="money"
            inputMode="numeric"
            name="money"
            onBlur={setMoney}
            placeholder="9000"
            type="numeric"
          />
        </form>
      </div>

      <div className="weapon-setting">
        <h2>Loadout</h2>

        <form className="loadout-setting">
          <input
            checked={armorSetting === "armor"}
            id="loadout-armor"
            name="armor"
            onChange={setArmor}
            type="radio"
            value="armor"
          />
          <label htmlFor="loadout-armor">Buy armor</label>

          <input
            checked={armorSetting === "naked"}
            id="loadout-naked"
            name="naked"
            onChange={setArmor}
            type="radio"
            value="naked"
          />
          <label htmlFor="loadout-naked">Don&#39;t buy armor</label>
        </form>

        <form className="loadout-setting">
          <input
            checked={loadoutSetting === "weapon"}
            id="loadout-weapon"
            name="weapon"
            onChange={setLoadout}
            type="radio"
            value="weapon"
          />
          <label htmlFor="loadout-weapon">Any weapon</label>

          <input
            checked={loadoutSetting === "sidearm"}
            id="loadout-sidearm"
            name="sidearm"
            onChange={setLoadout}
            type="radio"
            value="sidearm"
          />
          <label htmlFor="loadout-sidearm">Sidearm only</label>

          <input
            checked={loadoutSetting === "primary"}
            id="loadout-primary"
            name="primary"
            onChange={setLoadout}
            type="radio"
            value="primary"
          />
          <label htmlFor="loadout-primary">Primary only</label>

          <input
            checked={loadoutSetting === "both"}
            id="loadout-both"
            name="both"
            onChange={setLoadout}
            type="radio"
            value="both"
          />
          <label htmlFor="loadout-both">Sidearm & Primary</label>
        </form>
      </div>
    </div>
  );
}
