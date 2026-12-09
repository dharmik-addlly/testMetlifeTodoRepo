# Simple To-do App

Simple To-do App is a personal task manager web application built with a React TypeScript frontend and a FastAPI Python backend with disk-based SQLite storage.

## Server Port and Configuration

- **Default Server Port**: 2080
- **Database Location**: Defined by the `AIAE_DATA_DIR` environment variable (defaults to `./data/tasks.db`).

## Running the Application

### Backend

```bash operations
uvicorn backend.fastapi_application:create_application --factory --host 127.0.0.1 --port 2080
```

### Frontend

Build the React single-page application:

```bash operations
cd frontend && npm run build
```

FastAPI automatically serves the built SPA from `frontend/dist` with a client-side route fallback.

## REST API

- `GET /api/tasks?status=all|active|completed` Returns stored tasks sorted newest-first by server `created_at` timestamp with unique `id` tie-breaker, alongside calculated `total_count`, `active_count`, and `completed_count`.

## Data Preservation

SQLite storage automatically initializes `tasks.db` inside `AIAE_DATA_DIR` without dropping existing data or re-inserting sample records on service restart.
