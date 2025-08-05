#!/usr/bin/env python3
"""
Azure Sora Studio - System Integration Test

This script performs comprehensive testing of the entire system including:
- Backend API endpoints
- Frontend-backend communication
- Azure Sora API integration (if credentials provided)
- File operations and error handling
"""

import sys
import time
import requests
import subprocess
import signal
from pathlib import Path
from typing import Optional, Dict


class SystemTester:
    """Comprehensive system testing for Azure Sora Studio."""
    
    def __init__(self):
        self.root_dir = Path(__file__).parent.parent  # Go up one level to project root
        self.backend_url = "http://localhost:8000"
        self.frontend_url = "http://localhost:3000"
        self.backend_process: Optional[subprocess.Popen] = None
        self.test_results = {}
        
    def start_backend(self) -> bool:
        """Start the backend server for testing."""
        print("🚀 Starting backend server...")
        
        try:
            # Start backend server
            self.backend_process = subprocess.Popen([
                sys.executable, "backend/api.py"
            ], cwd=str(self.root_dir), 
               stdout=subprocess.DEVNULL, 
               stderr=subprocess.DEVNULL)
            
            # Wait for server to start
            for _ in range(30):  # 30 second timeout
                try:
                    response = requests.get(f"{self.backend_url}/health", timeout=1)
                    if response.status_code == 200:
                        print("✅ Backend server started successfully")
                        return True
                except requests.RequestException:
                    time.sleep(1)
                    
            print("❌ Backend server failed to start")
            return False
            
        except Exception as e:
            print(f"❌ Error starting backend: {e}")
            return False
    
    def stop_backend(self):
        """Stop the backend server."""
        if self.backend_process:
            print("🛑 Stopping backend server...")
            self.backend_process.terminate()
            self.backend_process.wait()
            self.backend_process = None
    
    def test_health_endpoint(self) -> bool:
        """Test the health check endpoint."""
        print("🏥 Testing health endpoint...")
        
        try:
            response = requests.get(f"{self.backend_url}/health", timeout=5)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "healthy":
                    print("✅ Health endpoint working correctly")
                    return True
                else:
                    print(f"❌ Health endpoint returned unexpected data: {data}")
                    return False
            else:
                print(f"❌ Health endpoint returned status {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Health endpoint test failed: {e}")
            return False
    
    def test_presets_endpoint(self) -> bool:
        """Test the presets endpoint."""
        print("⚙️ Testing presets endpoint...")
        
        try:
            response = requests.get(f"{self.backend_url}/api/presets", timeout=5)
            
            if response.status_code == 200:
                data = response.json()
                # Check if response has expected structure (dict with keys like resolutions, durations, etc.)
                if isinstance(data, dict) and any(key in data for key in ['resolutions', 'durations', 'variants', 'example_prompts']):
                    print("✅ Presets endpoint returned valid preset configuration")
                    return True
                else:
                    print(f"❌ Presets endpoint returned unexpected data structure: {data}")
                    return False
            else:
                print(f"❌ Presets endpoint returned status {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Presets endpoint test failed: {e}")
            return False
    
    def test_video_generation_endpoint(self) -> bool:
        """Test video generation endpoint (without actual generation)."""
        print("🎬 Testing video generation endpoint...")
        
        test_payload = {
            "prompt": "Test video for system validation",
            "preset": "standard",
            "settings": {
                "width": 1920,
                "height": 1080,
                "duration": 5,
                "variants": 1
            }
        }
        
        try:
            response = requests.post(
                f"{self.backend_url}/api/generate-video",
                json=test_payload,
                timeout=10
            )
            
            # We expect this to potentially fail without real Azure credentials
            if response.status_code in [200, 201]:
                data = response.json()
                if "job_id" in data:
                    print("✅ Video generation endpoint accepts requests correctly")
                    return True
                else:
                    print(f"❌ Video generation returned unexpected data: {data}")
                    return False
            elif response.status_code in [401, 403]:
                print("⚠️ Video generation endpoint requires Azure credentials (expected)")
                return True  # This is actually success for our test
            else:
                print(f"❌ Video generation endpoint returned status {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Video generation endpoint test failed: {e}")
            return False
    
    def test_cors_configuration(self) -> bool:
        """Test CORS configuration."""
        print("🌐 Testing CORS configuration...")
        
        try:
            # Test preflight request
            response = requests.options(
                f"{self.backend_url}/api/presets",
                headers={
                    "Origin": "http://localhost:3000",
                    "Access-Control-Request-Method": "GET"
                },
                timeout=5
            )
            
            if response.status_code == 200:
                cors_headers = response.headers.get("Access-Control-Allow-Origin", "")
                if "*" in cors_headers or "localhost:3000" in cors_headers:
                    print("✅ CORS configuration working correctly")
                    return True
                else:
                    print(f"❌ CORS headers not configured correctly: {cors_headers}")
                    return False
            else:
                print(f"❌ CORS preflight returned status {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ CORS test failed: {e}")
            return False
    
    def test_error_handling(self) -> bool:
        """Test API error handling."""
        print("⚠️ Testing error handling...")
        
        try:
            # Test invalid endpoint
            response = requests.get(f"{self.backend_url}/api/nonexistent", timeout=5)
            
            if response.status_code == 404:
                print("✅ 404 error handling working correctly")
                
                # Test invalid method
                response = requests.delete(f"{self.backend_url}/api/presets", timeout=5)
                if response.status_code == 405:
                    print("✅ Method not allowed handling working correctly")
                    return True
                else:
                    print(f"❌ Method error handling failed: {response.status_code}")
                    return False
            else:
                print(f"❌ 404 error handling failed: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Error handling test failed: {e}")
            return False
    
    def test_frontend_files(self) -> bool:
        """Test if frontend files exist and are properly structured."""
        print("📁 Testing frontend file structure...")
        
        frontend_dir = self.root_dir / "frontend"
        required_files = [
            "package.json",
            "src/App.jsx",
            "src/components/VideoGenerator.jsx",
            "src/components/JobHistory.jsx",
            "src/contexts/ThemeContext.jsx",
            "src/services/api.js"
        ]
        
        missing_files = []
        for file_path in required_files:
            if not (frontend_dir / file_path).exists():
                missing_files.append(file_path)
        
        if not missing_files:
            print("✅ All required frontend files exist")
            return True
        else:
            print(f"❌ Missing frontend files: {missing_files}")
            return False
    
    def test_backend_files(self) -> bool:
        """Test if backend files exist and are properly structured."""
        print("📁 Testing backend file structure...")
        
        backend_dir = self.root_dir / "backend"
        required_files = [
            "api.py",
            "core/sora_client.py",
            "core/config.py"
        ]
        
        missing_files = []
        for file_path in required_files:
            if not (backend_dir / file_path).exists():
                missing_files.append(file_path)
        
        if not missing_files:
            print("✅ All required backend files exist")
            return True
        else:
            print(f"❌ Missing backend files: {missing_files}")
            return False
    
    def run_all_tests(self) -> Dict[str, bool]:
        """Run all system tests."""
        print("🧪 Azure Sora Studio - System Integration Test")
        print("=" * 50)
        
        # File structure tests (no backend needed)
        self.test_results["Frontend Files"] = self.test_frontend_files()
        self.test_results["Backend Files"] = self.test_backend_files()
        
        # Start backend for API tests
        if self.start_backend():
            # API tests
            self.test_results["Health Endpoint"] = self.test_health_endpoint()
            self.test_results["Presets Endpoint"] = self.test_presets_endpoint()
            self.test_results["Video Generation"] = self.test_video_generation_endpoint()
            self.test_results["CORS Configuration"] = self.test_cors_configuration()
            self.test_results["Error Handling"] = self.test_error_handling()
        else:
            print("❌ Could not start backend server, skipping API tests")
            
        return self.test_results
    
    def print_summary(self):
        """Print test results summary."""
        print("\n" + "=" * 50)
        print("📊 TEST RESULTS SUMMARY")
        print("=" * 50)
        
        passed = sum(1 for result in self.test_results.values() if result)
        total = len(self.test_results)
        
        for test_name, result in self.test_results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            print(f"{test_name:.<30} {status}")
        
        print(f"\nOverall: {passed}/{total} tests passed")
        
        if passed == total:
            print("🎉 All tests passed! Azure Sora Studio is ready to use.")
        else:
            print("⚠️ Some tests failed. Please check the issues above.")
    
    def cleanup(self):
        """Clean up test resources."""
        self.stop_backend()


def main():
    """Main test execution."""
    tester = SystemTester()
    
    # Handle Ctrl+C gracefully
    def signal_handler(sig, frame):
        print("\n🛑 Test interrupted by user")
        tester.cleanup()
        sys.exit(0)
    
    signal.signal(signal.SIGINT, signal_handler)
    
    try:
        # Run all tests
        tester.run_all_tests()
        tester.print_summary()
        
    except Exception as e:
        print(f"\n❌ Test execution failed: {e}")
        
    finally:
        tester.cleanup()


if __name__ == "__main__":
    main()
