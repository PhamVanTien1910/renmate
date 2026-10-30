from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class MessageItem(BaseModel):
    role: str = Field(..., description="Role: 'user' or 'assistant'")
    content: str = Field(..., description="Message text content")

class ChatRequest(BaseModel):
    message: str = Field(..., description="The user's query or message")
    history: Optional[List[MessageItem]] = Field(default=[], description="Previous conversation messages for context")
    filters: Optional[Dict[str, Any]] = Field(default=None, description="Optional search filters (e.g. max_price, district)")

class RecommendedRoom(BaseModel):
    id: str
    title: str
    price: float
    formatted_price: str
    size_m2: Optional[float] = None
    address: Optional[str] = None
    district: Optional[str] = None
    city: Optional[str] = None
    amenities: Optional[str] = None
    image_url: Optional[str] = None
    url: str

class SourceItem(BaseModel):
    doc_id: str
    doc_type: str
    title: str
    score: float
    metadata: Dict[str, Any]

class ChatResponse(BaseModel):
    reply: str
    sources: List[SourceItem] = []
    recommended_rooms: List[RecommendedRoom] = []
    model_used: str

class IngestResponse(BaseModel):
    success: bool
    message: str
    total_documents: int
    rooms_count: int
