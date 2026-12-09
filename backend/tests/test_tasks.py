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


def test_create_task_endpoint_valid() -> None:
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


def test_create_task_boundary_lengths() -> None:
    app = create_application()
    client = TestClient(app)
    title_120 = "a" * 120
    desc_1000 = "b" * 1000
    response = client.post(
        "/api/tasks",
        json={"title": title_120, "description": desc_1000},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == title_120
    assert data["description"] == desc_1000


def test_create_task_reject_whitespace_or_overlong_title() -> None:
    app = create_application()
    client = TestClient(app)
    res_empty = client.post("/api/tasks", json={"title": "   ", "description": "x"})
    assert res_empty.status_code == 422

    res_long = client.post("/api/tasks", json={"title": "a" * 121})
    assert res_long.status_code == 422


def test_create_task_reject_overlong_description() -> None:
    app = create_application()
    client = TestClient(app)
    res = client.post(
        "/api/tasks",
        json={"title": "Valid Title", "description": "x" * 1001},
    )
    assert res.status_code == 422


def test_create_task_ignores_client_supplied_fields() -> None:
    app = create_application()
    client = TestClient(app)
    res = client.post(
        "/api/tasks",
        json={
            "id": "fake-id",
            "title": "Real Title",
            "is_completed": True,
            "created_at": "2000-01-01T00:00:00Z",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["id"] != "fake-id"
    assert data["is_completed"] is False
    assert data["created_at"] != "2000-01-01T00:00:00Z"
