from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from backend.core.v1.services.task_service import TaskService
from backend.model.api.v1.dto import (
    TaskCreateRequest,
    TaskDTO,
    TaskListResponse,
    TaskUpdateRequest,
)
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


@router.patch("/tasks/{task_id}", response_model=TaskDTO)
def update_task(
    task_id: str,
    payload: TaskUpdateRequest,
    session: Annotated[Session, Depends(get_session)],
) -> TaskDTO:
    title_to_update = None
    if payload.title is not None:
        trimmed = payload.title.strip()
        if not trimmed or len(trimmed) > 120:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Title must be between 1 and 120 characters",
            )
        title_to_update = trimmed

    desc_to_update = None
    if payload.description is not None:
        raw_desc = payload.description
        if len(raw_desc) > 1000:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Description must not exceed 1000 characters",
            )
        desc_to_update = "" if not raw_desc.strip() else raw_desc

    task = TaskService.update_task(
        session,
        task_id=task_id,
        title=title_to_update,
        description=desc_to_update,
        is_completed=payload.is_completed,
    )

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found",
        )

    return TaskDTO.model_validate(task)


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: str,
    session: Annotated[Session, Depends(get_session)],
) -> Response:
    success = TaskService.delete_task(session, task_id=task_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
