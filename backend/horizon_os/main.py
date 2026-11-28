from contextlib import asynccontextmanager
import os
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .assistant import router as assistant_router
from .accounts import router as account_router
from .database import Base, database_url, engine
from .metadata import router as metadata_router


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    environment = os.getenv("HORIZON_ENV", "development").strip().lower()
    if environment not in {"development", "test", "production"}:
        raise RuntimeError("HORIZON_ENV must be development, test, or production")
    if environment == "production":
        if database_url().startswith("sqlite"):
            raise RuntimeError("Production requires PostgreSQL; SQLite is for local development only")
        if len(os.getenv("HORIZON_JWT_SECRET", "")) < 32:
            raise RuntimeError("Production requires a HORIZON_JWT_SECRET of at least 32 characters")
        if os.getenv("HORIZON_SECURE_COOKIE", "1") != "1":
            raise RuntimeError("Production requires HORIZON_SECURE_COOKIE=1")
        if not {origin.strip() for origin in os.getenv("HORIZON_ALLOWED_ORIGINS", "").split(",") if origin.strip()}:
            raise RuntimeError("Production requires at least one HORIZON_ALLOWED_ORIGINS entry")
    if database_url().startswith("sqlite") and environment in {"development", "test"} and os.getenv("HORIZON_DEV_INIT", "1") == "1":
        Base.metadata.create_all(engine())
    yield


app = FastAPI(title="Horizon OS", version="0.4.0", lifespan=lifespan)
app.include_router(account_router)
app.include_router(assistant_router)
app.include_router(metadata_router)


@app.middleware("http")
async def restrict_api_body(request: Request, call_next):
    if request.method in {"POST", "PUT"} and request.url.path.startswith("/api/v1/"):
        limit = 5_000_000 if request.url.path == "/api/v1/workspace" else 100_000
        length = request.headers.get("content-length")
        if length is None:
            return JSONResponse({"detail": "Content length is required"}, status_code=411)
        if not length.isascii() or not length.isdecimal() or len(length) > 8 or int(length) > limit:
            return JSONResponse({"detail": "Request exceeds the sync limit"}, status_code=413)
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "same-origin")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    if request.url.scheme == "https":
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    return response


@app.get("/api/v1/health", operation_id="getHealth", tags=["system"])
def get_health(response: Response) -> HealthResponse:
    """Report API process availability."""
    response.headers["Cache-Control"] = "no-store"
    return HealthResponse()


@app.get("/api/v1/ready", operation_id="getReadiness", tags=["system"])
def get_readiness(response: Response) -> HealthResponse:
    """Report whether the API can reach its configured database."""
    response.headers["Cache-Control"] = "no-store"
    try:
        with engine().connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError as error:
        raise HTTPException(503, "Database unavailable") from error
    return HealthResponse()

web_build = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if (web_build / "index.html").is_file() and os.getenv("HORIZON_SERVE_FRONTEND", "1") == "1":
    app.mount("/", StaticFiles(directory=web_build, html=True), name="frontend")
