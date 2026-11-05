from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from typing import Dict, Any

from app.config import settings
from app.rag_engine import rag_engine
from app.schemas import ChatRequest, ChatResponse, IngestResponse, NaturalSearchRequest, NaturalSearchResponse

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Reload RAG index
    print(f"[FastAPI Startup] Server running on {settings.HOST}:{settings.PORT}")
    try:
        rag_engine.reload_index()
    except Exception as e:
        print(f"[Startup Warning] Could not initialize index: {e}")
    yield
    print("[FastAPI Shutdown] Server stopped.")

app = FastAPI(
    title="RentMate AI Chatbot API",
    description="AI Assistant for RentMate using FastAPI, Google Gemini, and RAG over PostgreSQL dataset.",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:4173",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:4173",
        "*"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {
        "service": "RentMate AI Chatbot API",
        "status": "online",
        "gemini_model": settings.GEMINI_MODEL,
        "docs_url": "/docs"
    }

@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    return {
        "status": "healthy",
        "total_documents": len(rag_engine.documents),
        "rooms_indexed": len([d for d in rag_engine.documents if d.doc_type == "room"]),
        "roommates_indexed": len([d for d in rag_engine.documents if d.doc_type == "roommate"]),
        "gemini_configured": bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_api_key_here"),
        "gemini_model": settings.GEMINI_MODEL
    }

@app.post("/api/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest):
    """Receive user message, retrieve relevant context from database and respond using Gemini."""
    if not request.message or not request.message.strip():
        raise HTTPException(status_code=400, detail="Tin nhắn không được để trống")

    history_dicts = [h.model_dump() for h in request.history] if request.history else []
    try:
        result = rag_engine.generate_response(request.message, history=history_dicts)
        return ChatResponse(
            reply=result["reply"],
            sources=result["sources"],
            recommended_rooms=result["recommended_rooms"],
            model_used=result["model_used"]
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Chat Error]: {e}")
        raise HTTPException(status_code=500, detail=f"Lỗi AI: {str(e)}")

@app.post("/api/ingest", response_model=IngestResponse)
async def ingest_endpoint():
    """Trigger real-time re-indexing of all rooms, rentals and profiles from database."""
    try:
        rag_engine.reload_index()
        rooms_count = len([d for d in rag_engine.documents if d.doc_type == "room"])
        return IngestResponse(
            success=True,
            message="Đồng bộ dữ liệu từ Database vào RAG Vector Index thành công!",
            total_documents=len(rag_engine.documents),
            rooms_count=rooms_count
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Lỗi đồng bộ dữ liệu: {str(e)}")

@app.post("/api/search/natural-language", response_model=NaturalSearchResponse)
async def natural_language_search_endpoint(request: NaturalSearchRequest):
    """
    AI Natural Language Search endpoint for banner search bar.
    Extracts user intent (district, budget, amenities, room type) and retrieves matching rooms with AI reasoning.
    If no rooms match or error occurs, returns proper error code and message.
    """
    if not request.query or not request.query.strip():
        raise HTTPException(status_code=400, detail="Nội dung tìm kiếm không được để trống")

    try:
        result = rag_engine.natural_language_search(
            query=request.query.strip(),
            limit=request.limit or 6,
            city_hint=request.city_hint or "Đà Nẵng"
        )
        if not result.get("rooms"):
            raise HTTPException(
                status_code=404,
                detail="Không tìm thấy phòng trọ nào khớp với tiêu chí tìm kiếm của bạn trong cơ sở dữ liệu."
            )
        return NaturalSearchResponse(**result)
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Natural Search Error]: {e}")
        raise HTTPException(status_code=500, detail=f"Lỗi tìm kiếm AI: {str(e)}")
