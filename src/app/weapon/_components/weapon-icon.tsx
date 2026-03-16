import Image from "next/image";
import { type ReactNode } from "react";

import { type Weapon } from "~/data/weapons";
import { getImagePath } from "~/lib/functions";

export function WeaponIcon({
  isAffordable,
  isSelected,
  onClick,
  weapon,
}: Readonly<{
  isAffordable: boolean;
  isSelected: boolean;
  onClick: () => void;
  weapon: Weapon;
}>): ReactNode {
  const containerClassName = `clickable weapon ${isAffordable ? "affordable" : "unaffordable"} ${isSelected ? "selected" : "unselected"}`;

  return (
    <div className={containerClassName} onClick={onClick}>
      <div className="weapon-image-container">
        <Image
          src={getImagePath(weapon.image)}
          alt={weapon.name}
          style={{ objectFit: "contain" }}
          width={96}
          height={64}
        />
      </div>

      <div>
        <div className="weapon-price">&#x20B9;{weapon.price}</div>
        <div className="weapon-name">{weapon.name}</div>
      </div>
    </div>
  );
}
