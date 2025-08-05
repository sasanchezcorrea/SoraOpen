.PHONY: help install dev clean lint format test build start stop
.DEFAULT_GOAL := help

# Colors for output
RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[0;33m
BLUE := \033[0;34m
NC := \033[0m # No Color

help: ## Show this help message
	@echo "$(BLUE)Azure Sora Studio - Development Commands$(NC)"
	@echo ""
	@awk 'BEGIN {FS = ":.*##"} /^[a-zA-Z_-]+:.*##/ { printf "  $(GREEN)%-15s$(NC) %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

install: ## Install all dependencies
	@echo "$(YELLOW)Installing Python dependencies...$(NC)"
	pip install -r requirements.txt
	@echo "$(YELLOW)Installing frontend dependencies...$(NC)"
	cd frontend && npm install
	@echo "$(YELLOW)Installing pre-commit hooks...$(NC)"
	pip install pre-commit
	pre-commit install
	@echo "$(GREEN)✅ All dependencies installed!$(NC)"

dev: ## Start development servers
	@echo "$(YELLOW)Starting development environment...$(NC)"
	python main.py start

backend: ## Start backend only
	@echo "$(YELLOW)Starting backend server...$(NC)"
	python main.py backend

frontend: ## Start frontend only
	@echo "$(YELLOW)Starting frontend development server...$(NC)"
	python main.py frontend

clean: ## Clean build artifacts and cache
	@echo "$(YELLOW)Cleaning build artifacts...$(NC)"
	find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
	find . -type f -name "*.pyc" -delete 2>/dev/null || true
	find . -type d -name ".pytest_cache" -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name ".mypy_cache" -exec rm -rf {} + 2>/dev/null || true
	rm -rf backend/dist/ backend/build/ backend/*.egg-info
	rm -rf frontend/dist/ frontend/build/ frontend/.vite/
	@echo "$(GREEN)✅ Cleaned build artifacts$(NC)"

lint: ## Run linting on all code
	@echo "$(YELLOW)Running Python linting...$(NC)"
	cd backend && flake8 . --max-line-length=88 --extend-ignore=E203,W503
	cd backend && mypy . --ignore-missing-imports
	@echo "$(YELLOW)Running frontend linting...$(NC)"
	cd frontend && npm run lint
	@echo "$(GREEN)✅ Linting completed$(NC)"

format: ## Format all code
	@echo "$(YELLOW)Formatting Python code...$(NC)"
	black backend/
	isort backend/ --profile black
	@echo "$(YELLOW)Formatting frontend code...$(NC)"
	cd frontend && npm run format
	@echo "$(GREEN)✅ Code formatting completed$(NC)"

test: ## Run all tests
	@echo "$(YELLOW)Running Python tests...$(NC)"
	python -m pytest tests/ -v
	@echo "$(YELLOW)Running system tests...$(NC)"
	python test_system.py
	@echo "$(YELLOW)Running frontend tests...$(NC)"
	cd frontend && npm test -- --run
	@echo "$(GREEN)✅ All tests completed$(NC)"

build: ## Build production artifacts
	@echo "$(YELLOW)Building frontend...$(NC)"
	cd frontend && npm run build
	@echo "$(GREEN)✅ Build completed$(NC)"

check: ## Run all quality checks
	@echo "$(YELLOW)Running pre-commit hooks...$(NC)"
	pre-commit run --all-files
	@echo "$(GREEN)✅ Quality checks completed$(NC)"

setup-dev: install ## Setup complete development environment
	@echo "$(YELLOW)Setting up development environment...$(NC)"
	cp .env.example .env
	@echo "$(GREEN)✅ Development environment ready!$(NC)"
	@echo "$(BLUE)📝 Don't forget to edit .env with your Azure credentials$(NC)"

example: ## Run video generation example
	@echo "$(YELLOW)Running video generation example...$(NC)"
	python main.py example

docker-build: ## Build Docker image
	@echo "$(YELLOW)Building Docker image...$(NC)"
	docker build -t azure-sora-studio .
	@echo "$(GREEN)✅ Docker image built$(NC)"

docker-run: ## Run Docker container
	@echo "$(YELLOW)Running Docker container...$(NC)"
	docker run -p 8000:8000 -p 3000:3000 --env-file .env azure-sora-studio

# Development workflow shortcuts
quick-check: format lint ## Quick format and lint check
full-check: clean install format lint test ## Full quality check pipeline
