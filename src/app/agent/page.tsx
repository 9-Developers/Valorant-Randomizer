"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useReducer } from "react";

import { AgentCategory } from "~/app/agent/_components";
import { type Agent, agentCategories, agents, noAgentsSelected } from "~/data";
import { contains, invertMany, invertOne } from "~/lib";

/**
 * Random agent UI actions.
 */
type Action = Readonly<
  | { type: "GET_AGENT" }
  | { type: "SELECT_AGENT"; agent: Agent }
  | { type: "SELECT_CATEGORY"; agents: ReadonlyArray<Agent> }
>;

/**
 * Random agent UI state.
 */
type AgentState = Readonly<{
  /** Random agent. */
  agent: Agent;
  /** Selected agents. */
  selected: ReadonlyArray<Agent>;
}>;

/**
 * Get random agent from selected.
 *
 * @param {Agent[]} selected Selected agents.
 * @returns {Agent} Random agent.
 */
function getAgent(selected: ReadonlyArray<Agent>): Readonly<Agent> {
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
      <h1 className="mb-6 text-center">Valorant Agents</h1>

      <p className="info">
        Get a random agent from the list below.
        <br />
        All agents are selected by default. Click on a heading (Controllers,
        Duelists, Initiators, or Sentinels) to toggle all agents in that
        category. Click on an individual agent to toggle them.
      </p>

      <hr />

      <div className="agents">
        <div className="loadout">
          <h2 className="text-center">Random agent</h2>

          <h3 className="text-center">{agentState.agent.name}</h3>

          <Image
            src={agentState.agent.portrait}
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
              agents={category.items}
              category={category.category}
              isSelected={(agent) => contains(agent, agentState.selected)}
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
