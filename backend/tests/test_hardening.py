import os
from unittest import IsolatedAsyncioTestCase, TestCase
from unittest.mock import patch

from fastapi import HTTPException
from starlette.requests import Request

from horizon_os import accounts
from horizon_os.main import app, lifespan


def request(host: str, path: str = "/api/v1/auth/login") -> Request:
    encoded_path = path.encode("ascii")
    return Request({
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "POST",
        "scheme": "http",
        "path": path,
        "raw_path": encoded_path,
        "query_string": b"",
        "root_path": "",
        "headers": [],
        "client": (host, 1),
        "server": ("test", 80),
    })


class RateLimitTests(TestCase):
    def setUp(self):
        accounts.ATTEMPTS.clear()

    def test_limits_per_client_and_endpoint(self):
        for _ in range(accounts.RATE_LIMIT):
            accounts.rate_limit(request("10.0.0.1"))
        with self.assertRaises(HTTPException) as caught:
            accounts.rate_limit(request("10.0.0.1"))
        self.assertEqual(caught.exception.status_code, 429)
        accounts.rate_limit(request("10.0.0.2"))
        accounts.rate_limit(request("10.0.0.1", "/api/v1/auth/register"))

    def test_expired_attempts_are_released(self):
        with patch("horizon_os.accounts.monotonic", return_value=1000.0):
            for _ in range(accounts.RATE_LIMIT):
                accounts.rate_limit(request("10.0.0.3"))
        with patch("horizon_os.accounts.monotonic", return_value=1000.0 + accounts.RATE_WINDOW + 1):
            accounts.rate_limit(request("10.0.0.3"))


class ProductionGuardTests(IsolatedAsyncioTestCase):
    async def start(self, **env):
        base = {
            "HORIZON_ENV": "production",
            "HORIZON_DATABASE_URL": "postgresql://u:p@db/x",
            "HORIZON_JWT_SECRET": "x" * 32,
            "HORIZON_SECURE_COOKIE": "1",
            "HORIZON_ALLOWED_ORIGINS": "https://a.example",
        }
        with patch.dict(os.environ, base | env):
            async with lifespan(app):
                pass

    async def test_valid_production_config_starts(self):
        await self.start()

    async def test_rejects_unsafe_configuration(self):
        for env in (
            {"HORIZON_DATABASE_URL": "sqlite:///x.db"},
            {"HORIZON_JWT_SECRET": "short"},
            {"HORIZON_SECURE_COOKIE": "0"},
            {"HORIZON_ALLOWED_ORIGINS": ""},
            {"HORIZON_ENV": "staging"},
        ):
            with self.subTest(env=env), self.assertRaises(RuntimeError):
                await self.start(**env)


class BodyLimitTests(IsolatedAsyncioTestCase):
    async def test_requires_length_and_enforces_cap(self):
        from httpx import ASGITransport, AsyncClient

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            big = await client.post(
                "/api/v1/auth/login",
                content=b"x" * 100_001,
                headers={"content-type": "application/json"},
            )
            self.assertEqual(big.status_code, 413)
