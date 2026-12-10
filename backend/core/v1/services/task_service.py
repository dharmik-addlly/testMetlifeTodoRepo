import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.model.database.v1.models import TaskModel
from backend.utils.v1.time_utils import current_utc_iso


class TaskService:
    @staticmethod
    def get_tasks(
        session: Session, status: str = "all"
    ) -> tuple[list[TaskModel], int, int, int]:
        total_count = session.scalar(select(func.count()).select_from(TaskModel)) or 0
        active_count = (
            session.scalar(
                select(func.count())
                .select_from(TaskModel)
                .where(TaskModel.is_completed.is_(False))
            )
            or 0
        )
        completed_count = (
            session.scalar(
                select(func.count())
                .select_from(TaskModel)
                .where(TaskModel.is_completed.is_(True))
            )
            or 0
        )

        stmt = select(TaskModel).order_by(
            TaskModel.created_at.desc(), TaskModel.id.desc()
        )

        if status == "active":
            stmt = stmt.where(TaskModel.is_completed.is_(False))
        elif status == "completed":
            stmt = stmt.where(TaskModel.is_completed.is_(True))

        tasks = list(session.scalars(stmt).all())
        return tasks, total_count, active_count, completed_count

    @staticmethod
    def create_task(session: Session, title: str, description: str = "") -> TaskModel:
        now_iso = current_utc_iso()
        task = TaskModel(
            id=str(uuid.uuid4()),
            title=title,
            description=description,
            is_completed=False,
            created_at=now_iso,
            updated_at=now_iso,
        )
        session.add(task)
        session.commit()
        session.refresh(task)
        return task

    @staticmethod
    def update_task(
        session: Session,
        task_id: str,
        title: str | None = None,
        description: str | None = None,
        is_completed: bool | None = None,
    ) -> TaskModel | None:
        stmt = select(TaskModel).where(TaskModel.id == task_id)
        task = session.scalar(stmt)
        if not task:
            return None

        if title is not None:
            task.title = title
        if description is not None:
            task.description = description
        if is_completed is not None:
            task.is_completed = is_completed

        task.updated_at = current_utc_iso()
        session.commit()
        session.refresh(task)
        return task

    @staticmethod
    def delete_task(session: Session, task_id: str) -> bool:
        stmt = select(TaskModel).where(TaskModel.id == task_id)
        task = session.scalar(stmt)
        if not task:
            return False
        session.delete(task)
        session.commit()
        return True
