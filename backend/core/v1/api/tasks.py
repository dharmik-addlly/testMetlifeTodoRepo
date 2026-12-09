from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.core.v1.services.task_service import TaskService
from backend.model.api.v1.dto import TaskCreateRequest, TaskDTO, TaskListResponse
from backend.model.database.v1.db import get_session

router = APIRouter()


@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    session: Annotated[Session, Depends(get_session)],
    status: str = "all",
) -> TaskListResponse:
    tasks, total_count, active_count, completed_count = TaskService.get_tasks(
        session, status
    )
    task_dtos = [TaskDTO.model_validate(t) for t in tasks]
    return TaskListResponse(
        tasks=task_dtos,
        total_count=total_count,
        active_count=active_count,
        completed_count=completed_count,
    )


@router.post("/tasks", response_model=TaskDTO, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreateRequest,
    session: Annotated[Session, Depends(get_session)],
) -> TaskDTO:
    title = payload.title.strip()
    if not title or len(title) > 120:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Title must be between 1 and 120 characters",
        )

    raw_desc = payload.description or ""
    if len(raw_desc) > 1000:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Description must not exceed 1000 characters",
        )

    description = "" if not raw_desc.strip() else raw_desc

    task = TaskService.create_task(session, title=title, description=description)
    return TaskDTO.model_validate(task)
