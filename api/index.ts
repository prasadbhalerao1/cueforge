/**
 * @file Vercel serverless entry: hands every /api request to the Hono app.
 * Owns: the Node request listener export only.
 * Does not: define routes or middleware (server/app.ts does).
 * Why: vercel.json rewrites /api/* here, so the whole API is one function with one cold start.
 */
import { getRequestListener } from "@hono/node-server";
import { app } from "../server/app.js";

export default getRequestListener(app.fetch);
