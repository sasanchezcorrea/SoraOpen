# 🎬 Azure Sora Studio

<div align="center">
  <h2>Professional AI Video Generation Platform</h2>
  <p><em>Full-stack application for AI video generation using Azure Sora technology</em></p>
  
  ![Azure](https://img.shields.io/badge/Azure-Sora-blue?style=for-the-badge)
  ![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)
  ![FastAPI](https://img.shields.io/badge/FastAPI-Latest-009688?style=for-the-badge&logo=fastapi)
  ![Python](https://img.shields.io/badge/Python-3.12+-3776AB?style=for-the-badge&logo=python)
  ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)
</div>

---

## 📋 Table of Contents

- [🚀 Quick Start](#-quick-start)
- [🏗️ Architecture](#️-architecture)
- [⚡ Features](#-features)
- [🛠️ Development](#️-development)
- [🎨 UI/UX Design](#-uiux-design)
- [🔧 Configuration](#-configuration)
- [📱 API Documentation](#-api-documentation)
- [🧪 Testing](#-testing)
- [🚀 Deployment](#-deployment)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)

---

## 🚀 Quick Start

### Prerequisites
- **Python 3.12+** with pip or uv
- **Node.js 18+** with npm
- **Azure Sora API credentials**

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd sora

# Install Python dependencies
pip install -r requirements.txt

# Install frontend dependencies
cd frontend && npm install && cd ..

# Configure environment
cp .env.example .env
# Edit .env with your Azure Sora credentials
```

### Running the Application

```bash
# Start the full application stack (recommended)
python main.py start

# Or start components individually:
python main.py backend    # Backend only (port 8000)
python main.py frontend   # Frontend only (port 3000)
python main.py example    # Run video generation example
```

### Access URLs
- **🎨 Frontend UI**: http://localhost:3000
- **🔌 Backend API**: http://localhost:8000
- **📚 API Documentation**: http://localhost:8000/docs
- **🔍 API Health Check**: http://localhost:8000/health

---

## 🏗️ Architecture

### Project Structure
```
sora/
├── backend/                 # FastAPI backend server
│   ├── api.py              # Main API application
│   ├── core/               # Core business logic
│   │   ├── config.py       # Configuration management
│   │   └── sora_client.py  # Azure Sora API client
│   └── requirements.txt    # Python dependencies
├── frontend/               # React frontend application
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── contexts/       # React contexts (theme, etc.)
│   │   ├── services/       # API services
│   │   └── utils/          # Utility functions
│   ├── package.json        # Node.js dependencies
│   └── vite.config.js      # Vite configuration
├── tests/                  # Test suites
├── tools/                  # Development tools
├── scripts/                # Automation scripts
├── main.py                 # Application entry point
├── pyproject.toml          # Python project configuration
└── README.md               # This file
```

### Technology Stack

#### Backend
- **Framework**: FastAPI with Python 3.12+
- **HTTP Client**: httpx for async Azure API calls
- **Configuration**: Pydantic for settings management
- **Error Handling**: Tenacity for retry logic
- **Environment**: python-dotenv for configuration

#### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development
- **Styling**: Tailwind CSS with custom Tokyo Midnight theme
- **Icons**: Lucide React for consistent iconography
- **Animations**: Framer Motion for smooth transitions
- **HTTP Client**: Axios for API communication
- **Notifications**: React Hot Toast for user feedback

#### Development Tools
- **Linting**: ESLint for JavaScript/TypeScript
- **Formatting**: Prettier (configured)
- **Type Checking**: TypeScript with strict mode
- **Package Management**: npm for frontend, pip/uv for backend

---

## ⚡ Features

### 🎥 Video Generation
- **AI-Powered**: Generate videos using Azure Sora technology
- **Preset Management**: Pre-configured settings for common use cases
- **Custom Settings**: Fine-tune resolution, duration, and quality
- **Batch Processing**: Generate multiple video variants
- **Real-time Status**: Live job status updates with polling

### 🎨 User Interface
- **Tokyo Midnight Theme**: Professional dark/light mode with glassmorphism
- **Responsive Design**: Optimized for desktop and mobile devices
- **Accessibility**: WCAG compliant with keyboard navigation
- **Performance**: Optimized React components with minimal re-renders
- **Animations**: Smooth transitions and micro-interactions

### 📊 Job Management
- **Job History**: View all video generation jobs with detailed information
- **Status Tracking**: Real-time updates on job progress
- **Download Management**: Secure video download with progress indication
- **Error Handling**: Comprehensive error reporting and recovery
- **Data Persistence**: Local storage for job history

### 🔒 Security & Reliability
- **Azure Security Best Practices**: Implements Azure SDK security guidelines
- **Managed Identity Support**: Production-ready authentication for Azure-hosted apps
- **Azure Key Vault Integration**: Secure credential storage and management
- **Environment Configuration**: Multi-environment support with secure defaults
- **CORS Configuration**: Proper cross-origin resource sharing
- **Error Boundaries**: Graceful error handling in UI
- **Retry Logic**: Exponential backoff for failed API calls with circuit breaker pattern
- **Input Validation**: Comprehensive validation on both client and server
- **Connection Pooling**: Optimized HTTP connections for performance
- **Rate Limiting**: Configurable request throttling

---

## 🛠️ Development

### Development Setup

```bash
# Install development dependencies
cd frontend && npm install
pip install -r requirements.txt

# Start development servers
npm run dev          # Frontend with hot reload
python backend/api.py # Backend with auto-reload
```

### Code Quality

The project includes comprehensive linting and formatting:

```bash
# Frontend linting
cd frontend
npm run lint         # Check for issues
npm run lint:fix     # Auto-fix issues

# Python formatting (recommended)
pip install black isort flake8
black backend/
isort backend/
flake8 backend/
```

### Environment Variables

Create a `.env` file in the root directory:

```env
# Azure Sora Configuration
AZURE_SORA_API_KEY=your_api_key_here
AZURE_SORA_ENDPOINT=https://your-endpoint.azure.com
AZURE_SORA_REGION=eastus

# Azure Security Configuration (Production)
AZURE_KEY_VAULT_URL=https://your-keyvault.vault.azure.net/
USE_MANAGED_IDENTITY=false
AZURE_TENANT_ID=your_tenant_id_here
AZURE_CLIENT_ID=your_client_id_here

# Application Configuration
BACKEND_PORT=8000
FRONTEND_PORT=3000
DEBUG=false
ENVIRONMENT=development

# Security Settings
SECRET_KEY=your_secure_secret_key_here
CORS_ORIGINS=http://localhost:3000

# Performance Settings
REQUEST_TIMEOUT=30
MAX_CONCURRENT_REQUESTS=10
MAX_RETRIES=3

# Optional: Logging
LOG_LEVEL=INFO
```

### Testing

```bash
# Run backend tests
python -m pytest tests/

# Run frontend tests (if configured)
cd frontend && npm test

# System integration tests
python test_system.py
```

---

## 🎨 UI/UX Design

### Tokyo Midnight Theme

The application features a custom "Tokyo Midnight" theme with:

- **Colors**: Cyan/blue accent colors with dark grays
- **Typography**: JetBrains Mono for consistency
- **Effects**: Glassmorphism and subtle neon glows
- **Animations**: Smooth transitions and micro-interactions

### Component Design

#### Key Components
- **VideoGenerator**: Main video creation interface
- **JobHistory**: Job management and history viewing
- **LoadingSpinner**: Consistent loading states
- **ThemeContext**: Global theme management

#### Design Principles
- **Consistency**: Unified color scheme and typography
- **Performance**: Optimized re-rendering with React.memo
- **Accessibility**: ARIA labels and keyboard navigation
- **Responsiveness**: Mobile-first responsive design

---

## 🔧 Configuration

### Backend Configuration

Configure the backend through environment variables or `backend/core/config.py`:

```python
class Settings(BaseSettings):
    azure_sora_api_key: str
    azure_sora_endpoint: str
    azure_sora_region: str = "eastus"
    debug: bool = False
    cors_origins: list[str] = ["http://localhost:3000"]
```

### Frontend Configuration

Configure the frontend through `frontend/vite.config.js`:

```javascript
export default defineConfig({
  server: {
    port: 3000,
    proxy: {
      '/api': 'http://localhost:8000'
    }
  }
})
```

---

## 📱 API Documentation

### Core Endpoints

#### Video Generation
```http
POST /api/generate-video
Content-Type: application/json

{
  "prompt": "A serene mountain landscape",
  "preset": "standard",
  "settings": {
    "width": 1920,
    "height": 1080,
    "duration": 5,
    "variants": 1
  }
}
```

#### Job Management
```http
GET /api/job-status/{job_id}     # Get job status
GET /api/jobs                    # List all jobs
DELETE /api/jobs/{job_id}        # Delete job
GET /api/download-video/{job_id} # Download video
```

#### System
```http
GET /health                      # Health check
GET /api/presets                 # Available presets
```

### Response Formats

```json
{
  "job_id": "abc123",
  "status": "processing",
  "progress": 0.5,
  "result": {
    "videos": ["url1", "url2"],
    "preview_url": "preview_url"
  },
  "error": null,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:05:00Z"
}
```

---

## 🧪 Testing

### Test Categories

1. **Unit Tests**: Individual component testing
2. **Integration Tests**: API endpoint testing
3. **E2E Tests**: Full application workflow testing
4. **Performance Tests**: Load and stress testing

### Running Tests

```bash
# Backend tests
python -m pytest tests/ -v

# System integration test
python test_system.py

# Frontend tests (when configured)
cd frontend && npm test
```

### Test Files
- `tests/test_api.py` - API endpoint tests
- `tests/test_sora_client.py` - Azure client tests
- `test_system.py` - End-to-end system tests

---

## 🚀 Deployment

### Azure Production Deployment (Recommended)

#### 1. Azure App Service Deployment

```bash
# Set up Azure resources
az group create --name sora-studio-rg --location eastus
az appservice plan create --name sora-studio-plan --resource-group sora-studio-rg --sku B1 --is-linux

# Create App Service
az webapp create --name your-sora-studio --resource-group sora-studio-rg --plan sora-studio-plan --runtime "PYTHON|3.12"

# Configure environment variables
az webapp config appsettings set --name your-sora-studio --resource-group sora-studio-rg --settings \
  AZURE_SORA_API_KEY="your_api_key" \
  AZURE_SORA_ENDPOINT="your_endpoint" \
  USE_MANAGED_IDENTITY="true"
```

#### 2. Azure Container Apps (Serverless)

```bash
# Create Container Apps environment
az containerapp env create --name sora-studio-env --resource-group sora-studio-rg --location eastus

# Deploy with managed identity
az containerapp create \
  --name sora-studio-app \
  --resource-group sora-studio-rg \
  --environment sora-studio-env \
  --image your-registry/sora-studio:latest \
  --system-assigned \
  --env-vars AZURE_SORA_ENDPOINT="your_endpoint" USE_MANAGED_IDENTITY="true"
```

#### 3. Azure Key Vault Integration

```bash
# Create Key Vault
az keyvault create --name sora-studio-kv --resource-group sora-studio-rg --location eastus

# Store secrets
az keyvault secret set --vault-name sora-studio-kv --name "azure-sora-api-key" --value "your_api_key"
az keyvault secret set --vault-name sora-studio-kv --name "app-secret-key" --value "your_secret_key"

# Grant app access to Key Vault
az keyvault set-policy --name sora-studio-kv --object-id YOUR_APP_PRINCIPAL_ID --secret-permissions get
```

### Docker Deployment

```dockerfile
# Multi-stage build for production
FROM node:18-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --only=production
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim AS backend
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./backend/
COPY main.py .
COPY --from=frontend-build /app/frontend/dist ./frontend/dist

EXPOSE 8000
CMD ["uvicorn", "backend.api:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Environment-Specific Configuration

- **Development**: `npm run dev` + `python main.py`
- **Staging**: Docker + Azure Container Instances with debug enabled
- **Production**: Azure App Service/Container Apps + Key Vault + Managed Identity

---

## 🤝 Contributing

### Development Workflow

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Submit** a pull request

### Code Standards

- **Python**: Follow PEP 8, use type hints
- **JavaScript/TypeScript**: Follow ESLint configuration
- **Git**: Use conventional commit messages
- **Documentation**: Update README for significant changes

### Before Submitting

```bash
# Run linting and tests
npm run lint:fix
python -m black backend/
python -m pytest tests/
```

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🔗 Links

- **Azure Sora Documentation**: [Azure AI Services](https://azure.microsoft.com/en-us/products/ai-services/)
- **React Documentation**: [React.dev](https://react.dev/)
- **FastAPI Documentation**: [FastAPI](https://fastapi.tiangolo.com/)
- **Tailwind CSS**: [TailwindCSS](https://tailwindcss.com/)

---

<div align="center">
  <p><strong>Built with ❤️ for the AI video generation community</strong></p>
  <p><em>Azure Sora Studio - Transforming text into cinematic experiences</em></p>
</div>
