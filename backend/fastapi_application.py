import os
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.core.v1.api.tasks import router as tasks_router
from backend.model.database.v1.db import init_db


def create_application() -> FastAPI:
    init_db()
    app = FastAPI(title="Simple To-do App")
    app.include_router(tasks_router, prefix="/api")

    dist_dir = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
    )
    if os.path.exists(dist_dir):
        assets_dir = os.path.join(dist_dir, "assets")
        if os.path.exists(assets_dir):
            app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

        @app.get("/{full_path:path}")
        async def serve_frontend(full_path: str) -> Any:
            if full_path.startswith("api"):
                raise HTTPException(status_code=404, detail="Not Found")
            file_path = os.path.join(dist_dir, full_path)
            if full_path and os.path.isfile(file_path):
                return FileResponse(file_path)
            index_path = os.path.join(dist_dir, "index.html")
            if os.path.exists(index_path):
                return FileResponse(index_path)
            raise HTTPException(status_code=404, detail="Not Found")

    return app
