import os
from functools import lru_cache

from sqlalchemy import ForeignKey, JSON, String, create_engine
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Account(Base):
    __tablename__ = "accounts"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(512))


class LoginSession(Base):
    __tablename__ = "login_sessions"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    account_id: Mapped[str] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"), index=True)
    expires: Mapped[int]


class WorkspaceRecord(Base):
    __tablename__ = "workspace_records"
    account_id: Mapped[str] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"), primary_key=True)
    revision: Mapped[int]
    last_mutation: Mapped[str] = mapped_column(String(36))
    data: Mapped[dict] = mapped_column(JSON().with_variant(JSONB(), "postgresql"))


def database_url() -> str:
    return os.environ.get("HORIZON_DATABASE_URL", "sqlite:///./.horizon-dev.db")


@lru_cache
def engine():
    address = database_url()
    if address.startswith("postgresql://"):
        address = address.replace("postgresql://", "postgresql+psycopg://", 1)
    return create_engine(address, pool_pre_ping=True)
