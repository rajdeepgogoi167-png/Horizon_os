import os
import secrets
from collections import defaultdict, deque
from threading import Lock
from time import monotonic, time
from typing import Annotated
from uuid import uuid4

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .contracts import Credentials, Identity, Workspace, WorkspaceRead, WorkspaceWrite
from .database import Account, LoginSession, WorkspaceRecord, engine

router = APIRouter(prefix="/api/v1")
PASSWORDS = PasswordHasher()
DUMMY_HASH = PASSWORDS.hash(secrets.token_hex(32))
COOKIE = "horizon_session"
SESSION_AGE = 7 * 24 * 60 * 60
ATTEMPTS: dict[str, deque[float]] = defaultdict(deque)
RATE_LOCK = Lock()


def db():
    with Session(engine()) as session:
        yield session


Database = Annotated[Session, Depends(db)]


def secret() -> str:
    value = os.environ.get("HORIZON_JWT_SECRET", "")
    if len(value) < 32:
        raise HTTPException(503, "Configure HORIZON_JWT_SECRET to enable accounts")
    return value


def same_origin(request: Request):
    configured = {entry.strip() for entry in os.getenv("HORIZON_ALLOWED_ORIGINS", "").split(",") if entry.strip()}
    origin = request.headers.get("origin")
    if origin not in configured | {str(request.base_url).rstrip("/")}:
        raise HTTPException(403, "Origin not allowed")
    if request.headers.get("content-type", "").split(";", 1)[0].strip() != "application/json":
        raise HTTPException(415, "Expected application/json")


def rate_limit(request: Request):
    now = monotonic()
    address = request.client.host if request.client else "unknown"
    with RATE_LOCK:
        for key in list(ATTEMPTS):
            bucket = ATTEMPTS[key]
            while bucket and bucket[0] < now - 60:
                bucket.popleft()
            if not bucket:
                del ATTEMPTS[key]
        bucket = ATTEMPTS[address]
        if len(bucket) >= 12:
            raise HTTPException(429, "Try again in a minute")
        bucket.append(now)


def issue_session(account: Account, session: Session, response: Response, key: str):
    session_id = str(uuid4())
    expires = int(time()) + SESSION_AGE
    session.execute(delete(LoginSession).where(LoginSession.account_id == account.id, LoginSession.expires <= int(time())))
    session.add(LoginSession(id=session_id, account_id=account.id, expires=expires))
    session.commit()
    token = jwt.encode({"sub": account.id, "jti": session_id, "exp": expires, "iss": "horizon-os"}, key, algorithm="HS256")
    response.set_cookie(COOKIE, token, max_age=SESSION_AGE, httponly=True,
                        secure=os.getenv("HORIZON_SECURE_COOKIE", "1") != "0", samesite="strict", path="/api/v1")


def current_session(request: Request, response: Response, session: Database) -> LoginSession:
    response.headers["Cache-Control"] = "no-store"
    token = request.cookies.get(COOKIE)
    if not token:
        raise HTTPException(401, "Sign in to continue")
    try:
        claims = jwt.decode(token, secret(), algorithms=["HS256"], issuer="horizon-os",
                            options={"require": ["sub", "jti", "exp", "iss"]})
    except jwt.InvalidTokenError as error:
        raise HTTPException(401, "Invalid session") from error
    record = session.get(LoginSession, claims["jti"])
    if not record or record.account_id != claims["sub"] or record.expires <= int(time()):
        raise HTTPException(401, "Session expired")
    expected = request.headers.get("x-horizon-account")
    if (expected is not None or request.method in {"PUT", "POST"}) and expected != record.account_id:
        raise HTTPException(403, "Account changed in another tab")
    return record


SessionIdentity = Annotated[LoginSession, Depends(current_session)]


@router.post("/auth/register", status_code=201, dependencies=[Depends(same_origin), Depends(rate_limit)])
def register(body: Credentials, session: Database, response: Response) -> Identity:
    key = secret()
    account = Account(id=str(uuid4()), email=body.email.lower(), password_hash=PASSWORDS.hash(body.password))
    session.add(account)
    try:
        session.flush()
        session.add(WorkspaceRecord(account_id=account.id, revision=0, last_mutation="", data={"items": [], "projects": []}))
        issue_session(account, session, response, key)
    except IntegrityError as error:
        session.rollback()
        raise HTTPException(409, "Unable to register this email") from error
    response.headers["Cache-Control"] = "no-store"
    return Identity(id=account.id, email=account.email)


@router.post("/auth/login", dependencies=[Depends(same_origin), Depends(rate_limit)])
def login(body: Credentials, session: Database, response: Response) -> Identity:
    key = secret()
    account = session.scalar(select(Account).where(Account.email == body.email.lower()))
    try:
        PASSWORDS.verify(account.password_hash if account else DUMMY_HASH, body.password)
    except VerificationError as error:
        raise HTTPException(401, "Invalid email or password") from error
    if not account:
        raise HTTPException(401, "Invalid email or password")
    issue_session(account, session, response, key)
    response.headers["Cache-Control"] = "no-store"
    return Identity(id=account.id, email=account.email)


@router.get("/auth/me")
def me(identity: SessionIdentity, session: Database) -> Identity:
    account = session.get(Account, identity.account_id)
    if not account:
        raise HTTPException(401, "Sign in to continue")
    return Identity(id=account.id, email=account.email)


@router.post("/auth/logout", dependencies=[Depends(same_origin)])
def logout(identity: SessionIdentity, session: Database, response: Response) -> dict[str, bool]:
    session.delete(identity)
    session.commit()
    response.delete_cookie(COOKIE, path="/api/v1")
    return {"ok": True}


@router.get("/workspace", response_model_exclude_none=True)
def read_workspace(identity: SessionIdentity, session: Database) -> WorkspaceRead:
    workspace = session.get(WorkspaceRecord, identity.account_id)
    return WorkspaceRead(revision=workspace.revision, data=Workspace.model_validate(workspace.data))


@router.put("/workspace", dependencies=[Depends(same_origin)], response_model_exclude_none=True)
def write_workspace(body: WorkspaceWrite, identity: SessionIdentity, session: Database) -> WorkspaceRead:
    payload = body.data.model_dump(mode="json", by_alias=True, exclude_none=True)
    revision = session.scalar(update(WorkspaceRecord).where(
        WorkspaceRecord.account_id == identity.account_id, WorkspaceRecord.revision == body.revision
    ).values(revision=body.revision + 1, data=payload, last_mutation=str(body.mutation_id)).returning(WorkspaceRecord.revision))
    if revision is None:
        current = session.get(WorkspaceRecord, identity.account_id)
        if current.last_mutation == str(body.mutation_id):
            return WorkspaceRead(revision=current.revision, data=Workspace.model_validate(current.data))
        raise HTTPException(409, "This workspace changed on another device")
    session.commit()
    return WorkspaceRead(revision=revision, data=body.data)
