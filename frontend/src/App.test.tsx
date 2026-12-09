// @vitest-environment jsdom
import { render, screen, waitFor, fireEvent, cleanup } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import App from "./App";

describe("App overview screen & creation / edit forms", () => {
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

  it("opens edit form pre-filled with task details and handles edit submission", async () => {
    const task = {
      id: "task-001",
      title: "Prepare report",
      description: "Initial notes",
      is_completed: false,
      created_at: "2026-03-30T09:00:00Z",
      updated_at: "2026-03-30T09:00:00Z",
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
        if (init?.method === "PATCH") {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                ...task,
                title: "Prepare weekly report",
                description: "Summarize completed work",
              }),
          });
        }
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              tasks: [task],
              total_count: 1,
              active_count: 1,
              completed_count: 0,
            }),
        });
      }),
    );

    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId("task-title").textContent).toBe("Prepare report");
    });

    fireEvent.click(screen.getByTestId("task-edit-btn"));
    expect(screen.getByTestId("task-form-dialog")).toBeDefined();

    const titleInput = screen.getByTestId<HTMLInputElement>("task-form-title");
    expect(titleInput.value).toBe("Prepare report");

    fireEvent.change(titleInput, { target: { value: "Prepare weekly report" } });
    fireEvent.click(screen.getByTestId("task-form-save"));

    await waitFor(() => {
      expect(screen.queryByTestId("task-form-dialog")).toBeNull();
    });
  });

  it("toggles completion status on checkbox click and handles failure", async () => {
    const task = {
      id: "task-001",
      title: "Prepare report",
      description: "Notes",
      is_completed: false,
      created_at: "2026-03-30T09:00:00Z",
      updated_at: "2026-03-30T09:00:00Z",
    };

    let patchSuccess = true;

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
        if (init?.method === "PATCH") {
          if (!patchSuccess) {
            return Promise.resolve({
              ok: false,
              status: 500,
              json: () => Promise.resolve({ detail: "Database write failure" }),
            });
          }
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                ...task,
                is_completed: true,
              }),
          });
        }
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              tasks: [task],
              total_count: 1,
              active_count: 1,
              completed_count: 0,
            }),
        });
      }),
    );

    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId("task-checkbox")).toBeDefined();
    });

    patchSuccess = false;
    fireEvent.click(screen.getByTestId("task-checkbox"));

    await waitFor(() => {
      expect(screen.getByTestId("error-banner")).toBeDefined();
    });

    patchSuccess = true;
    fireEvent.click(screen.getByTestId("task-checkbox"));
    await waitFor(() => {
      expect(screen.getByTestId("task-title").className).toContain("completed");
    });
  });
});
