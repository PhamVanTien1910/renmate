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


# ── AI Natural Language Search Schemas ──────────────────────────────────────────
class NaturalSearchRequest(BaseModel):
    query: str = Field(..., description="Natural language search query (e.g. 'Tìm phòng dưới 3 triệu ở Ngũ Hành Sơn có điều hòa')")
    limit: Optional[int] = Field(default=6, description="Max number of rooms to return")
    city_hint: Optional[str] = Field(default="Đà Nẵng", description="Default city if not specified")

class ParsedSearchFilters(BaseModel):
    district: Optional[str] = None
    city: Optional[str] = None
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    room_type: Optional[str] = None
    occupants: Optional[int] = None
    gender: Optional[str] = None
    amenities: List[str] = []
    keywords: List[str] = []
    summary: str = ""

class AiSearchRoomItem(BaseModel):
    id: str
    rental_id: Optional[str] = None
    title: str
    room_name: Optional[str] = None
    price: float
    formatted_price: str
    size_m2: Optional[float] = None
    max_occupants: Optional[int] = None
    address: Optional[str] = None
    district: Optional[str] = None
    city: Optional[str] = None
    amenities: List[str] = []
    image_url: Optional[str] = None
    images: List[str] = []
    match_score: int = 90
    ai_reason: str = ""
    url: str

class NaturalSearchResponse(BaseModel):
    success: bool = True
    query: str
    ai_summary: str
    parsed_filters: ParsedSearchFilters
    rooms: List[AiSearchRoomItem] = []
    total: int = 0
    model_used: str
