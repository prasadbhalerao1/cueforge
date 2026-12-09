/**
 * @file Error boundary for lazily loaded views and render crashes.
 * Owns: replacing a crashed or stale (post-deploy) chunk with a designed message and a reload action.
 * Does not: log to the console or show technical details.
 * States: ok, failed. A11y: role="alert" with a real button.
 */
import { Component, type ReactNode } from "react";

/** Props for {@link ChunkErrorBoundary}. */
export interface ChunkErrorBoundaryProps {
  children: ReactNode;
}

/** Catches render errors below it. */
export class ChunkErrorBoundary extends Component<ChunkErrorBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  /**
   * Switches to the failure view.
   * @returns New state.
   */
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  /**
   * Renders children or the recovery message.
   * @returns Markup.
   */
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="rounded-lg border border-danger bg-surface p-4">
        <p className="font-semibold">This part of the page could not load.</p>
        <p className="text-sm text-ink-muted">
          A new version may have been released. Reloading fixes it; your plan is saved.
        </p>
        <button
          type="button"
          className="mt-3 min-h-11 rounded-lg bg-accent px-4 text-accent-ink"
          onClick={() => {
            window.location.reload();
          }}
        >
          Reload
        </button>
      </div>
    );
  }
}
