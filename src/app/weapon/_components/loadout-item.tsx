import Image from "next/image";
import type { ReactNode } from "react";

export function LoadoutItem({
  name,
  icon,
  size,
}: Readonly<{
  name: string;
  icon: string;
  size: "large" | "small";
}>): ReactNode {
  return (
    <div className="loadout-item">
      <h3 className="text-center">{name}</h3>

      <div className="loadout-item-image">
        <Image
          src={icon}
          alt={name + " icon"}
          style={{ objectFit: "contain" }}
          height={size === "large" ? 256 : 128}
          width={size === "large" ? 256 : 128}
        />
      </div>
    </div>
  );
}
