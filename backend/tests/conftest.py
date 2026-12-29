import os

import dotenv

# Il .env punta al database reale: nei test non viene mai letto
dotenv.load_dotenv = lambda *args, **kwargs: False
os.environ.update(
    DATABASE_URL="postgresql://test:test@127.0.0.1:1/test",
    JWT_SECRET="test-secret-solo-per-i-test-0123456789",
    JWT_EXPIRE_MINUTES="60",
    AUTO_CREATE_TABLES="0",
    ENV="development",
    FRONTEND_URL="http://localhost:5500",
)

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import login_limit, main, models
from app.database import Base
from app.dependencies import get_db
from app.security import create_access_token, hash_password


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)

    with session() as db:
        for name, is_demo in (("anna", False), ("bruno", False), ("demo", True)):
            db.add(
                models.User(
                    email=f"{name}@example.com",
                    password_hash=hash_password("password"),
                    nickname=name,
                    is_demo=is_demo,
                )
            )
        db.commit()

    def override():
        with session() as db:
            yield db

    main.app.dependency_overrides[get_db] = override
    login_limit._attempts.clear()
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


@pytest.fixture
def auth():
    ids = {"anna": 1, "bruno": 2, "demo": 3}
    return lambda name: {"Authorization": f"Bearer {create_access_token(ids[name])}"}
