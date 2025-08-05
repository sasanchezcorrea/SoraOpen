"""
Azure Sora Studio Configuration
Secure configuration management following Azure best practices.
"""

import os
from typing import Optional
from dataclasses import dataclass
from pathlib import Path

from azure.identity import DefaultAzureCredential, ManagedIdentityCredential
from azure.keyvault.secrets import SecretClient
from dotenv import load_dotenv

# Load environment variables
load_dotenv()


@dataclass
class AzureConfig:
    """Azure-specific configuration."""
    # Azure Sora API Configuration
    sora_endpoint: str
    sora_api_key: Optional[str] = None
    sora_region: str = "eastus"
    
    # Azure Key Vault (for production)
    key_vault_url: Optional[str] = None
    use_managed_identity: bool = False
    
    # Azure Authentication
    tenant_id: Optional[str] = None
    client_id: Optional[str] = None
    
    def __post_init__(self):
        """Validate configuration after initialization."""
        if not self.sora_endpoint:
            raise ValueError("Azure Sora endpoint is required")
        
        if not self.sora_endpoint.startswith('https://'):
            raise ValueError("Azure Sora endpoint must use HTTPS")


@dataclass
class SecurityConfig:
    """Security configuration following Azure best practices."""
    secret_key: str
    cors_origins: list[str]
    enable_https_only: bool = True
    max_request_size: int = 50 * 1024 * 1024  # 50MB
    rate_limit_requests: int = 100
    rate_limit_window: int = 3600  # 1 hour
    
    def __post_init__(self):
        """Validate security configuration."""
        if len(self.secret_key) < 32:
            raise ValueError("Secret key must be at least 32 characters long")


@dataclass
class PerformanceConfig:
    """Performance and reliability configuration."""
    request_timeout: int = 30
    max_concurrent_requests: int = 10
    max_retries: int = 3
    retry_delay: int = 1
    connection_pool_size: int = 10
    keepalive_connections: int = 5
    
    # Circuit breaker settings
    circuit_breaker_failure_threshold: int = 5
    circuit_breaker_recovery_timeout: int = 60


@dataclass
class ApplicationConfig:
    """Main application configuration."""
    environment: str = "development"
    debug: bool = False
    backend_port: int = 8000
    frontend_port: int = 3000
    log_level: str = "INFO"
    log_format: str = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    
    # Feature flags
    enable_file_upload: bool = True
    enable_batch_processing: bool = False
    enable_metrics: bool = True
    
    # Storage
    upload_dir: Path = Path("./uploads")
    
    def __post_init__(self):
        """Ensure upload directory exists."""
        self.upload_dir.mkdir(exist_ok=True)
        
        if self.environment not in ["development", "staging", "production"]:
            raise ValueError("Environment must be one of: development, staging, production")


class ConfigManager:
    """
    Configuration manager implementing Azure security best practices.
    
    Features:
    - Azure Key Vault integration for production secrets
    - Managed Identity support
    - Environment-based configuration
    - Secure credential handling
    """
    
    def __init__(self):
        """Initialize configuration manager."""
        self._azure_config: Optional[AzureConfig] = None
        self._security_config: Optional[SecurityConfig] = None
        self._performance_config: Optional[PerformanceConfig] = None
        self._app_config: Optional[ApplicationConfig] = None
        self._credential: Optional[DefaultAzureCredential] = None
        self._key_vault_client: Optional[SecretClient] = None
        
        self._load_configurations()
    
    def _get_azure_credential(self) -> DefaultAzureCredential:
        """Get Azure credential using best practices."""
        if not self._credential:
            if self.azure.use_managed_identity:
                # Use Managed Identity in production (Azure-hosted)
                self._credential = ManagedIdentityCredential()
            else:
                # Use DefaultAzureCredential (supports multiple auth methods)
                self._credential = DefaultAzureCredential()
        
        return self._credential
    
    def _get_key_vault_client(self) -> Optional[SecretClient]:
        """Get Key Vault client if configured."""
        if self.azure.key_vault_url and not self._key_vault_client:
            credential = self._get_azure_credential()
            self._key_vault_client = SecretClient(
                vault_url=self.azure.key_vault_url,
                credential=credential
            )
        
        return self._key_vault_client
    
    def _get_secret(self, secret_name: str, env_var_name: str) -> str:
        """
        Get secret from Key Vault or environment variable.
        
        Priority:
        1. Azure Key Vault (production)
        2. Environment variable (development/staging)
        """
        # Try Key Vault first (production)
        if self.azure.key_vault_url:
            try:
                client = self._get_key_vault_client()
                if client:
                    secret = client.get_secret(secret_name)
                    return secret.value
            except Exception as e:
                # Log error but continue with env var fallback
                print(f"Warning: Could not retrieve secret from Key Vault: {e}")
        
        # Fallback to environment variable
        value = os.getenv(env_var_name)
        if not value:
            raise ValueError(f"Secret '{secret_name}' not found in Key Vault or environment variable '{env_var_name}'")
        
        return value
    
    def _load_configurations(self) -> None:
        """Load all configuration sections."""
        # Azure Configuration
        self._azure_config = AzureConfig(
            sora_endpoint=os.getenv("AZURE_SORA_ENDPOINT", ""),
            sora_region=os.getenv("AZURE_SORA_REGION", "eastus"),
            key_vault_url=os.getenv("AZURE_KEY_VAULT_URL"),
            use_managed_identity=os.getenv("USE_MANAGED_IDENTITY", "false").lower() == "true",
            tenant_id=os.getenv("AZURE_TENANT_ID"),
            client_id=os.getenv("AZURE_CLIENT_ID")
        )
        
        # Get API key securely
        try:
            self._azure_config.sora_api_key = self._get_secret(
                "azure-sora-api-key", 
                "AZURE_SORA_API_KEY"
            )
        except ValueError:
            # Allow missing API key for development
            if self._azure_config.sora_endpoint:
                print("Warning: Azure Sora API key not configured")
        
        # Security Configuration
        cors_origins_str = os.getenv("CORS_ORIGINS", "http://localhost:3000")
        cors_origins = [origin.strip() for origin in cors_origins_str.split(",")]
        
        secret_key = self._get_secret("app-secret-key", "SECRET_KEY")
        
        self._security_config = SecurityConfig(
            secret_key=secret_key,
            cors_origins=cors_origins,
            enable_https_only=os.getenv("ENABLE_HTTPS_ONLY", "true").lower() == "true",
            max_request_size=int(os.getenv("MAX_REQUEST_SIZE", str(50 * 1024 * 1024))),
            rate_limit_requests=int(os.getenv("RATE_LIMIT_REQUESTS", "100")),
            rate_limit_window=int(os.getenv("RATE_LIMIT_WINDOW", "3600"))
        )
        
        # Performance Configuration
        self._performance_config = PerformanceConfig(
            request_timeout=int(os.getenv("REQUEST_TIMEOUT", "30")),
            max_concurrent_requests=int(os.getenv("MAX_CONCURRENT_REQUESTS", "10")),
            max_retries=int(os.getenv("MAX_RETRIES", "3")),
            retry_delay=int(os.getenv("RETRY_DELAY", "1")),
            connection_pool_size=int(os.getenv("CONNECTION_POOL_SIZE", "10")),
            keepalive_connections=int(os.getenv("KEEPALIVE_CONNECTIONS", "5")),
            circuit_breaker_failure_threshold=int(os.getenv("CIRCUIT_BREAKER_FAILURE_THRESHOLD", "5")),
            circuit_breaker_recovery_timeout=int(os.getenv("CIRCUIT_BREAKER_RECOVERY_TIMEOUT", "60"))
        )
        
        # Application Configuration
        upload_dir = Path(os.getenv("UPLOAD_DIR", "./uploads"))
        
        self._app_config = ApplicationConfig(
            environment=os.getenv("ENVIRONMENT", "development"),
            debug=os.getenv("DEBUG", "false").lower() == "true",
            backend_port=int(os.getenv("BACKEND_PORT", "8000")),
            frontend_port=int(os.getenv("FRONTEND_PORT", "3000")),
            log_level=os.getenv("LOG_LEVEL", "INFO"),
            log_format=os.getenv("LOG_FORMAT", "%(asctime)s - %(name)s - %(levelname)s - %(message)s"),
            enable_file_upload=os.getenv("ENABLE_FILE_UPLOAD", "true").lower() == "true",
            enable_batch_processing=os.getenv("ENABLE_BATCH_PROCESSING", "false").lower() == "true",
            enable_metrics=os.getenv("ENABLE_METRICS", "true").lower() == "true",
            upload_dir=upload_dir
        )
    
    @property
    def azure(self) -> AzureConfig:
        """Get Azure configuration."""
        return self._azure_config
    
    @property
    def security(self) -> SecurityConfig:
        """Get security configuration."""
        return self._security_config
    
    @property
    def performance(self) -> PerformanceConfig:
        """Get performance configuration."""
        return self._performance_config
    
    @property
    def app(self) -> ApplicationConfig:
        """Get application configuration."""
        return self._app_config
    
    def is_production(self) -> bool:
        """Check if running in production environment."""
        return self.app.environment == "production"
    
    def is_development(self) -> bool:
        """Check if running in development environment."""
        return self.app.environment == "development"


# Global configuration instance
config = ConfigManager()
