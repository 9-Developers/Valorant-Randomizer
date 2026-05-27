import Image from "next/image";
import { type ReactNode } from "react";

import { type Buyable } from "~/data";

export function SelectIcon({
  isAffordable,
  isSelected,
  onClick,
  size,
  weapon,
}: Readonly<{
  isAffordable: boolean;
  isSelected: boolean;
  onClick: () => void;
  size: "large" | "small";
  weapon: Buyable;
}>): ReactNode {
  const containerClassName = `clickable item ${isAffordable ? "affordable" : "unaffordable"} ${isSelected ? "selected" : "unselected"}`;

  return (
    <div className={containerClassName} onClick={onClick}>
      <div className="item-image">
        <Image
          src={size === "large" ? weapon.portrait : weapon.icon}
          alt={weapon.name}
          style={{ objectFit: "contain" }}
          width={size === "large" ? 256 : 128}
          height={size === "large" ? 256 : 128}
        />
      </div>

      <div className="item-text">
        <div className="item-price">&#x20B9;{weapon.price}</div>
        <div>{weapon.name}</div>
      </div>
    </div>
  );
}
