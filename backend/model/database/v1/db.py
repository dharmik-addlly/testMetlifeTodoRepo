from collections.abc import Generator

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from backend.config.v1.settings import get_sqlite_db_path


class Base(DeclarativeBase):
    pass


_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None


def get_engine() -> Engine:
    global _engine
    db_path = get_sqlite_db_path()
    if _engine is None or str(_engine.url) != f"sqlite:///{db_path}":
        if _engine is not None:
            _engine.dispose()
        _engine = create_engine(
            f"sqlite:///{db_path}",
            connect_args={"check_same_thread": False, "timeout": 1.0},
        )
    return _engine


def get_session_factory() -> sessionmaker[Session]:
    global _session_factory
    engine = get_engine()
    if _session_factory is None or _session_factory.kw.get("bind") != engine:
        _session_factory = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    return _session_factory


def init_db() -> None:
    engine = get_engine()
    Base.metadata.create_all(bind=engine)


def get_session() -> Generator[Session]:
    factory = get_session_factory()
    session = factory()
    try:
        yield session
    finally:
        session.close()
