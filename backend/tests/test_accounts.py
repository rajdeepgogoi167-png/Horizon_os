import os
import tempfile
from unittest import IsolatedAsyncioTestCase
from unittest.mock import patch
from uuid import uuid4

from httpx import ASGITransport, AsyncClient

from horizon_os.database import Base, engine
from horizon_os.main import app


class AccountTests(IsolatedAsyncioTestCase):
    async def test_isolation_csrf_replay_and_revocation(self):
        with tempfile.TemporaryDirectory() as directory:
            override = os.environ.get("HORIZON_TEST_DATABASE_URL") or f"sqlite:///{directory}/test.db"
            with patch.dict(os.environ, {
                "HORIZON_DATABASE_URL": override,
                "HORIZON_JWT_SECRET": "test-only-" * 5,
                "HORIZON_SECURE_COOKIE": "0",
            }):
                engine.cache_clear()
                try:
                    Base.metadata.create_all(engine())
                    await self.exercise()
                finally:
                    engine().dispose()
                    engine.cache_clear()

    async def exercise(self):
        prefix = "/api/v1"
        headers = {"origin": "http://test"}
        password = "sample-password-123"
        first_email = f"{uuid4()}@test.example"
        second_email = f"{uuid4()}@test.example"
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as first, AsyncClient(
            transport=transport, base_url="http://test"
        ) as second:
            self.assertEqual((await first.get(prefix + "/workspace")).status_code, 401)
            fail = await first.post(prefix + "/auth/register", json={"email": first_email, "password": password})
            self.assertEqual(fail.status_code, 403)
            first_account = await first.post(prefix + "/auth/register", json={"email": first_email, "password": password}, headers=headers)
            self.assertEqual(first_account.status_code, 201, first_account.text)
            first_headers = headers | {"x-horizon-account": first_account.json()["id"]}
            second_account = await second.post(prefix + "/auth/register", json={"email": second_email, "password": password}, headers=headers)
            self.assertEqual(second_account.status_code, 201, second_account.text)
            write = {"revision": 0, "mutation_id": str(uuid4()), "data": {"projects": [
                {"id": "first", "title": "Private project", "description": "", "color": "violet"}
            ], "items": []}}
            updated = await first.put(prefix + "/workspace", json=write, headers=first_headers)
            self.assertEqual(updated.status_code, 200, updated.text)
            self.assertEqual(updated.json()["revision"], 1)
            self.assertEqual((await first.put(prefix + "/workspace", json=write, headers=first_headers)).json(), updated.json())
            conflict = await first.put(prefix + "/workspace", json={**write, "mutation_id": str(uuid4())}, headers=first_headers)
            self.assertEqual(conflict.status_code, 409)
            self.assertEqual((await second.put(prefix + "/workspace", json=write, headers=first_headers)).status_code, 403)
            self.assertEqual((await second.get(prefix + "/workspace")).json()["data"]["projects"], [])
            token = first.cookies.get("horizon_session")
            self.assertEqual((await first.post(prefix + "/auth/logout", json={}, headers=first_headers)).status_code, 200)
            first.cookies.set("horizon_session", token)
            self.assertEqual((await first.get(prefix + "/auth/me")).status_code, 401)
            first.cookies.clear()
            login = await first.post(prefix + "/auth/login", json={"email": first_email.upper(), "password": password}, headers=headers)
            self.assertEqual(login.status_code, 200, login.text)
            self.assertEqual((await first.get(prefix + "/workspace")).json()["data"]["projects"][0]["title"], "Private project")
