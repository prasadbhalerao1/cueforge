/**
 * @file The Agent Trio as a LangGraph StateGraph: mastermind → workhorse → devilsAdvocate ⇄ revise → finalize.
 * Owns: node wiring, the conditional send-back edge and running one plan.
 * Does not: contain node logic (nodes.ts, devils-advocate.ts, finalize.ts) or HTTP (routes/plan.ts).
 * Why: an explicit graph makes the review loop and its stop rule (max revisions, call cap) visible in one place.
 */
import { END, START, StateGraph } from "@langchain/langgraph";
import type { Plan } from "../../src/schemas/plan.js";
import type { AgentDeps } from "./deps.js";
import { devilsAdvocateNode, routeAfterReview } from "./devils-advocate.js";
import { finalizeNode } from "./finalize.js";
import { mastermindNode, workhorseDraftNode } from "./nodes.js";
import { workhorseReviseNode } from "./revise.js";
import { PlanStateAnnotation, type PlanState } from "./state.js";

/**
 * Builds and compiles the graph for one request (nodes close over that request's deps).
 * @param deps - Agent dependencies.
 * @returns Compiled graph.
 */
function buildGraph(deps: AgentDeps) {
  return new StateGraph(PlanStateAnnotation)
    .addNode("mastermind", () => mastermindNode(deps))
    .addNode("workhorse", (state: PlanState) => workhorseDraftNode(state, deps))
    .addNode("devilsAdvocate", (state: PlanState) => devilsAdvocateNode(state, deps))
    .addNode("revise", (state: PlanState) => workhorseReviseNode(state, deps))
    .addNode("finalize", (state: PlanState) => finalizeNode(state, deps))
    .addEdge(START, "mastermind")
    .addEdge("mastermind", "workhorse")
    .addEdge("workhorse", "devilsAdvocate")
    .addConditionalEdges("devilsAdvocate", routeAfterReview, ["revise", "finalize"])
    .addEdge("revise", "devilsAdvocate")
    .addEdge("finalize", END)
    .compile();
}

/**
 * Runs the agents for one event.
 * @param deps - Agent dependencies.
 * @returns The final plan and how many times work was sent back.
 * @throws {Error} When the graph ends without a plan (a bug; the route maps it to a 500).
 */
export async function runAgents(deps: AgentDeps): Promise<{ plan: Plan; revisions: number }> {
  const final = await buildGraph(deps).invoke({
    focus: {},
    aiSections: 0,
    shopping: [],
    findings: [],
    issues: [],
    sendBack: false,
    revisions: 0,
    plan: undefined,
  });
  if (!final.plan) throw new Error("agent graph finished without a plan");
  return { plan: final.plan, revisions: final.revisions };
}
