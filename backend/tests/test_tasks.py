import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from backend.fastapi_application import create_application
from backend.model.database.v1.db import get_engine
from backend.model.database.v1.models import TaskModel


@pytest.fixture(autouse=True)
def setup_test_db(tmp_path: pytest.TempPathFactory) -> None:
    os.environ["AIAE_DATA_DIR"] = str(tmp_path)


def test_get_tasks_empty() -> None:
    app = create_application()
    client = TestClient(app)
    response = client.get("/api/tasks")
    assert response.status_code == 200
    data = response.json()
    assert data["tasks"] == []
    assert data["total_count"] == 0
    assert data["active_count"] == 0
    assert data["completed_count"] == 0


def test_get_tasks_newest_first_and_counts() -> None:
    app = create_application()
    engine = get_engine()
    Session = sessionmaker(bind=engine)
    session = Session()

    task_a = TaskModel(
        id="task-001",
        title="Task A",
        description="First created task",
        is_completed=False,
        created_at="2026-03-30T09:00:00Z",
        updated_at="2026-03-30T09:00:00Z",
    )
    task_b = TaskModel(
        id="task-002",
        title="Task B",
        description="Second created task",
        is_completed=False,
        created_at="2026-03-30T10:00:00Z",
        updated_at="2026-03-30T10:00:00Z",
    )
    session.add(task_a)
    session.add(task_b)
    session.commit()
    session.close()

    client = TestClient(app)
    response = client.get("/api/tasks")
    assert response.status_code == 200
    data = response.json()
    assert len(data["tasks"]) == 2
    assert data["tasks"][0]["id"] == "task-002"
    assert data["tasks"][1]["id"] == "task-001"
    assert data["total_count"] == 2
    assert data["active_count"] == 2
    assert data["completed_count"] == 0


def test_create_task_endpoint() -> None:
    app = create_application()
    client = TestClient(app)
    response = client.post(
        "/api/tasks",
        json={"title": "Prepare weekly report", "description": "Summarize work."},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Prepare weekly report"
    assert data["description"] == "Summarize work."
    assert data["is_completed"] is False
    assert "id" in data
