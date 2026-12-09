/**
 * @file Render the public landing into production HTML.
 * Owns: first paint for the home route, the two planner pages (/plan, /plan/run) and the separate SPA fallback.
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
  // Static shell for a planner page: header, the page heading, a body and the agent introduction.
  const plannerPage = ({ title, path, heading, body }) =>
    inlineCss(html)
      .replace(
        /<title>.*?<\/title>/,
        `<title>${title} · Cueforge</title>\n    <link rel="canonical" href="https://cueforge-app.vercel.app${path}" />`,
      )
      .replace(
        '<div id="root"></div>',
        () =>
          '<div id="root">' +
          header +
          '<main id="main" tabindex="-1" class="mx-auto max-w-6xl px-4 pb-16">' +
          `<h1 tabindex="-1" class="pt-8 pb-6 text-4xl font-semibold">${heading}</h1>` +
          '<div class="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">' +
          `<div class="card min-h-[52rem] p-5 sm:p-6">${body}</div>` +
          '<div class="min-w-0 space-y-6">' +
          introduction +
          "</div></div></main></div>",
      );
  await writeFile(
    "dist/workspace.html",
    plannerPage({
      title: "Plan your event",
      path: "/plan",
      heading: "Plan your event",
      body:
        '<p role="status" class="text-sm text-ink-muted">Opening the planner…</p>' +
        "<noscript>Enable JavaScript to enter your event and run the planner.</noscript>",
    }),
  );
  const runShell = inlineCss(html)
    .replace(
      /<title>.*?<\/title>/,
      `<title>Your event plan · Cueforge</title>\n    <link rel="canonical" href="https://cueforge-app.vercel.app/plan/run" />`,
    )
    .replace(
      '<div id="root"></div>',
      () =>
        '<div id="root">' +
        header +
        '<main id="main" tabindex="-1" class="mx-auto max-w-6xl px-4 pb-16">' +
        '<section class="min-h-[14rem] pt-8">' +
        '<h1 tabindex="-1" class="text-4xl font-semibold">Your event plan</h1>' +
        '<p role="status" class="mt-3 text-ink-muted">Opening your plan…</p>' +
        '<p class="mt-3 text-sm text-ink-muted">This page shows the three agents planning your event live, then ' +
        "the checked plan: a run-of-show schedule with a lead for every block, an exact budget split, a shopping " +
        "list priced from that budget, a dated checklist with owners, and every verified check.</p>" +
        "<noscript>Enable JavaScript to watch the agents and open your plan.</noscript>" +
        "</section></main></div>",
    );
  await writeFile("dist/run.html", runShell);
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
