import Image from "next/image";
import { type ChangeEvent, type ReactNode } from "react";

import { Loadout, Shields } from "~/data/loadout";
import { type Weapon } from "~/data/weapons";
import { getImagePath } from "~/lib/functions";

export function WeaponSettings({
  getWeapon,
  loadout,
  money,
  setLoadout,
  setMoney,
  setShields,
  shields,
  weapon,
}: Readonly<{
  getWeapon: () => void;
  loadout: Loadout;
  money: number;
  setLoadout: (event: ChangeEvent<HTMLInputElement>) => void;
  setMoney: (money: number) => void;
  setShields: (event: ChangeEvent<HTMLInputElement>) => void;
  shields: Shields;
  weapon: Weapon;
}>): ReactNode {
  return (
    <div className="weapons">
      <div className="random">
        <h2>Random weapon</h2>

        <h3 className="text-center">{weapon.name}</h3>

        <div className="random-weapon-container">
          <Image
            src={getImagePath(weapon.image)}
            alt={weapon.name}
            key={weapon.name}
            style={{ objectFit: "contain" }}
            height={256}
            width={256}
          />
        </div>

        <button onClick={getWeapon}>New weapon</button>
      </div>

      <div className="weapon-settings">
        <div className="weapon-setting">
          <h2>Money</h2>

          <form
            className="money"
            action={(formData) =>
              setMoney(parseInt((formData.get("money") as string) ?? "9000"))
            }
          >
            <label htmlFor="money">Money: &#x20B9;</label>
            <input
              autoComplete="off"
              defaultValue={money}
              id="money"
              inputMode="numeric"
              name="money"
              type="numeric"
            />

            <button type="submit">Update</button>
          </form>
        </div>

        <div className="weapon-setting">
          <h2>Loadout</h2>

          <form className="loadout">
            <input
              checked={shields === Shields.SHIELDS}
              id="loadout-shields"
              name="shields"
              onChange={setShields}
              type="radio"
              value={Shields.SHIELDS}
            />
            <label htmlFor="loadout-shields">Buy shields</label>

            <input
              checked={shields === Shields.NAKED}
              id="loadout-naked"
              name="naked"
              onChange={setShields}
              type="radio"
              value={Shields.NAKED}
            />
            <label htmlFor="loadout-naked">Don&#39;t buy shields</label>
          </form>

          <form className="loadout">
            <input
              checked={loadout === Loadout.SIDEARM}
              id="loadout-sidearm"
              name="sidearm"
              onChange={setLoadout}
              type="radio"
              value="sidearm"
            />
            <label htmlFor="loadout-sidearm">Sidearm only</label>

            <input
              checked={loadout === Loadout.RIFLE}
              id="loadout-rifle"
              name="rifle"
              onChange={setLoadout}
              type="radio"
              value="rifle"
            />
            <label htmlFor="loadout-rifle">Rifle only</label>

            <input
              checked={loadout === Loadout.BOTH}
              id="loadout-both"
              name="both"
              onChange={setLoadout}
              type="radio"
              value="both"
            />
            <label htmlFor="loadout-both">Both</label>
          </form>
        </div>
      </div>
    </div>
  );
}
