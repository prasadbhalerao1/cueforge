/**
 * @file App shell tests: landmarks, API status states and accessibility.
 * Owns: the shell's user-visible behaviour.
 * Does not: test the API itself (server tests do).
 * Why: every page must be keyboard-reachable, labelled and pass axe from the first commit.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { App } from "./App.tsx";
import { expectAccessible } from "./test/axe.ts";

const server = setupServer();
beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});
afterEach(() => {
  server.resetHandlers();
  window.history.replaceState({}, "", "/");
});
afterAll(() => {
  server.close();
});

describe("App shell", () => {
  it("exposes a planner link and passes axe in both themes", async () => {
    server.use(
      http.get("*/api/health", () =>
        HttpResponse.json({ status: "ok", version: "0.1.0", ai: true, tracing: true }),
      ),
    );
    const { container } = render(<App />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Plan an event" })).toHaveAttribute("href", "/plan");
    expect(screen.getByText("Intro to Git")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Example review round" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Tech fest/ })).toHaveAttribute(
      "href",
      "/plan?example=fest",
    );
    await expectAccessible(container);
    const toggle = screen.getByRole("button", { name: "Dark mode" });
    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe("dark");
    await expectAccessible(container);
    fireEvent.click(toggle);
  });

  it("opens the workspace and passes axe in both themes", async () => {
    server.use(
      http.get("*/api/health", () =>
        HttpResponse.json({ status: "ok", version: "0.1.0", ai: true, tracing: true }),
      ),
    );
    window.history.pushState({}, "", "/plan?example=workshop");
    try {
      const { container } = render(<App />);
      expect(await screen.findByText("Service ready")).toBeInTheDocument();
      expect(await screen.findByDisplayValue("15000")).toBeInTheDocument();
      await expectAccessible(container);
      const toggle = screen.getByRole("button", { name: "Dark mode" });
      fireEvent.click(toggle);
      expect(document.documentElement.dataset.theme).toBe("dark");
      await expectAccessible(container);
      fireEvent.click(toggle);
    } finally {
      window.history.replaceState({}, "", "/");
    }
  });
  it("shows a designed 404 for unknown paths", () => {
    server.use(http.get("*/api/health", () => HttpResponse.error()));
    window.history.pushState({}, "", "/nope");
    render(<App />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the planner" })).toHaveAttribute(
      "href",
      "/plan",
    );
    window.history.pushState({}, "", "/");
  });

  it("explains when the service cannot be reached", async () => {
    server.use(http.get("*/api/health", () => HttpResponse.error()));
    window.history.pushState({}, "", "/plan");
    render(<App />);
    expect(await screen.findByText(/Service unreachable/)).toBeInTheDocument();
  });
});
