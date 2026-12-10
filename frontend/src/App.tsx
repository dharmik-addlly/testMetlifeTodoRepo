import { useState, useEffect } from "react";
import type { FC, SyntheticEvent } from "react";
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

  // Task Form State (Create or Edit)
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [descriptionError, setDescriptionError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [pendingTaskId, setPendingTaskId] = useState<string | null>(null);

  // Task Delete Modal State
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const handleOpenCreateForm = () => {
    setEditingTask(null);
    setTitle("");
    setDescription("");
    setTitleError(null);
    setDescriptionError(null);
    setFormError(null);
    setIsCreateOpen(true);
  };

  const handleOpenEditForm = (task: Task) => {
    setIsCreateOpen(false);
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || "");
    setTitleError(null);
    setDescriptionError(null);
    setFormError(null);
  };

  const handleOpenDeleteModal = (task: Task) => {
    setDeletingTask(task);
    setDeleteError(null);
  };

  const handleCancelDelete = () => {
    setDeletingTask(null);
    setDeleteError(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingTask || isDeleting) {
      return;
    }
    setIsDeleting(true);
    setDeleteError(null);

    void (async () => {
      try {
        const response = await fetch(`/api/tasks/${deletingTask.id}`, {
          method: "DELETE",
        });

        if (!response.ok && response.status !== 204) {
          const errData = (await response.json().catch(() => null)) as {
            detail?: string;
          } | null;
          const detail = errData?.detail || "Failed to delete task";
          setDeleteError(detail);
          setIsDeleting(false);
          return;
        }

        setDeletingTask(null);
        setIsDeleting(false);
        setReloadToken((prev) => prev + 1);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Error deleting task";
        setDeleteError(message);
        setIsDeleting(false);
      }
    })();
  };

  const handleToggleTaskCompletion = (task: Task) => {
    if (pendingTaskId !== null || isSaving || isDeleting) {
      return;
    }
    setPendingTaskId(task.id);
    setError(null);

    void (async () => {
      try {
        const response = await fetch(`/api/tasks/${task.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            is_completed: !task.is_completed,
          }),
        });

        if (!response.ok) {
          const errData = (await response.json().catch(() => null)) as {
            detail?: string;
          } | null;
          const detail = errData?.detail || "Failed to update task completion status";
          setError(detail);
          setPendingTaskId(null);
          return;
        }

        const updatedTask = (await response.json()) as Task;
        setTasks((prevTasks) =>
          prevTasks.map((t) => (t.id === updatedTask.id ? updatedTask : t)),
        );
        setPendingTaskId(null);
        setReloadToken((prev) => prev + 1);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Error updating task status";
        setError(message);
        setPendingTaskId(null);
      }
    })();
  };

  const handleCancelTask = () => {
    setTitle("");
    setDescription("");
    setTitleError(null);
    setDescriptionError(null);
    setFormError(null);
    setIsCreateOpen(false);
    setEditingTask(null);
  };

  const handleSaveTask = (e: SyntheticEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    let hasError = false;

    if (!trimmedTitle) {
      setTitleError("Title is required and cannot be empty or whitespace only.");
      hasError = true;
    } else if (trimmedTitle.length > 120) {
      setTitleError("Title must be 120 characters or less.");
      hasError = true;
    } else {
      setTitleError(null);
    }

    if (description.length > 1000) {
      setDescriptionError("Description must be 1000 characters or less.");
      hasError = true;
    } else {
      setDescriptionError(null);
    }

    if (hasError) {
      return;
    }

    setIsSaving(true);
    setFormError(null);

    void (async () => {
      try {
        const isEditing = editingTask !== null;
        const url = isEditing ? `/api/tasks/${editingTask.id}` : "/api/tasks";
        const method = isEditing ? "PATCH" : "POST";

        const response = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: trimmedTitle,
            description: description,
          }),
        });

        if (!response.ok) {
          const errData = (await response.json().catch(() => null)) as {
            detail?: string;
          } | null;
          const detail = errData?.detail || "Failed to save task";
          setFormError(detail);
          setIsSaving(false);
          return;
        }

        setTitle("");
        setDescription("");
        setTitleError(null);
        setDescriptionError(null);
        setFormError(null);
        setIsCreateOpen(false);
        setEditingTask(null);
        setIsSaving(false);
        setReloadToken((prev) => prev + 1);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Error saving task";
        setFormError(message);
        setIsSaving(false);
      }
    })();
  };

  const isFormOpen = isCreateOpen || editingTask !== null;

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
        <button
          data-testid="add-task-btn"
          className="btn btn-primary"
          onClick={handleOpenCreateForm}
        >
          Add task
        </button>
      </div>

      {isFormOpen && (
        <div className="screen-overlay" data-testid="task-form-dialog">
          <div className="dialog-box" role="dialog" aria-labelledby="form-dialog-title">
            <h2 id="form-dialog-title" className="dialog-header">
              {editingTask ? "Edit Task" : "Add Task"}
            </h2>

            {formError && (
              <div data-testid="error-banner" className="banner banner-error">
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveTask}>
              <div className="form-group">
                <label htmlFor="task-title-input" className="form-label">
                  Title *
                </label>
                <input
                  id="task-title-input"
                  name="title"
                  type="text"
                  data-testid="task-form-title"
                  className={titleError ? "form-control invalid" : "form-control"}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setTitleError(null);
                  }}
                  aria-describedby={titleError ? "title-error" : undefined}
                />
                {titleError && (
                  <div
                    id="title-error"
                    data-testid="title-error"
                    className="field-error"
                  >
                    {titleError}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="task-desc-input" className="form-label">
                  Description
                </label>
                <textarea
                  id="task-desc-input"
                  name="description"
                  rows={4}
                  data-testid="task-form-description"
                  className={descriptionError ? "form-control invalid" : "form-control"}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setDescriptionError(null);
                  }}
                  aria-describedby={descriptionError ? "description-error" : undefined}
                />
                {descriptionError && (
                  <div
                    id="description-error"
                    data-testid="description-error"
                    className="field-error"
                  >
                    {descriptionError}
                  </div>
                )}
              </div>

              <div className="dialog-actions">
                <button
                  type="button"
                  data-testid="task-form-cancel"
                  className="btn btn-secondary"
                  disabled={isSaving}
                  onClick={handleCancelTask}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="task-form-save"
                  className="btn btn-primary"
                  disabled={isSaving}
                >
                  {isSaving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingTask !== null && (
        <div className="screen-overlay" data-testid="delete-modal">
          <div
            className="dialog-box"
            role="dialog"
            aria-labelledby="delete-dialog-title"
          >
            <h2 id="delete-dialog-title" className="dialog-header">
              Delete Task
            </h2>
            <p style={{ marginBottom: "16px" }}>
              Are you sure you want to delete task{" "}
              <strong data-testid="delete-modal-task-title">
                {deletingTask.title}
              </strong>
              ? This action cannot be undone.
            </p>

            {deleteError && (
              <div data-testid="error-banner" className="banner banner-error">
                <span>{deleteError}</span>
              </div>
            )}

            <div className="dialog-actions">
              <button
                type="button"
                data-testid="cancel-delete-btn"
                className="btn btn-secondary"
                disabled={isDeleting}
                onClick={handleCancelDelete}
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-delete-btn"
                className="btn btn-danger"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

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
          <button className="btn btn-primary" onClick={handleOpenCreateForm}>
            Add task
          </button>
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
                  disabled={pendingTaskId === task.id || isSaving || isDeleting}
                  onChange={() => {
                    handleToggleTaskCompletion(task);
                  }}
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
                  disabled={pendingTaskId === task.id || isSaving || isDeleting}
                  onClick={() => {
                    handleOpenEditForm(task);
                  }}
                >
                  Edit
                </button>
                <button
                  data-testid="task-delete-btn"
                  className="btn btn-danger"
                  aria-label={`Delete ${task.title}`}
                  disabled={pendingTaskId === task.id || isSaving || isDeleting}
                  onClick={() => {
                    handleOpenDeleteModal(task);
                  }}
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
