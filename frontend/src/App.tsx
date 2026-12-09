import { useState, useEffect } from "react";
import type { FC } from "react";
import type { Task, TaskListResponse } from "./types";

export const App: FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [activeCount, setActiveCount] = useState<number>(0);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState<number>(0);

  useEffect(() => {
    let active = true;
    fetch(`/api/tasks?status=${filter}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load tasks");
        }
        return response.json() as Promise<TaskListResponse>;
      })
      .then((data) => {
        if (active) {
          setTasks(data.tasks);
          setTotalCount(data.total_count);
          setActiveCount(data.active_count);
          setCompletedCount(data.completed_count);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          const message = err instanceof Error ? err.message : "Error loading tasks";
          setError(message);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [filter, reloadToken]);

  return (
    <div className="app-container">
      <header className="header-card">
        <h1 className="app-title">Simple To-do App</h1>
        <p className="app-subtitle">Manage your tasks locally with disk persistence</p>
        <div className="summary-grid">
          <div className="summary-badge">
            <span data-testid="total-count" className="summary-value">
              {totalCount}
            </span>
            <span className="summary-label">Total</span>
          </div>
          <div className="summary-badge">
            <span data-testid="active-count" className="summary-value">
              {activeCount}
            </span>
            <span className="summary-label">Active</span>
          </div>
          <div className="summary-badge">
            <span data-testid="completed-count" className="summary-value">
              {completedCount}
            </span>
            <span className="summary-label">Completed</span>
          </div>
        </div>
      </header>

      {error && (
        <div data-testid="error-banner" className="banner banner-error">
          <span>{error}</span>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setLoading(true);
              setReloadToken((prev) => prev + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}

      <div className="action-bar">
        <div className="filter-tabs" role="tablist" aria-label="Task filters">
          <button
            data-testid="filter-all"
            role="tab"
            aria-selected={filter === "all"}
            className={filter === "all" ? "tab-btn active" : "tab-btn"}
            onClick={() => {
              setFilter("all");
            }}
          >
            All
          </button>
          <button
            data-testid="filter-active"
            role="tab"
            aria-selected={filter === "active"}
            className={filter === "active" ? "tab-btn active" : "tab-btn"}
            onClick={() => {
              setFilter("active");
            }}
          >
            Active
          </button>
          <button
            data-testid="filter-completed"
            role="tab"
            aria-selected={filter === "completed"}
            className={filter === "completed" ? "tab-btn active" : "tab-btn"}
            onClick={() => {
              setFilter("completed");
            }}
          >
            Completed
          </button>
        </div>
        <button data-testid="add-task-btn" className="btn btn-primary">
          Add task
        </button>
      </div>

      {loading ? (
        <div className="empty-state">
          <p>Loading tasks...</p>
        </div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <h2 data-testid="empty-state-message" className="empty-title">
            No tasks yet
          </h2>
          <p className="empty-desc">
            You have no tasks in this view. Create one to get started!
          </p>
          <button className="btn btn-primary">Add task</button>
        </div>
      ) : (
        <div className="task-list">
          {tasks.map((task) => (
            <div key={task.id} data-testid="task-card" className="task-card">
              <div className="checkbox-container">
                <input
                  type="checkbox"
                  data-testid="task-checkbox"
                  className="task-checkbox"
                  checked={task.is_completed}
                  readOnly
                  aria-label={`Mark ${task.title} as completed`}
                />
              </div>
              <div className="task-content">
                <h3
                  data-testid="task-title"
                  className={task.is_completed ? "task-title completed" : "task-title"}
                >
                  {task.title}
                </h3>
                {task.description && (
                  <p data-testid="task-description" className="task-description">
                    {task.description}
                  </p>
                )}
              </div>
              <div className="task-actions">
                <button
                  data-testid="task-edit-btn"
                  className="btn btn-secondary"
                  aria-label={`Edit ${task.title}`}
                >
                  Edit
                </button>
                <button
                  data-testid="task-delete-btn"
                  className="btn btn-danger"
                  aria-label={`Delete ${task.title}`}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default App;
