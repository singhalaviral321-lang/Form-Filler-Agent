import pytest
from httpx import AsyncClient
import os
import sys

# Add backend to path for imports
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

from main import app

@pytest.mark.asyncio
async def test_health():
    async with AsyncClient(app=app, base_url="http://test") as ac:
        response = await ac.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

@pytest.mark.asyncio
async def test_onboarding_required():
    async with AsyncClient(app=app, base_url="http://test") as ac:
        response = await ac.get("/profile")
    assert response.status_code == 200
    assert "onboarding_required" in response.json()
