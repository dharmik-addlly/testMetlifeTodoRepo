from pydantic import BaseModel, ConfigDict


class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    title: str
    description: str | None = ""


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    title: str | None = None
    description: str | None = None
    is_completed: bool | None = None


class TaskDTO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: str
    is_completed: bool
    created_at: str
    updated_at: str


class TaskListResponse(BaseModel):
    tasks: list[TaskDTO]
    total_count: int
    active_count: int
    completed_count: int
