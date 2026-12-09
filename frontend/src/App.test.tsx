// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import App from "./App";

describe("App overview screen", () => {
  beforeEach(() => {
    vi.resetAllMocks();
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
    expect(screen.getByTestId("total-count").textContent).toBe("0");
    expect(screen.getByTestId("active-count").textContent).toBe("0");
    expect(screen.getByTestId("completed-count").textContent).toBe("0");
  });

  it("renders markup characters as raw plain text", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            tasks: [
              {
                id: "task-001",
                title: "<b>Bold Title</b>",
                description: "<script>alert('xss')</script>",
                is_completed: false,
                created_at: "2026-03-30T09:00:00Z",
                updated_at: "2026-03-30T09:00:00Z",
              },
            ],
            total_count: 1,
            active_count: 1,
            completed_count: 0,
          }),
      }),
    );

    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId("task-title").textContent).toBe("<b>Bold Title</b>");
      expect(screen.getByTestId("task-description").textContent).toBe(
        "<script>alert('xss')</script>",
      );
    });
  });
});
