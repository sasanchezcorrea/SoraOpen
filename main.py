#!/usr/bin/env python3
"""
Azure Sora Studio - Main Application Entry Point

This module provides a unified interface to start and manage the Azure Sora
video generation platform, including both backend API and frontend UI.
"""

import signal
import subprocess
import sys
import time
from pathlib import Path


def signal_handler(sig, frame):
    """Handle graceful shutdown on SIGINT/SIGTERM."""
    print("\n🔴 Shutting down Azure Sora Studio...")
    sys.exit(0)

class SoraStudio:
    """Main application controller for Azure Sora Studio."""
    
    def __init__(self):
        self.root_dir = Path(__file__).parent
        self.backend_dir = self.root_dir / "backend"
        self.frontend_dir = self.root_dir / "frontend"
        self.processes = []
        
    def check_dependencies(self):
        """Check if required dependencies are installed."""
        print("🔍 Checking dependencies...")
        
        # Check Python dependencies
        try:
            import httpx  # noqa: F401
            import dotenv  # noqa: F401
            import pydantic  # noqa: F401
            import tenacity  # noqa: F401
            import requests  # noqa: F401
            print("✅ Python dependencies installed")
        except ImportError as e:
            print(f"❌ Missing Python dependency: {e}")
            print("💡 Run: pip install -r requirements.txt")
            return False
            
        # Check Node.js dependencies
        if not (self.frontend_dir / "node_modules").exists():
            print("❌ Frontend dependencies not installed")
            print("💡 Run: cd frontend && npm install")
            return False
        print("✅ Frontend dependencies installed")
        
        # Check environment file
        if not (self.root_dir / ".env").exists():
            print("⚠️  Environment file not found")
            print("💡 Copy .env.example to .env and configure your Azure credentials")
            
        return True
        
    def start_backend(self):
        """Start the FastAPI backend server."""
        print("🚀 Starting backend server...")
        backend_script = self.backend_dir / "api.py"
        
        if not backend_script.exists():
            print(f"❌ Backend script not found: {backend_script}")
            return None
            
        process = subprocess.Popen([
            sys.executable, str(backend_script)
        ], cwd=str(self.backend_dir))
        
        self.processes.append(process)
        print("✅ Backend server started on http://localhost:8000")
        return process
        
    def start_frontend(self):
        """Start the React frontend development server."""
        print("🎨 Starting frontend development server...")
        
        process = subprocess.Popen([
            "npm", "run", "dev"
        ], cwd=str(self.frontend_dir))
        
        self.processes.append(process)
        print("✅ Frontend server started on http://localhost:3000")
        return process
        
    def wait_for_backend(self, timeout=30):
        """Wait for backend to be ready."""
        import requests
        import time
        
        print("⏳ Waiting for backend to be ready...")
        start_time = time.time()
        
        while time.time() - start_time < timeout:
            try:
                response = requests.get("http://localhost:8000/health", timeout=1)
                if response.status_code == 200:
                    print("✅ Backend is ready!")
                    return True
            except requests.RequestException:
                time.sleep(1)
                
        print("❌ Backend failed to start within timeout")
        return False
        
    def run_example(self):
        """Run a video generation example."""
        print("🎬 Running video generation example...")
        
        # Import backend modules
        sys.path.append(str(self.backend_dir))
        try:
            from core.sora_client import SoraClient
            
            client = SoraClient()
            
            # Example video generation
            response = client.generate_video(
                prompt="A serene mountain landscape with morning mist",
                preset="standard",
                settings={
                    "width": 1920,
                    "height": 1080,
                    "duration": 5
                }
            )
            
            print(f"✅ Video generation job created: {response.get('job_id', 'N/A')}")
            return response
            
        except Exception as e:
            print(f"❌ Example failed: {e}")
            print("💡 Make sure your .env file is configured with valid Azure credentials")
            return None
            
    def start(self):
        """Start the full application stack."""
        print("🎬 Starting Azure Sora Studio...")
        print("=" * 50)
        
        if not self.check_dependencies():
            return False
            
        # Start backend
        backend_process = self.start_backend()
        if not backend_process:
            return False
            
        # Wait for backend to be ready
        if not self.wait_for_backend():
            self.cleanup()
            return False
            
        # Start frontend
        frontend_process = self.start_frontend()
        if not frontend_process:
            self.cleanup()
            return False
            
        print("\n🎉 Azure Sora Studio is running!")
        print("📱 Frontend: http://localhost:3000")
        print("🔌 Backend API: http://localhost:8000")
        print("📚 API Docs: http://localhost:8000/docs")
        print("\nPress Ctrl+C to stop the application")
        
        try:
            # Wait for processes
            while True:
                time.sleep(1)
                # Check if any process has died
                for process in self.processes:
                    if process.poll() is not None:
                        print(f"⚠️  Process {process.pid} has stopped")
                        
        except KeyboardInterrupt:
            self.cleanup()
            
        return True
        
    def cleanup(self):
        """Clean up running processes."""
        print("\n🧹 Cleaning up processes...")
        for process in self.processes:
            try:
                process.terminate()
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
        self.processes.clear()


def main():
    """Main entry point."""
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    if len(sys.argv) < 2:
        print("🎬 Azure Sora Studio")
        print("Usage: python main.py [command]")
        print("\nCommands:")
        print("  start     - Start full application (backend + frontend)")
        print("  backend   - Start backend server only")
        print("  frontend  - Start frontend development server only")
        print("  example   - Run video generation example")
        print("  help      - Show this help message")
        return
        
    command = sys.argv[1].lower()
    studio = SoraStudio()
    
    if command == "start":
        studio.start()
    elif command == "backend":
        if studio.check_dependencies():
            studio.start_backend()
            try:
                while True:
                    time.sleep(1)
            except KeyboardInterrupt:
                studio.cleanup()
    elif command == "frontend":
        studio.start_frontend()
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            studio.cleanup()
    elif command == "example":
        studio.run_example()
    elif command in ["help", "--help", "-h"]:
        main()
    else:
        print(f"❌ Unknown command: {command}")
        main()


if __name__ == "__main__":
    main()
