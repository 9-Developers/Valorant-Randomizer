import type { ReactNode } from "react";

import { AgentIcon } from "~/app/agent/_components";
import { type Agent } from "~/data";

export function AgentCategory({
  agents,
  category,
  isSelected,
  onAgentClick,
  onCategoryClick,
}: Readonly<{
  agents: ReadonlyArray<Agent>;
  category: string;
  isSelected: (agent: Agent) => boolean;
  onAgentClick: (agent: Agent) => void;
  onCategoryClick: () => void;
}>): ReactNode {
  return (
    <>
      <h2 className="clickable" onClick={onCategoryClick}>
        {category}
      </h2>

      <div className="agent-category">
        {agents.map((agent) => (
          <AgentIcon
            agent={agent}
            key={agent.name}
            isSelected={isSelected(agent)}
            onClick={() => onAgentClick(agent)}
          />
        ))}
      </div>
    </>
  );
}
