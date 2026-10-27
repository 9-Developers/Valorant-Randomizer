import type { Agent, Category } from "~/data";
import { getAgent } from "~/lib";

export const noAgentsSelected: Readonly<Agent> = getAgent("No Agents Selected");

export const controllers: ReadonlyArray<Agent> = [
  getAgent("Astra"),
  getAgent("Brimstone"),
  getAgent("Clove"),
  getAgent("Harbor"),
  getAgent("Miks"),
  getAgent("Omen"),
  getAgent("Viper"),
];

export const duelists: ReadonlyArray<Agent> = [
  getAgent("Hush"),
  getAgent("Iso"),
  getAgent("Jett"),
  getAgent("Neon"),
  getAgent("Phoenix"),
  getAgent("Raze"),
  getAgent("Waylay"),
  getAgent("Yoru"),
];

export const initiators: ReadonlyArray<Agent> = [
  getAgent("Breach"),
  getAgent("Fade"),
  getAgent("Gekko"),
  getAgent("Kayo"),
  getAgent("Skye"),
  getAgent("Sova"),
  getAgent("Tejo"),
];

export const sentinels: ReadonlyArray<Agent> = [
  getAgent("Chamber"),
  getAgent("Cypher"),
  getAgent("Deadlock"),
  getAgent("Killjoy"),
  getAgent("Sage"),
  getAgent("Veto"),
  getAgent("Vyse"),
];

export const agents: ReadonlyArray<Agent> = [
  ...controllers,
  ...duelists,
  ...initiators,
  ...sentinels,
];

export const agentCategories: ReadonlyArray<Category<Agent>> = [
  { category: "Controllers", items: controllers },
  { category: "Duelists", items: duelists },
  { category: "Initiators", items: initiators },
  { category: "Sentinels", items: sentinels },
];
