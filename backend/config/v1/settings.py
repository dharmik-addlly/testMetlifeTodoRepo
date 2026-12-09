import os

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra="ignore")

    AIAE_DATA_DIR: str = "./data"

    @property
    def data_dir(self) -> str:
        d = os.path.abspath(self.AIAE_DATA_DIR)
        os.makedirs(d, exist_ok=True)
        return d

    @property
    def sqlite_db_path(self) -> str:
        return os.path.join(self.data_dir, "tasks.db")


def get_settings() -> Settings:
    return Settings()


def get_data_dir() -> str:
    return get_settings().data_dir


def get_sqlite_db_path() -> str:
    return get_settings().sqlite_db_path
