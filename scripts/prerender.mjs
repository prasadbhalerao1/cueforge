/**
 * @file Render the public landing into production HTML.
 * Owns: first paint for the home route and the separate SPA fallback.
 * Does not: render personal planner state or contact the planning API.
 * Why: the hero and sample schedule should be readable before JavaScript loads.
 */
import { readFile, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
  const { Landing } = await server.ssrLoadModule("/src/Landing.tsx");
  const html = await readFile("dist/index.html", "utf8");
  await writeFile("dist/fallback.html", html);
  const { HowItWorks } = await server.ssrLoadModule("/src/features/planner/HowItWorks.tsx");
  const introduction = renderToStaticMarkup(createElement(HowItWorks));
  const workspace = html
    .replace(/<title>.*?<\/title>/, "<title>Plan your event · Cueforge</title>")
    .replace(
      '<div id="root"></div>',
      '<div id="root"><main class="mx-auto max-w-6xl px-4"><h1>Plan your event</h1>' +
        introduction +
        "<noscript>Enable JavaScript to enter your event and run the planner.</noscript></main></div>",
    );
  await writeFile("dist/workspace.html", workspace);
  const content = renderToStaticMarkup(createElement(Landing));
  await writeFile(
    "dist/index.html",
    html.replace(
      '<div id="root"></div>',
      '<div id="root"><header class="shell-placeholder">Cueforge</header><main class="mx-auto max-w-6xl px-4">' +
        content +
        "</main></div>",
    ),
  );
} finally {
  await server.close();
}
