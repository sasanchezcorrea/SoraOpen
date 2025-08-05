"""
FastAPI Backend for Azure Sora Video Generation
Provides REST API endpoints for the React frontend.
Implements Azure security best practices and comprehensive error handling.
"""

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, Any
import sys
from pathlib import Path

# Add parent directory to path to import core module
sys.path.append(str(Path(__file__).parent.parent))
sys.path.append(str(Path(__file__).parent))

from core.sora_client import SoraClient, VideoGenerationRequest, SoraVideoGenerationError, create_sora_config
from core.config import config

app = FastAPI(
    title="Azure Sora Video Generation API",
    description="Professional API for generating videos using Azure Sora AI",
    version="1.0.0",
    debug=config.app.debug
)

# Configure CORS using secure configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.security.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Global client instance
sora_client = None

@app.on_event("startup")
async def startup_event():
    """Initialize the Sora client on startup."""
    global sora_client
    sora_config = create_sora_config()
    sora_client = SoraClient(sora_config)

@app.on_event("shutdown")
async def shutdown_event():
    """Clean up the Sora client on shutdown."""
    global sora_client
    if sora_client:
        await sora_client.close()

class VideoRequest(BaseModel):
    """Request model for video generation."""
    prompt: str
    height: str = "1080"
    width: str = "1080" 
    n_seconds: str = "5"
    n_variants: str = "1"

class VideoResponse(BaseModel):
    """Response model for video generation."""
    success: bool
    job_id: Optional[str] = None
    status: Optional[str] = None
    message: Optional[str] = None
    error: Optional[str] = None

class StatusResponse(BaseModel):
    """Response model for job status."""
    success: bool
    job_id: str
    status: Optional[str] = None
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None

@app.get("/")
async def root():
    """Root endpoint."""
    return {"message": "Azure Sora Video Generation API", "status": "running"}

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "Azure Sora API"}

@app.post("/api/generate-video", response_model=VideoResponse)
async def generate_video(request: VideoRequest):
    """
    Generate a video using Azure Sora AI.
    
    Args:
        request: Video generation parameters
        
    Returns:
        VideoResponse with job ID and status
    """
    try:
        # Create video generation request
        video_request = VideoGenerationRequest(
            prompt=request.prompt,
            height=request.height,
            width=request.width,
            n_seconds=request.n_seconds,
            n_variants=request.n_variants
        )
        
        # Generate video
        response = await sora_client.generate_video(video_request)
        
        return VideoResponse(
            success=True,
            job_id=response.id,
            status=response.status,
            message="Video generation started successfully"
        )
        
    except SoraVideoGenerationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/job-status/{job_id}", response_model=StatusResponse)
async def get_job_status(job_id: str):
    """
    Get the status of a video generation job.
    
    Args:
        job_id: The ID of the video generation job
        
    Returns:
        StatusResponse with current job status
    """
    try:
        response = await sora_client.get_job_status(job_id)
        
        # Debug: Log the full response from Azure
        import json
        print(f"DEBUG: Azure response for job {job_id}: {json.dumps(response.model_dump(), indent=2)}")
        
        # Normalize status to match frontend expectations
        normalized_status = response.status
        if response.status == "succeeded":
            normalized_status = "completed"
        
        # If the job is completed and has results, add download info
        result = response.result
        is_completed = normalized_status in ["completed"]  # Only check for 'completed' now
        
        if is_completed and result:
            # Add real download URLs for completed videos
            if "videos" in result:
                for i, video in enumerate(result["videos"]):
                    if "id" in video:
                        video["download_url"] = f"/api/download-video/{job_id}?variant={i}"
                        video["download_available"] = True
                        video["download_status"] = "ready"
                        # Keep generation metadata
                        video["access_expires"] = result.get("expires_at")
            elif "data" in result:
                # Some APIs might return data array
                for i, item in enumerate(result["data"]):
                    if "id" in item:
                        item["download_url"] = f"/api/download-video/{job_id}?variant={i}"
                        item["download_available"] = True
                        item["download_status"] = "ready"
        
        return StatusResponse(
            success=True,
            job_id=job_id,
            status=normalized_status,  # Use normalized status
            result=result
        )
        
    except SoraVideoGenerationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/download-video/{job_id}")
async def download_video(job_id: str, variant: int = 0):
    """
    Download a generated video file.
    
    Now supports real video downloads from Azure Sora API!
    """
    if not sora_client:
        raise HTTPException(status_code=500, detail="Sora client not initialized")
    
    try:
        # Get job status to find generation IDs
        response = await sora_client.get_job_status(job_id)
        
        if response.status not in ["completed", "succeeded"]:
            return {
                "success": False,
                "error": f"Job not completed. Current status: {response.status}",
                "job_id": job_id
            }
        
        if not response.result or "videos" not in response.result:
            return {
                "success": False, 
                "error": "No video results found for this job",
                "job_id": job_id
            }
        
        videos = response.result["videos"]
        if variant >= len(videos):
            return {
                "success": False,
                "error": f"Variant {variant} not found. Available variants: {len(videos)}",
                "job_id": job_id
            }
        
        video = videos[variant]
        generation_id = video.get("id")
        
        if not generation_id:
            return {
                "success": False,
                "error": "Generation ID not found in video data",
                "job_id": job_id
            }
        
        # Use the official Azure Sora video download endpoint
        import httpx
        base_endpoint = sora_client.config.endpoint_url.split('/openai')[0]
        api_version = "preview"
        video_download_url = f"{base_endpoint}/openai/v1/video/generations/{generation_id}/content/video?api-version={api_version}"
        
        # Download the video
        headers = {
            "Api-key": sora_client.config.api_key,
            "User-Agent": "SoraClient/1.0"
        }
        
        async with httpx.AsyncClient() as client:
            video_response = await client.get(video_download_url, headers=headers)
            
            if video_response.status_code == 200:
                # Return the video file as a streaming response
                from fastapi.responses import StreamingResponse
                import io
                
                return StreamingResponse(
                    io.BytesIO(video_response.content),
                    media_type="video/mp4",
                    headers={
                        "Content-Disposition": f"attachment; filename=sora_video_{job_id}_{variant}.mp4",
                        "Content-Length": str(len(video_response.content))
                    }
                )
            else:
                return {
                    "success": False,
                    "error": f"Failed to download video: HTTP {video_response.status_code}",
                    "job_id": job_id,
                    "generation_id": generation_id
                }
                
    except SoraVideoGenerationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Download error: {str(e)}")

@app.get("/api/network-info")
async def get_network_info():
    """Get network information for sharing the app."""
    import socket
    
    try:
        # Get local IP address
        hostname = socket.gethostname()
        local_ip = socket.gethostbyname(hostname)
        
        # Try to get a more accurate local IP
        try:
            # Create a socket and connect to a dummy address to get the local IP
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
                s.connect(("8.8.8.8", 80))
                local_ip = s.getsockname()[0]
        except Exception:
            pass
        
        # Check common frontend ports to find the active one
        frontend_port = "3000"  # default
        common_ports = ["3000", "3001", "5173", "5174"]
        
        for port in common_ports:
            try:
                with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                    s.settimeout(0.1)
                    result = s.connect_ex((local_ip, int(port)))
                    if result == 0:  # Port is open
                        frontend_port = port
                        break
            except Exception:
                continue
        
        return {
            "hostname": hostname,
            "local_ip": local_ip,
            "frontend_url": f"http://{local_ip}:{frontend_port}",
            "backend_url": f"http://{local_ip}:8000",
            "share_message": f"Share this URL with others on your WiFi: http://{local_ip}:{frontend_port}"
        }
    except Exception as e:
        return {
            "error": str(e),
            "share_message": "Could not determine network info. Use localhost for local access."
        }

@app.get("/api/presets")
async def get_video_presets():
    """Get predefined video generation presets."""
    return {
        "resolutions": [
            {"label": "HD (720p)", "width": "1280", "height": "720"},
            {"label": "Full HD (1080p)", "width": "1920", "height": "1080"},
            {"label": "Square (1080x1080)", "width": "1080", "height": "1080"},
            {"label": "Vertical (1080x1920)", "width": "1080", "height": "1920"},
        ],
        "durations": [
            {"label": "5 seconds", "value": "5"},
            {"label": "10 seconds", "value": "10"},
            {"label": "15 seconds", "value": "15"},
            {"label": "30 seconds", "value": "30"},
        ],
        "variants": [
            {"label": "1 variant", "value": "1"},
            {"label": "2 variants", "value": "2"},
            {"label": "3 variants", "value": "3"},
        ],
        "example_prompts": [
            "A majestic cat walking through a sunlit garden with flowers blooming",
            "A futuristic city at night with neon lights and flying cars",
            "Ocean waves crashing against rocks during a beautiful sunset",
            "A peaceful forest with sunlight filtering through the trees",
            "A time-lapse of clouds moving across a mountain landscape",
        ]
    }

@app.get("/api/debug/cors")
async def debug_cors(request: Request):
    """Debug endpoint to check CORS configuration and request origin."""
    origin = request.headers.get("origin", "no-origin")
    user_agent = request.headers.get("user-agent", "no-user-agent")
    
    # Check if origin would be allowed by regex
    import re
    regex_pattern = r"http://(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2[0-9]|3[01])\.\d+\.\d+):(3000|3001|3002|5173|5174)"
    regex_match = bool(re.match(regex_pattern, origin)) if origin != "no-origin" else False
    
    return {
        "request_origin": origin,
        "user_agent": user_agent,
        "cors_regex_match": regex_match,
        "allowed_origins": [
            "http://localhost:3000", 
            "http://127.0.0.1:3000",
            "http://0.0.0.0:3000",
            "http://localhost:3001", 
            "http://127.0.0.1:3001",
            "http://0.0.0.0:3001",
            "http://localhost:3002", 
            "http://127.0.0.1:3002",
            "http://0.0.0.0:3002",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:5174",
            "http://127.0.0.1:5174",
            "http://10.11.43.146:3000",
            "http://10.11.43.146:3001",
            "http://10.11.43.146:3002",
            "http://10.11.43.146:5173",
            "http://10.11.43.146:5174"
        ],
        "cors_regex": regex_pattern,
        "timestamp": "2025-06-28T00:00:00Z"
    }

@app.delete("/api/job/{job_id}")
async def delete_job(job_id: str):
    """
    Delete a video generation job from the user's history.
    
    Note: This only removes the job from the local frontend history.
    The actual job on Azure may still exist until it expires naturally.
    
    Args:
        job_id: The ID of the video generation job to delete
        
    Returns:
        Success response confirming deletion
    """
    try:
        # Since we don't store jobs server-side, we just return success
        # The frontend will handle removing the job from local state
        # 
        # In a production app, you might want to:
        # 1. Store job metadata in a database
        # 2. Track which jobs belong to which users
        # 3. Optionally cancel the job on Azure if still running
        
        return {
            "success": True,
            "job_id": job_id,
            "message": "Job deleted from history",
            "note": "Job removed from local history. Azure job may continue until natural expiration."
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete job: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
