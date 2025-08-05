"""
Test configuration and shared fixtures for Azure Sora Studio tests.
"""

import pytest
import asyncio
from pathlib import Path


@pytest.fixture(scope="session")
def event_loop():
    """Create an instance of the default event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture
def test_data_dir():
    """Return path to test data directory."""
    return Path(__file__).parent / "data"


@pytest.fixture
def mock_azure_response():
    """Mock Azure API response for testing."""
    return {
        "job_id": "test-job-123",
        "status": "processing",
        "progress": 0.0,
        "result": None,
        "error": None,
        "created_at": "2024-01-01T00:00:00Z",
        "updated_at": "2024-01-01T00:00:00Z"
    }


@pytest.fixture
def mock_completed_job():
    """Mock completed job response."""
    return {
        "job_id": "test-job-456",
        "status": "completed",
        "progress": 1.0,
        "result": {
            "videos": ["https://example.com/video1.mp4"],
            "preview_url": "https://example.com/preview.mp4"
        },
        "error": None,
        "created_at": "2024-01-01T00:00:00Z",
        "updated_at": "2024-01-01T00:05:00Z"
    }
