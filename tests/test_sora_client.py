"""
Unit tests for the Azure Sora client.
"""

import os
import pytest
from unittest.mock import Mock, patch, AsyncMock

# Add the backend directory to Python path for testing
import sys
from pathlib import Path
backend_dir = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_dir))

try:
    from core.sora_client import SoraClient
    from core.config import Settings
except ImportError:
    pytest.skip("Backend modules not available", allow_module_level=True)


class TestSoraClient:
    """Test cases for SoraClient."""
    
    @pytest.fixture
    def mock_settings(self):
        """Mock settings for testing."""
        return Settings(
            azure_sora_api_key="test-key",
            azure_sora_endpoint="https://test.azure.com",
            azure_sora_region="eastus"
        )
    
    @pytest.fixture
    def sora_client(self, mock_settings):
        """Create SoraClient instance for testing."""
        with patch('core.sora_client.settings', mock_settings):
            return SoraClient()
    
    @patch('httpx.AsyncClient.post')
    async def test_generate_video_success(self, mock_post, sora_client, mock_azure_response):
        """Test successful video generation."""
        # Mock the HTTP response
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.json.return_value = mock_azure_response
        mock_post.return_value = mock_response
        
        # Test video generation
        result = await sora_client.generate_video(
            prompt="Test video",
            preset="standard",
            settings={"width": 1920, "height": 1080, "duration": 5}
        )
        
        assert result["job_id"] == "test-job-123"
        assert result["status"] == "processing"
        mock_post.assert_called_once()
    
    @patch('httpx.AsyncClient.get')
    async def test_get_job_status(self, mock_get, sora_client, mock_completed_job):
        """Test getting job status."""
        # Mock the HTTP response
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.json.return_value = mock_completed_job
        mock_get.return_value = mock_response
        
        # Test status retrieval
        result = await sora_client.get_job_status("test-job-456")
        
        assert result["job_id"] == "test-job-456"
        assert result["status"] == "completed"
        assert result["result"]["videos"] == ["https://example.com/video1.mp4"]
        mock_get.assert_called_once()
    
    @patch('httpx.AsyncClient.post')
    async def test_generate_video_api_error(self, mock_post, sora_client):
        """Test API error handling."""
        # Mock error response
        mock_response = Mock()
        mock_response.status_code = 400
        mock_response.json.return_value = {"error": "Invalid parameters"}
        mock_post.return_value = mock_response
        
        # Test error handling
        with pytest.raises(Exception):
            await sora_client.generate_video(
                prompt="",  # Invalid empty prompt
                preset="invalid",
                settings={}
            )
    
    def test_validate_settings(self, sora_client):
        """Test settings validation."""
        # Valid settings
        valid_settings = {
            "width": 1920,
            "height": 1080,
            "duration": 5,
            "variants": 1
        }
        assert sora_client._validate_settings(valid_settings) is True
        
        # Invalid settings
        invalid_settings = {
            "width": -1,  # Invalid negative width
            "height": 1080,
            "duration": 5
        }
        assert sora_client._validate_settings(invalid_settings) is False
