import os
import re
import unicodedata
from pathlib import Path
from typing import List, Dict, Any, Tuple, Optional
from dotenv import load_dotenv
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.config import settings
from app.ingestion import Document, ingest_all_documents
from app.schemas import RecommendedRoom, SourceItem

def strip_accents(text: str) -> str:
    """Normalize text and remove accents for fuzzy matching."""
    text = unicodedata.normalize('NFD', text)
    text = ''.join(c for c in text if unicodedata.category(c) != 'Mn')
    return text.lower()

class RagEngine:
    def __init__(self):
        self.documents: List[Document] = []
        self.vectorizer: Optional[TfidfVectorizer] = None
        self.tfidf_matrix = None
        self.gemini_client = None
        self._init_gemini()
        self.reload_index()

    def _init_gemini(self):
        """Initialize Google Gemini client if API key is provided."""
        from pathlib import Path
        from dotenv import load_dotenv
        env_file = Path(__file__).resolve().parent.parent / ".env"
        if env_file.exists():
            load_dotenv(dotenv_path=env_file, override=True)

        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
        if api_key and api_key not in ["", "your_gemini_api_key_here"]:
            try:
                from google import genai
                self.gemini_client = genai.Client(api_key=api_key)
                self.model_name = model_name
                print(f"[RAG] Google Gemini initialized with model: {model_name}")
            except Exception as e:
                print(f"[RAG Warning] Failed to initialize Gemini client: {e}")
                self.gemini_client = None
        else:
            print("[RAG Info] GEMINI_API_KEY not set yet. Running in Retrieval & Fallback mode.")
            self.gemini_client = None

    def reload_index(self):
        """Ingest documents from PostgreSQL and build TF-IDF vector index."""
        self.documents = ingest_all_documents()
        if not self.documents:
            print("[RAG Warning] No documents found in database.")
            return

        corpus = [doc.content for doc in self.documents]
        # Use unigrams and bigrams with sublinear TF scaling
        self.vectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            sublinear_tf=True,
            min_df=1
        )
        self.tfidf_matrix = self.vectorizer.fit_transform(corpus)
        print(f"[RAG] Indexed {len(self.documents)} documents into vector space.")

    def _extract_intent_filters(self, query: str) -> Dict[str, Any]:
        """Extract user filters such as price, district, amenities from natural language query."""
        filters = {}
        norm_query = strip_accents(query)

        # Detect district
        districts = [
            ("hai chau", "Hải Châu"),
            ("son tra", "Sơn Trà"),
            ("ngu hanh son", "Ngũ Hành Sơn"),
            ("thanh khe", "Thanh Khê"),
            ("lien chieu", "Liên Chiểu"),
            ("cam le", "Cẩm Lệ"),
            ("hoa vang", "Hòa Vang")
        ]
        for norm_d, real_d in districts:
            if norm_d in norm_query:
                filters["district"] = real_d
                break

        # Detect max price (e.g. "dưới 3 triệu", "< 2.5tr", "tối đa 4tr")
        price_patterns = [
            r'(?:duoi|<=|<|tam|khoang|toi da|khong qua)\s*(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)',
            r'(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)\s*(?:do lai|tro xuong|do ve)'
        ]
        for pat in price_patterns:
            m = re.search(pat, norm_query)
            if m:
                try:
                    num = float(m.group(1).replace(',', '.'))
                    filters["max_price"] = num * 1_000_000
                    break
                except Exception:
                    pass

        # Detect min price (e.g. "tren 3 triệu", "> 2tr")
        min_price_match = re.search(r'(?:tren|>=|>|tu)\s*(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)', norm_query)
        if min_price_match:
            try:
                num = float(min_price_match.group(1).replace(',', '.'))
                filters["min_price"] = num * 1_000_000
            except Exception:
                pass

        return filters

    def search(self, query: str, top_k: int = 5) -> List[Tuple[Document, float]]:
        """Retrieve most relevant documents using Vector Cosine Similarity and Intent Boosting."""
        if not self.documents or self.vectorizer is None or self.tfidf_matrix is None:
            return []

        query_vec = self.vectorizer.transform([query])
        similarities = cosine_similarity(query_vec, self.tfidf_matrix)[0]

        filters = self._extract_intent_filters(query)
        target_district = filters.get("district")
        max_price = filters.get("max_price")
        min_price = filters.get("min_price")

        scored_docs: List[Tuple[Document, float]] = []
        norm_query = strip_accents(query)

        for idx, doc in enumerate(self.documents):
            score = float(similarities[idx])
            meta = doc.metadata

            if doc.doc_type == "room":
                # District matching boost
                if target_district and meta.get("district"):
                    if target_district.lower() in meta["district"].lower():
                        score += 0.35
                    else:
                        score -= 0.15

                # Price filter matching boost
                room_price = float(meta.get("price") or 0)
                if max_price is not None:
                    if room_price <= max_price:
                        score += 0.25
                    else:
                        score -= 0.30  # Demote over-budget rooms

                if min_price is not None:
                    if room_price >= min_price:
                        score += 0.10

                # Keyword bonus for amenities mentioned
                amenities_str = strip_accents(meta.get("amenities", ""))
                common_amenities = ["dieu hoa", "may giat", "tu lanh", "wifi", "ban cong", "bep", "thu cung", "thang may", "cho de xe"]
                for a in common_amenities:
                    if a in norm_query and a in amenities_str:
                        score += 0.15

            elif doc.doc_type == "policy":
                # Boost policy if user asks about deposit / procedures
                if any(w in norm_query for w in ["dat coc", "coc", "tra tien", "vnpay", "vi", "huy", "hoan tien", "chờ duyệt"]):
                    score += 0.25

            elif doc.doc_type == "roommate":
                if any(w in norm_query for w in ["o ghep", "roommate", "ban cung phong", "ghep"]):
                    score += 0.35

            scored_docs.append((doc, score))

        # Sort descending by score
        scored_docs.sort(key=lambda x: x[1], reverse=True)
        return scored_docs[:top_k]

    def generate_response(self, query: str, history: List[Dict[str, str]] = None) -> Dict[str, Any]:
        """Execute RAG pipeline: Retrieve relevant context and generate answer via Gemini."""
        if not self.gemini_client:
            self._init_gemini()

        retrieved = self.search(query, top_k=5)
        
        # Format context from retrieved documents
        context_chunks = []
        sources: List[SourceItem] = []
        recommended_rooms: List[RecommendedRoom] = []
        seen_room_ids = set()

        for doc, score in retrieved:
            context_chunks.append(f"--- [Tài liệu: {doc.title} (Loại: {doc.doc_type})] ---\n{doc.content}\n")
            sources.append(SourceItem(
                doc_id=doc.doc_id,
                doc_type=doc.doc_type,
                title=doc.title,
                score=round(score, 4),
                metadata=doc.metadata
            ))

            # Collect unique rooms for frontend preview cards (only if relevant score > 0.01)
            if doc.doc_type == "room" and score > 0.01:
                r_id = doc.metadata.get("room_id")
                if r_id and r_id not in seen_room_ids:
                    seen_room_ids.add(r_id)
                    recommended_rooms.append(RecommendedRoom(
                        id=r_id,
                        title=doc.metadata.get("title", "Phòng trọ"),
                        price=doc.metadata.get("price", 0),
                        formatted_price=doc.metadata.get("formatted_price", "0 ₫"),
                        size_m2=doc.metadata.get("size_m2"),
                        address=doc.metadata.get("address"),
                        district=doc.metadata.get("district"),
                        city=doc.metadata.get("city"),
                        amenities=doc.metadata.get("amenities"),
                        image_url=doc.metadata.get("image_url"),
                        url=doc.metadata.get("url", f"/room/{r_id}")
                    ))

        factual_context = "\n".join(context_chunks)

        # Build prompt for Gemini
        system_instructions = (
            "Bạn là Trợ lý AI của nền tảng tìm phòng trọ và bạn ở ghép RentMate.\n"
            "NHIỆM VỤ:\n"
            "1. CHỈ dựa vào phần 'DỮ LIỆU THỰC TẾ TRONG DATABASE' dưới đây để trả lời câu hỏi của người dùng.\n"
            "2. TUYỆT ĐỐI KHÔNG tự bịa ra thông tin phòng trọ, địa chỉ, số điện thoại hay giá cả không có trong dữ liệu được cung cấp.\n"
            "3. Nếu không tìm thấy phòng phù hợp hoặc thông tin không có trong tài liệu, hãy thông báo rõ ràng và lịch sự, đồng thời đưa ra các phòng gần đúng nhất trong dữ liệu.\n"
            "4. Định dạng câu trả lời thân thiện, rõ ràng, gạch đầu dòng các phòng phù hợp gồm: Tên phòng, Giá thuê, Diện tích, Địa chỉ/Quận, Tiện ích nổi bật, và chèn đường link dạng Markdown: [Xem chi tiết phòng](/room/{room_id}).\n"
            "5. Luôn trả lời bằng tiếng Việt tự nhiên, nhiệt tình và chuyên nghiệp."
        )

        history_str = ""
        if history:
            history_lines = []
            for h in history[-4:]:  # Keep recent context
                role = "Người dùng" if h.get("role") == "user" else "Trợ lý AI"
                history_lines.append(f"{role}: {h.get('content', '')}")
            history_str = "LỊCH SỬ HỘI THOẠI GẦN ĐÂY:\n" + "\n".join(history_lines) + "\n\n"

        prompt = (
            f"{system_instructions}\n\n"
            f"{history_str}"
            f"DỮ LIỆU THỰC TẾ TRONG DATABASE RENTMATE:\n"
            f"{factual_context}\n\n"
            f"CÂU HỎI CỦA NGƯỜI DÙNG: {query}\n\n"
            f"TRẢ LỜI CỦA BẠN:"
        )

        reply_text = ""
        model_name = settings.GEMINI_MODEL

        # Call Gemini if client is ready
        if self.gemini_client:
            try:
                response = self.gemini_client.models.generate_content(
                    model=settings.GEMINI_MODEL,
                    contents=prompt
                )
                reply_text = response.text.strip()
            except Exception as e:
                print(f"[Gemini Error]: {e}")
                reply_text = self._fallback_answer(query, retrieved, recommended_rooms)
                model_name = "RAG-Rule-Fallback"
        else:
            reply_text = self._fallback_answer(query, retrieved, recommended_rooms)
            model_name = "RAG-Database-Retriever"

        return {
            "reply": reply_text,
            "sources": sources,
            "recommended_rooms": recommended_rooms[:3],  # Top 3 recommended room cards
            "model_used": model_name
        }

    def _fallback_answer(self, query: str, retrieved: List[Tuple[Document, float]], rooms: List[RecommendedRoom]) -> str:
        """Deterministic factual fallback when Gemini API key is not active."""
        norm = strip_accents(query)

        # 1. Greetings & introduction
        if any(w in norm for w in ["xin chao", "chao ban", "chao", "hello", "hi", "ban la ai", "la ai", "gioi thieu", "giup gi", "tu van"]):
            return (
                "Chào bạn! Tôi là Trợ lý AI của nền tảng thuê phòng & tìm bạn ở ghép RentMate.\n\n"
                "Tôi có thể hỗ trợ bạn:\n"
                "- 🏠 **Tìm phòng trọ:** Theo quận huyện (Ngũ Hành Sơn, Cẩm Lệ, Hải Châu...), mức giá, diện tích và tiện ích.\n"
                "- 👥 **Tìm bạn ở ghép:** Kết nối hồ sơ người dùng tương thích về phong cách sống.\n"
                "- 📋 **Quy trình & Đặt cọc:** Hướng dẫn quy trình đặt cọc giữ phòng an toàn và minh bạch.\n\n"
                "Bạn đang cần tìm phòng ở khu vực nào hoặc cần hỗ trợ gì cứ nhắn cho tôi nhé!"
            )

        # 2. General list of rooms if user just asks "co phong nao", "danh sach phong"
        if not rooms and any(w in norm for w in ["phong nao", "danh sach", "co phong", "tim phong", "tat ca phong", "cac phong", "phong tro"]):
            available_rooms = [d for d in self.documents if d.doc_type == "room"]
            if available_rooms:
                lines = ["Dưới đây là một số phòng trọ nổi bật đang có sẵn trên RentMate:\n"]
                for idx, d in enumerate(available_rooms[:3], 1):
                    m = d.metadata
                    lines.append(
                        f"{idx}. **{m.get('title')}**\n"
                        f"   - **Giá thuê:** {m.get('formatted_price')}/tháng\n"
                        f"   - **Khu vực:** {m.get('district')}, {m.get('city')}\n"
                        f"   - 🔗 [Xem chi tiết phòng](/room/{m.get('room_id')})\n"
                    )
                lines.append("Bạn hãy cho tôi biết khu vực hoặc mức giá mong muốn để tôi lọc chính xác hơn nhé!")
                return "\n".join(lines)

        top_doc, top_score = retrieved[0] if retrieved else (None, 0)
        if top_doc and top_doc.doc_type == "policy" and top_score > 0.01:
            return (
                f"**Thông tin chính sách & hướng dẫn RentMate:**\n\n"
                f"{top_doc.content}\n\n"
                "Nếu bạn cần thêm hỗ trợ về quy trình thuê phòng hoặc thủ tục đặt cọc, đừng ngần ngại hỏi tôi nhé!"
            )

        if top_doc and top_doc.doc_type == "roommate" and top_score > 0.01:
            return (
                f"**Hồ sơ người tìm ở ghép phù hợp trên RentMate:**\n\n"
                f"{top_doc.content}\n\n"
                "Bạn có thể nhắn tin trao đổi trực tiếp trên ứng dụng RentMate để kết nối nhé!"
            )

        if rooms:
            lines = [
                f"Dựa trên dữ liệu thực tế trong hệ thống RentMate, tôi đã tìm thấy {len(rooms[:3])} phòng phù hợp với yêu cầu của bạn:\n"
            ]
            for idx, r in enumerate(rooms[:3], 1):
                lines.append(
                    f"{idx}. **{r.title}**\n"
                    f"   - **Giá thuê:** {r.formatted_price}/tháng\n"
                    f"   - **Diện tích:** {r.size_m2} m²\n"
                    f"   - **Địa chỉ:** {r.address}, {r.district}, {r.city}\n"
                    f"   - **Tiện ích:** {r.amenities}\n"
                    f"   - 🔗 [Xem chi tiết phòng]({r.url})\n"
                )
            lines.append("Bạn có thể bấm vào liên kết trên để xem hình ảnh và đặt cọc giữ phòng trực tiếp!")
            return "\n".join(lines)

        if not retrieved or (top_score <= 0.001 and not rooms):
            return "Chào bạn! Hiện tại hệ thống chưa tìm thấy phòng trọ hoặc thông tin nào khớp với tiêu chí của bạn trong cơ sở dữ liệu. Bạn vui lòng thử tìm với khu vực lân cận hoặc mức giá khác nhé!"

        return (
            "Dựa trên cơ sở dữ liệu hiện tại:\n\n" +
            (top_doc.content if top_doc else "")
        )

# Global singleton RAG engine instance
rag_engine = RagEngine()
