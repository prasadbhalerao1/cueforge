/**
 * @file Render the public landing into production HTML.
 * Owns: first paint for the home route and the separate SPA fallback.
 * Does not: render personal planner state or contact the planning API.
 * Why: the hero and sample schedule should be readable before JavaScript loads.
 */
import { readFile, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToString, renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
  const { App } = await server.ssrLoadModule("/src/App.tsx");
  const html = await readFile("dist/index.html", "utf8");
  await writeFile("dist/fallback.html", html);
  const { HowItWorks } = await server.ssrLoadModule("/src/features/planner/HowItWorks.tsx");
  const { SiteHeader } = await server.ssrLoadModule("/src/SiteChrome.tsx");
  const stylesheet = html.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
  if (!stylesheet) throw new Error("Missing production stylesheet");
  const css = await readFile("dist" + stylesheet[1], "utf8");
  const inlineCss = (doc) => doc.replace(stylesheet[0], () => "<style>" + css + "</style>");
  const header = renderToStaticMarkup(createElement(SiteHeader));
  const introduction = renderToStaticMarkup(createElement(HowItWorks));
  const workspaceShell =
    header +
    '<main id="main" tabindex="-1" class="mx-auto max-w-6xl px-4 pb-16">' +
    '<h1 tabindex="-1" class="pt-8 pb-6 text-4xl font-semibold">Plan your event</h1>' +
    '<div class="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">' +
    '<div class="card min-h-[52rem] p-5 sm:p-6"><p role="status" class="text-sm text-ink-muted">Opening the planner…</p>' +
    "<noscript>Enable JavaScript to enter your event and run the planner.</noscript></div>" +
    '<div class="min-w-0 space-y-6">' +
    introduction +
    "</div></div></main>";
  const workspace = inlineCss(html)
    .replace(
      /<title>.*?<\/title>/,
      '<title>Plan your event · Cueforge</title>\n    <link rel="canonical" href="https://cueforge-app.vercel.app/plan" />',
    )
    .replace('<div id="root"></div>', () => '<div id="root">' + workspaceShell + "</div>");
  await writeFile("dist/workspace.html", workspace);
  const content = renderToString(createElement(App));
  const landing = inlineCss(html)
    .replace(
      /<title>.*?<\/title>/,
      "$&\n    " + '<link rel="canonical" href="https://cueforge-app.vercel.app/" />',
    )
    .replace(
      '<div id="root"></div>',
      () => '<div id="root" data-prerender="home">' + content + "</div>",
    );
  await writeFile("dist/index.html", landing);
} finally {
  await server.close();
}
