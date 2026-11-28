from unittest import IsolatedAsyncioTestCase

from httpx import ASGITransport, AsyncClient

from horizon_os.main import app


class HealthTests(IsolatedAsyncioTestCase):
    async def test_process_health(self) -> None:
        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"
        ) as client:
            response = await client.get("/api/v1/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})
        self.assertEqual(response.headers["Cache-Control"], "no-store")
