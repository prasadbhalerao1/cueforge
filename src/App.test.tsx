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
});
afterAll(() => {
  server.close();
});

describe("App shell", () => {
  it("shows the service as ready and passes axe", async () => {
    server.use(
      http.get("*/api/health", () =>
        HttpResponse.json({ status: "ok", version: "0.1.0", ai: true, tracing: true }),
      ),
    );
    const { container } = render(<App />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(await screen.findByText("Service ready")).toBeInTheDocument();
    await expectAccessible(container);
    fireEvent.click(screen.getByRole("button", { name: "Get started" }));
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("explains when the service cannot be reached", async () => {
    server.use(http.get("*/api/health", () => HttpResponse.error()));
    render(<App />);
    expect(await screen.findByText(/Service unreachable/)).toBeInTheDocument();
  });
});
