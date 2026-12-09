/**
 * @file How each agent is presented: icon, one-line role (the brief's own words) and accent colour.
 * Owns: agent presentation shared by the empty state and the live lanes.
 * Does not: describe behaviour (server/agents does).
 * Why: the trio should read as a team with distinct jobs, consistently everywhere.
 */
import { Hammer, ShieldAlert, Workflow, type LucideIcon } from "lucide-react";
import type { AgentId } from "../../schemas/stream.ts";

/** Presentation for one agent. */
export interface AgentMeta {
  Icon: LucideIcon;
  role: string;
  /** Tailwind classes for the lane's top border and icon colour. */
  tone: string;
}

/** Presentation per agent. */
export const AGENT_META: Record<AgentId, AgentMeta> = {
  mastermind: {
    Icon: Workflow,
    role: "Breaks the task into steps and assigns them",
    tone: "border-t-accent text-accent",
  },
  workhorse: {
    Icon: Hammer,
    role: "Completes each step: schedule, budget, checklist",
    tone: "border-t-ok text-ok",
  },
  "devils-advocate": {
    Icon: ShieldAlert,
    role: "Checks for mistakes and risks, sends work back",
    tone: "border-t-danger text-danger",
  },
};
