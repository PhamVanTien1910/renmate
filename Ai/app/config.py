import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env from Ai directory
ai_dir = Path(__file__).resolve().parent.parent
env_path = ai_dir / ".env"
if env_path.exists():
    load_dotenv(dotenv_path=env_path)
else:
    load_dotenv()

class Settings:
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
    
    # DB settings
    DB_HOST: str = os.getenv("DB_HOST", "aws-0-ap-southeast-1.pooler.supabase.com")
    DB_PORT: int = int(os.getenv("DB_PORT", "5432"))
    DB_NAME: str = os.getenv("DB_NAME", "postgres")
    DB_USER: str = os.getenv("DB_USER", "postgres.gzxfkbbcvyalrzwuqoqm")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "renmatepblpfiev")
    DB_SSLMODE: str = os.getenv("DB_SSLMODE", "require")
    
    # Server settings
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")

settings = Settings()
