# Azure Sora Studio - Production Docker Image
FROM node:18-alpine as frontend-builder

# Build frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --only=production
COPY frontend/ ./
RUN npm run build

# Python backend
FROM python:3.12-slim as backend

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PYTHONPATH=/app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN useradd --create-home --shell /bin/bash sora
USER sora
WORKDIR /app

# Install Python dependencies
COPY --chown=sora:sora requirements.txt ./
RUN pip install --user --no-cache-dir -r requirements.txt

# Copy application code
COPY --chown=sora:sora backend/ ./backend/
COPY --chown=sora:sora main.py ./
COPY --chown=sora:sora pyproject.toml ./

# Copy built frontend
COPY --from=frontend-builder --chown=sora:sora /app/frontend/dist ./frontend/dist/

# Create directories for uploads and outputs
RUN mkdir -p uploads outputs temp

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Start the application
CMD ["python", "-m", "uvicorn", "backend.api:app", "--host", "0.0.0.0", "--port", "8000"]
