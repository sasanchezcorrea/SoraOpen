"""
Azure Sora Video Generation Client
A secure Python client for generating videos using Azure's Sora AI model.
Implements Azure best practices for authentication, error handling, and security.
"""

import asyncio
import logging
from typing import Optional, Dict, Any
from dataclasses import dataclass

import httpx
from pydantic import BaseModel, Field
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

from .config import config

# Configure logging
logging.basicConfig(
    level=getattr(logging, config.app.log_level),
    format=config.app.log_format
)
logger = logging.getLogger(__name__)


class VideoGenerationRequest(BaseModel):
    """Pydantic model for video generation request validation."""
    model: str = "sora"
    prompt: str = Field(..., min_length=1, max_length=1000)
    height: str = Field(default="1080", pattern=r"^\d+$")
    width: str = Field(default="1080", pattern=r"^\d+$")
    n_seconds: str = Field(default="5", pattern=r"^\d+$")
    n_variants: str = Field(default="1", pattern=r"^\d+$")


class VideoGenerationResponse(BaseModel):
    """Pydantic model for video generation response."""
    id: Optional[str] = None
    status: Optional[str] = None
    created_at: Optional[Any] = None  # Can be int (timestamp) or string
    result: Optional[Dict[str, Any]] = None
    error: Optional[Dict[str, Any]] = None


@dataclass
class SoraConfig:
    """Configuration class for Sora client."""
    endpoint_url: str
    api_key: str
    timeout: int = 30
    max_retries: int = 3
    retry_delay: int = 1


class SoraVideoGenerationError(Exception):
    """Custom exception for Sora video generation errors."""
    pass


class SoraClient:
    """
    Azure Sora Video Generation Client
    
    Provides secure, reliable access to Azure's Sora AI model for video generation.
    Implements best practices for error handling, retries, and security.
    """
    
    def __init__(self, sora_config: SoraConfig):
        """
        Initialize the Sora client.
        
        Args:
            sora_config: SoraConfig object containing endpoint and authentication details
        """
        self.config = sora_config
        self._validate_config()
        
        # Configure HTTP client with timeout and connection pooling using global config
        self.client = httpx.AsyncClient(
            timeout=httpx.Timeout(self.config.timeout),
            limits=httpx.Limits(
                max_connections=config.performance.connection_pool_size,
                max_keepalive_connections=config.performance.keepalive_connections
            )
        )
        
        logger.info("SoraClient initialized successfully")
    
    def _validate_config(self) -> None:
        """Validate the configuration parameters."""
        if not self.config.endpoint_url:
            raise ValueError("Endpoint URL is required")
        if not self.config.api_key:
            raise ValueError("API key is required")
        if not self.config.endpoint_url.startswith('https://'):
            raise ValueError("Endpoint URL must use HTTPS")
    
    @retry(
        stop=stop_after_attempt(3),  # Will be made configurable in the future
        wait=wait_exponential(multiplier=1, min=1, max=10),
        retry=retry_if_exception_type((httpx.RequestError, httpx.HTTPStatusError))
    )
    async def generate_video(self, request: VideoGenerationRequest) -> VideoGenerationResponse:
        """
        Generate a video using Azure Sora AI model.
        
        Args:
            request: VideoGenerationRequest object containing generation parameters
            
        Returns:
            VideoGenerationResponse object containing the generation result
            
        Raises:
            SoraVideoGenerationError: If video generation fails
        """
        try:
            headers = {
                "Content-Type": "application/json",
                "Api-key": self.config.api_key,
                "User-Agent": "SoraClient/1.0"
            }
            
            # Log request (without sensitive data)
            logger.info(f"Generating video with prompt: '{request.prompt[:50]}...'")
            
            response = await self.client.post(
                self.config.endpoint_url,
                json=request.model_dump(),
                headers=headers
            )
            
            # Raise an exception for HTTP error responses
            response.raise_for_status()
            
            result = VideoGenerationResponse(**response.json())
            logger.info(f"Video generation request submitted successfully. ID: {result.id}")
            
            return result
            
        except httpx.HTTPStatusError as e:
            error_msg = f"HTTP error {e.response.status_code}: {e.response.text}"
            logger.error(error_msg)
            raise SoraVideoGenerationError(error_msg) from e
            
        except httpx.RequestError as e:
            error_msg = f"Request error: {str(e)}"
            logger.error(error_msg)
            raise SoraVideoGenerationError(error_msg) from e
            
        except Exception as e:
            error_msg = f"Unexpected error: {str(e)}"
            logger.error(error_msg)
            raise SoraVideoGenerationError(error_msg) from e
    
    async def get_job_status(self, job_id: str) -> VideoGenerationResponse:
        """
        Get the status of a video generation job.
        
        Args:
            job_id: The ID of the video generation job
            
        Returns:
            VideoGenerationResponse object containing the job status
        """
        try:
            headers = {
                "Api-key": self.config.api_key,
                "User-Agent": "SoraClient/1.0"
            }
            
            # Construct status endpoint URL - need to preserve the API version
            # Original endpoint: https://...../openai/v1/video/generations/jobs?api-version=preview
            # Status endpoint: https://...../openai/v1/video/generations/jobs/{job_id}?api-version=preview
            base_url = self.config.endpoint_url.split('?')[0]  # Remove query params
            api_version = "preview"  # Extract from original URL or use default
            
            # Check if there's an api-version in the original URL
            if '?api-version=' in self.config.endpoint_url:
                api_version = self.config.endpoint_url.split('api-version=')[1]
            
            status_url = f"{base_url}/{job_id}?api-version={api_version}"
            
            response = await self.client.get(status_url, headers=headers)
            response.raise_for_status()
            
            result_data = response.json()
            logger.info(f"Raw Azure response: {result_data}")
            
            # Transform Azure Sora response format to our expected format
            # Azure returns generations array instead of result field
            transformed_result = None
            raw_status = result_data.get("status")
            
            # Normalize status to match frontend expectations
            # Azure uses "succeeded" but frontend expects "completed"
            normalized_status = raw_status
            if raw_status == "succeeded":
                normalized_status = "completed"
            elif raw_status == "failed":
                normalized_status = "failed"
            # Keep other statuses as-is: queued, running, etc.
            
            if 'generations' in result_data and result_data['generations']:
                # Extract video information from generations array
                generations = result_data['generations']
                videos = []
                
                for gen in generations:
                    video_info = {
                        "id": gen.get("id"),
                        "width": gen.get("width"),
                        "height": gen.get("height"),
                        "n_seconds": gen.get("n_seconds"),
                        "prompt": gen.get("prompt")
                    }
                    
                    # Try to get the file ID (Azure uses files API for downloads)
                    # Look for file_id, file, or files in the generation response
                    file_id = None
                    if "file_id" in gen:
                        file_id = gen["file_id"]
                    elif "file" in gen:
                        if isinstance(gen["file"], str):
                            file_id = gen["file"]
                        elif isinstance(gen["file"], dict) and "id" in gen["file"]:
                            file_id = gen["file"]["id"]
                    elif "files" in gen and len(gen["files"]) > 0:
                        if isinstance(gen["files"][0], str):
                            file_id = gen["files"][0]
                        elif isinstance(gen["files"][0], dict) and "id" in gen["files"][0]:
                            file_id = gen["files"][0]["id"]
                    
                    if file_id:
                        video_info["file_id"] = file_id
                        # Construct the files API URL for downloading
                        base_endpoint = self.config.endpoint_url.split('/openai')[0]
                        video_info["files_api_url"] = f"{base_endpoint}/openai/files/{file_id}/content"
                    
                    # Legacy support: Try to get direct video URL if available
                    possible_url_fields = ["url", "video_url", "file_url", "download_url", "content_url"]
                    for field in possible_url_fields:
                        if field in gen:
                            video_info["url"] = gen[field]
                            break
                    
                    videos.append(video_info)
                
                transformed_result = {
                    "videos": videos,
                    "job_id": result_data.get("id"),
                    "status": normalized_status,  # Use normalized status
                    "finished_at": result_data.get("finished_at"),
                    "expires_at": result_data.get("expires_at")
                }
            
            result = VideoGenerationResponse(
                id=result_data.get("id"),
                status=normalized_status,  # Use normalized status
                created_at=result_data.get("created_at"),
                result=transformed_result,
                error=None
            )
            
            logger.info(f"Retrieved status for job {job_id}: {result.status}")
            
            # Try to get actual video URLs for each generation
            if transformed_result and transformed_result["videos"]:
                for i, video in enumerate(transformed_result["videos"]):
                    if "url" not in video and "id" in video:
                        gen_id = video["id"]
                        # Try different possible endpoints for getting the video file
                        video_endpoints = [
                            f"https://admsa-mc7zi4ik-eastus2.cognitiveservices.azure.com/openai/v1/video/generations/{gen_id}?api-version={api_version}",
                            f"https://admsa-mc7zi4ik-eastus2.cognitiveservices.azure.com/openai/v1/video/generations/{gen_id}/files?api-version={api_version}",
                            f"https://admsa-mc7zi4ik-eastus2.cognitiveservices.azure.com/openai/v1/video/generations/{gen_id}/download?api-version={api_version}",
                            f"{base_url.replace('/jobs', '')}/{gen_id}?api-version={api_version}",
                            f"{base_url.replace('/jobs', '')}/{gen_id}/files?api-version={api_version}",
                        ]
                        
                        for video_url in video_endpoints:
                            try:
                                logger.info(f"Trying video endpoint: {video_url}")
                                video_response = await self.client.get(video_url, headers=headers)
                                if video_response.status_code == 200:
                                    video_data = video_response.json()
                                    logger.info(f"Video endpoint success: {video_data}")
                                    
                                    # Look for video URL in the response
                                    possible_url_fields = ["url", "video_url", "file_url", "download_url", "content_url", "data"]
                                    for field in possible_url_fields:
                                        if field in video_data:
                                            video["url"] = video_data[field]
                                            logger.info(f"Found video URL: {video_data[field]}")
                                            break
                                    
                                    if "url" in video:
                                        break
                            except Exception as e:
                                logger.info(f"Video endpoint failed: {e}")
                                continue
            
            result = VideoGenerationResponse(
                id=result_data.get("id"),
                status=result_data.get("status"),
                created_at=result_data.get("created_at"),
                result=transformed_result,
                error=None
            )
            
            logger.info(f"Retrieved status for job {job_id}: {result.status}")
            
            return result
            
        except Exception as e:
            error_msg = f"Error getting job status: {str(e)}"
            logger.error(error_msg)
            raise SoraVideoGenerationError(error_msg) from e
    
    async def close(self) -> None:
        """Close the HTTP client and clean up resources."""
        await self.client.aclose()
        logger.info("SoraClient closed successfully")
    
    async def __aenter__(self):
        """Async context manager entry."""
        return self
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """Async context manager exit."""
        await self.close()


def create_sora_config() -> SoraConfig:
    """
    Create SoraConfig from the global configuration manager.
    
    Returns:
        SoraConfig object with loaded configuration
        
    Raises:
        ValueError: If required configuration is missing
    """
    if not config.azure.sora_endpoint:
        raise ValueError("Azure Sora endpoint is required. Please set AZURE_SORA_ENDPOINT environment variable.")
    
    if not config.azure.sora_api_key:
        raise ValueError("Azure Sora API key is required. Please set AZURE_SORA_API_KEY environment variable.")
    
    return SoraConfig(
        endpoint_url=config.azure.sora_endpoint,
        api_key=config.azure.sora_api_key,
        timeout=config.performance.request_timeout,
        max_retries=config.performance.max_retries,
        retry_delay=config.performance.retry_delay
    )


async def generate_video_example():
    """Example function demonstrating video generation."""
    sora_config = create_sora_config()
    
    async with SoraClient(sora_config) as client:
        # Create a video generation request
        request = VideoGenerationRequest(
            prompt="A hyperrealistic, emotional close-up video of a person staring into a mirror in a dimly lit, sacred room. Candles flicker softly, crystals and ancient objects surround them. As they breathe deeply, their reflection begins to subtly shift — layers of their past selves, emotions, and hidden energies manifest as translucent overlays in the mirror, each briefly visible before dissolving. A radiant light begins to form at the heart center, expanding to illuminate their face with warmth. Spirit guides — appearing as faint, human-like silhouettes of light — stand behind them, offering silent comfort. The atmosphere is intimate, personal, and mystical, with realistic lighting, rich shadows, and immersive textures. A soft, modern ambient soundtrack enhances the emotional resonance.",
            height="1080",
            width="1080",
            n_seconds="5",
            n_variants="1"
        )
        
        try:
            # Generate the video
            response = await client.generate_video(request)
            print("✅ Video generation request submitted successfully!")
            print(f"Job ID: {response.id}")
            print(f"Status: {response.status}")
            
            # If you want to check job status (uncomment the lines below)
            # if response.id:
            #     status_response = await client.get_job_status(response.id)
            #     print(f"Current status: {status_response.status}")
            
            return response
            
        except SoraVideoGenerationError as e:
            logger.error(f"Video generation failed: {e}")
            print(f"❌ Video generation failed: {e}")
            return None


async def main():
    """Main function."""
    print("🎬 Azure Sora Video Generation Client")
    print("=" * 50)
    
    try:
        result = await generate_video_example()
        if result:
            print("\n🎉 Success! Check your Azure portal for the generated video.")
        else:
            print("\n💥 Failed to generate video. Check logs for details.")
            
    except Exception as e:
        logger.error(f"Application error: {e}")
        print(f"❌ Application error: {e}")


if __name__ == "__main__":
    asyncio.run(main())
