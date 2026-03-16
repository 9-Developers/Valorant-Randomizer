"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useReducer } from "react";

import { AgentCategory } from "~/app/agent/_components";
import { agents, noAgentsSelected } from "~/data/agents";
import { agentCategories } from "~/data/category";
import { type Named } from "~/data/named";
import { contains, invertMany, invertOne } from "~/lib/functions";

/**
 * Random agent UI actions.
 */
type Action = Readonly<
  | { type: "GET_AGENT" }
  | { type: "SELECT_AGENT"; agent: Named }
  | { type: "SELECT_CATEGORY"; agents: ReadonlyArray<Named> }
>;

/**
 * Random agent UI state.
 */
type AgentState = Readonly<{
  /** Random agent. */
  agent: Named;
  /** Selected agents. */
  selected: ReadonlyArray<Named>;
}>;

/**
 * Get random agent from selected.
 *
 * @param {Named[]} selected Selected agents.
 * @returns {Named} Random agent.
 */
function getAgent(selected: ReadonlyArray<Named>): Readonly<Named> {
  return (
    selected[Math.floor(Math.random() * selected.length)] ?? noAgentsSelected
  );
}

/**
 * Random agent state reducer.
 *
 * @param {AgentState} state Previous state.
 * @param {Action} action UI action.
 * @returns {AgentState} New agent state.
 */
function agentReducer(
  state: Readonly<AgentState>,
  action: Readonly<Action>,
): Readonly<AgentState> {
  switch (action.type) {
    case "GET_AGENT":
      return { ...state, agent: getAgent(state.selected) };
    case "SELECT_AGENT": {
      const selected = invertOne(action.agent, state.selected);
      const agent = getAgent(selected);

      return {
        agent,
        selected,
      };
    }
    case "SELECT_CATEGORY": {
      const selected = invertMany(action.agents, state.selected);
      const agent = getAgent(selected);

      return {
        agent,
        selected,
      };
    }
  }
}

export default function AgentPage(): ReactNode {
  const [agentState, dispatch] = useReducer(agentReducer, {
    agent: noAgentsSelected,
    selected: agents,
  });

  useEffect(() => dispatch({ type: "GET_AGENT" }), []);

  return (
    <>
      <p className="info">
        Get a random agent from the list below.
        <br />
        All agents are selected by default. Click on a heading (Controllers,
        Duelists, Initiators, or Sentinels) to toggle all agents in that
        category. Click on an individual agent to toggle them.
      </p>

      <hr />

      <div className="agents">
        <div className="random">
          <h2 className="text-center">Random agent</h2>

          <h3 className="text-center">{agentState.agent.name}</h3>

          <Image
            src={"/images/agents/portraits/" + agentState.agent.name + ".webp"}
            alt={agentState.agent.name + " portrait"}
            style={{ objectFit: "contain" }}
            height={256}
            width={256}
          />

          <button onClick={() => dispatch({ type: "GET_AGENT" })}>
            New agent
          </button>
        </div>

        <div className="agents-select">
          {agentCategories.map((category) => (
            <AgentCategory
              key={category.category}
              category={category.category}
              isSelected={(agent) => contains(agent, agentState.selected)}
              items={category.items}
              onAgentClick={(agent) =>
                dispatch({ type: "SELECT_AGENT", agent })
              }
              onCategoryClick={() =>
                dispatch({ type: "SELECT_CATEGORY", agents: category.items })
              }
            />
          ))}
        </div>
      </div>
    </>
  );
}
