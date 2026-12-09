// @vitest-environment jsdom
import { render, screen, waitFor, fireEvent, cleanup } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import App from "./App";

describe("App overview screen & creation form", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders application header and empty state when no tasks exist", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            tasks: [],
            total_count: 0,
            active_count: 0,
            completed_count: 0,
          }),
      }),
    );

    render(<App />);
    expect(screen.getByText("Simple To-do App")).toBeDefined();
    await waitFor(() => {
      expect(screen.getByTestId("empty-state-message").textContent).toBe(
        "No tasks yet",
      );
    });
  });

  it("opens creation form, validates whitespace title, and closes on cancel", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            tasks: [],
            total_count: 0,
            active_count: 0,
            completed_count: 0,
          }),
      }),
    );

    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId("add-task-btn")).toBeDefined();
    });

    fireEvent.click(screen.getByTestId("add-task-btn"));
    expect(screen.getByTestId("task-form-dialog")).toBeDefined();

    fireEvent.change(screen.getByTestId("task-form-title"), {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByTestId("task-form-save"));

    await waitFor(() => {
      expect(screen.getByTestId("title-error")).toBeDefined();
    });

    fireEvent.click(screen.getByTestId("task-form-cancel"));
    expect(screen.queryByTestId("task-form-dialog")).toBeNull();
  });
});
