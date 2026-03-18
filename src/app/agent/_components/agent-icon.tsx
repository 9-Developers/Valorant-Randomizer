import Image from "next/image";
import { type ReactNode } from "react";

import { type Agent } from "~/data";

export function AgentIcon({
  agent,
  isSelected,
  onClick,
}: Readonly<{
  agent: Agent;
  isSelected: boolean;
  onClick: () => void;
}>): ReactNode {
  const className =
    "clickable agent " + (isSelected ? "selected" : "unselected");

  return (
    <div className={className} aria-label={agent.name} onClick={onClick}>
      <Image
        src={agent.icon}
        alt={agent.name + " icon"}
        style={{ objectFit: "contain" }}
        width={80}
        height={80}
      />
      <div className="agent-name">{agent.name}</div>
    </div>
  );
}
