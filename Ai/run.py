import sys
sys.stdout.reconfigure(encoding='utf-8')
import uvicorn
from app.config import settings

if __name__ == "__main__":
    print(f"Starting RentMate AI Chatbot on {settings.HOST}:{settings.PORT}...")
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
