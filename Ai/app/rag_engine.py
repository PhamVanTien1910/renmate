import os
import json
import re
import unicodedata
from pathlib import Path
from typing import List, Dict, Any, Tuple, Optional
from dotenv import load_dotenv
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.config import settings
from app.ingestion import Document, ingest_all_documents, format_price
from app.schemas import RecommendedRoom, SourceItem

def strip_accents(text: str) -> str:
    """Normalize text and remove accents for fuzzy matching."""
    text = unicodedata.normalize('NFD', text)
    text = ''.join(c for c in text if unicodedata.category(c) != 'Mn')
    return text.lower()

# Universities and popular landmarks mapping to district & canonical name
LANDMARKS = [
    (["bach khoa", "bk", "dh bach khoa"], "Liên Chiểu", "ĐH Bách Khoa"),
    (["su pham", "dh su pham"], "Liên Chiểu", "ĐH Sư Phạm"),
    (["kinh te", "due", "dh kinh te"], "Ngũ Hành Sơn", "ĐH Kinh Tế"),
    (["ngoai ngu", "ufl", "dh ngoai ngu"], "Hải Châu", "ĐH Ngoại Ngữ"),
    (["duy tan", "dtu"], "Hải Châu", "ĐH Duy Tân"),
    (["lang dai hoc"], "Liên Chiểu", "Làng Đại Học"),
    (["my khe", "bai tam my khe", "bien"], "Sơn Trà", "Biển Mỹ Khê"),
    (["song han", "cau rong", "bach dang"], "Hải Châu", "Sông Hàn / Cầu Rồng"),
    (["an thuong", "chau thi vinh te"], "Ngũ Hành Sơn", "Khu An Thượng"),
    (["nguyen van linh"], "Hải Châu", "Đường Nguyễn Văn Linh"),
    (["vo van kiet"], "Sơn Trà", "Đường Võ Văn Kiệt"),
]

DISTRICTS = [
    ("hai chau", "Hải Châu"),
    ("son tra", "Sơn Trà"),
    ("ngu hanh son", "Ngũ Hành Sơn"),
    ("thanh khe", "Thanh Khê"),
    ("lien chieu", "Liên Chiểu"),
    ("cam le", "Cẩm Lệ"),
    ("hoa vang", "Hòa Vang")
]

AMENITIES_MAP = [
    (["dieu hoa", "may lanh", "inverter"], "Điều hòa Inverter"),
    (["may giat", "giat do"], "Máy giặt chung / riêng"),
    (["tu lanh"], "Tủ lạnh Inverter"),
    (["wifi", "internet", "mang"], "Wifi tốc độ cao"),
    (["ban cong", "view"], "Ban công view thoáng"),
    (["bep", "nau an", "nauan"], "Bếp nấu ăn riêng biệt"),
    (["thu cung", "cho", "meo", "pet"], "Cho phép nuôi thú cưng nhỏ"),
    (["thang may"], "Thang máy thẻ từ"),
    (["khoa van tay", "camera", "an ninh"], "Khóa vân tay & Camera 24/7"),
    (["nong lanh", "tam nong"], "Bình nóng lạnh"),
    (["cho de xe", "xe may", "bai xe"], "Chỗ để xe an ninh tầng trệt"),
    (["tu do", "24/24", "gio giac tu do"], "Giờ giấc tự do 24/24")
]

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
            print("[RAG Info] GEMINI_API_KEY not set yet. Running in Database Retrieval mode.")
            self.gemini_client = None

    def reload_index(self):
        """Ingest documents from PostgreSQL and build TF-IDF vector index."""
        self.documents = ingest_all_documents()
        if not self.documents:
            print("[RAG Warning] No documents found in database.")
            return

        corpus = [doc.content for doc in self.documents]
        self.vectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            sublinear_tf=True,
            min_df=1
        )
        self.tfidf_matrix = self.vectorizer.fit_transform(corpus)
        print(f"[RAG] Indexed {len(self.documents)} documents into vector space.")

    def _extract_intent_filters(self, query: str, city_hint: str = "Đà Nẵng") -> Dict[str, Any]:
        """Comprehensive rule-based intent and entity extractor from natural language query."""
        norm = strip_accents(query)
        filters: Dict[str, Any] = {
            "district": None,
            "city": city_hint,
            "landmark": None,
            "min_price": None,
            "max_price": None,
            "room_type": None,
            "occupants": None,
            "gender": None,
            "amenities": [],
            "keywords": [],
            "unknown_location": False,
            "summary": ""
        }

        # 1. District detection
        for norm_d, real_d in DISTRICTS:
            if norm_d in norm:
                filters["district"] = real_d
                break

        # 2. Landmark / University detection
        for keywords, dist, canonical in LANDMARKS:
            if any(kw in norm for kw in keywords):
                filters["landmark"] = canonical
                if not filters["district"]:
                    filters["district"] = dist
                break

        # Check for unknown / unsupported locations
        # E.g. "o hoang sa", "o hoa vang", "ha noi", "sai gon", "hcm", "quan 1"
        if not filters["district"] and not filters["landmark"]:
            if any(w in norm for w in ["hoang sa", "ha noi", "sai gon", "hcm", "quan 1", "binh thanh", "thu duc", "cau giay"]):
                filters["unknown_location"] = True

        # 3. Occupants detection
        occ_match = re.search(r'(?:phong|cho|o|sinh song|can)?\s*(\d+)\s*(?:nguoi|ban|nam|nu|slot|ng|khach)', norm)
        if occ_match:
            try:
                filters["occupants"] = int(occ_match.group(1))
            except Exception:
                pass
        else:
            if any(w in norm for w in ["o 1 minh", "mot minh", "phong don", "1 nguoi", "mot nguoi", "cho 1 ban", "rieng mot minh"]):
                filters["occupants"] = 1
            elif any(w in norm for w in ["2 nguoi", "hai nguoi", "phong doi", "2 ban", "hai ban", "o 2", "cho 2", "o chung 2"]):
                filters["occupants"] = 2
            elif any(w in norm for w in ["3 nguoi", "ba nguoi", "3 ban", "ba ban", "o 3", "cho 3"]):
                filters["occupants"] = 3
            elif any(w in norm for w in ["4 nguoi", "bon nguoi", "4 ban", "ba ban"]):
                filters["occupants"] = 4

        # 4. Gender restriction
        if any(w in norm for w in ["cho nu", "ban nu", "sinh vien nu", "con gai", "chi em"]):
            filters["gender"] = "FEMALE"
        elif any(w in norm for w in ["cho nam", "ban nam", "sinh vien nam", "con trai", "anh em"]):
            filters["gender"] = "MALE"

        # 5. Price filtering
        k_match = re.search(r'(?:duoi|<=|<|tam|khoang|toi da|khong qua)\s*(\d+(?:[.,]\d+)?)\s*(?:k|ngan)', norm)
        if k_match:
            try:
                num = float(k_match.group(1).replace(',', '.'))
                filters["max_price"] = num * 1_000
            except Exception:
                pass
        else:
            max_p_match = re.search(r'(?:duoi|<=|<|tam|khoang|toi da|khong qua)\s*(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)', norm)
            if max_p_match:
                try:
                    num = float(max_p_match.group(1).replace(',', '.'))
                    filters["max_price"] = num * 1_000_000
                except Exception:
                    pass
            else:
                alt_match = re.search(r'(\d+)\s*tr\s*(\d+)', norm)
                if alt_match:
                    try:
                        num = float(f"{alt_match.group(1)}.{alt_match.group(2)}")
                        filters["max_price"] = num * 1_000_000
                    except Exception:
                        pass

        min_k_match = re.search(r'(?:tren|>=|>|tu)\s*(\d+(?:[.,]\d+)?)\s*(?:k|ngan)', norm)
        if min_k_match:
            try:
                num = float(min_k_match.group(1).replace(',', '.'))
                filters["min_price"] = num * 1_000
            except Exception:
                pass
        else:
            min_p_match = re.search(r'(?:tren|>=|>|tu)\s*(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)', norm)
            if min_p_match:
                try:
                    num = float(min_p_match.group(1).replace(',', '.'))
                    filters["min_price"] = num * 1_000_000
                except Exception:
                    pass

        # 6. Room Type
        if any(w in norm for w in ["o ghep", "phong ghep", "ghep", "share"]):
            filters["room_type"] = "SHARED"
        elif any(w in norm for w in ["studio", "can ho", "chung cu mini", "chung cu"]):
            filters["room_type"] = "APARTMENT"
        elif any(w in norm for w in ["khep kin", "phong don", "phong rieng"]):
            filters["room_type"] = "SINGLE"
        elif any(w in norm for w in ["nguyen can", "nha nguyen can"]):
            filters["room_type"] = "WHOLE_HOUSE"

        # 7. Amenities
        matched_amenities = []
        for keywords, formal_name in AMENITIES_MAP:
            if any(kw in norm for kw in keywords) and formal_name not in matched_amenities:
                matched_amenities.append(formal_name)
        filters["amenities"] = matched_amenities

        # 8. Human summary string
        parts = []
        if filters["occupants"]:
            parts.append(f"cho {filters['occupants']} người")
        if filters["gender"] == "FEMALE":
            parts.append("dành cho Nữ")
        elif filters["gender"] == "MALE":
            parts.append("dành cho Nam")
        if filters["district"]:
            parts.append(f"khu vực {filters['district']}")
        if filters["landmark"]:
            parts.append(f"gần {filters['landmark']}")
        if filters["max_price"]:
            parts.append(f"ngân sách dưới {format_price(filters['max_price'])}")
        if filters["amenities"]:
            parts.append(f"có {', '.join(filters['amenities'][:2])}")
        filters["summary"] = " · ".join(parts) if parts else query

        return filters

    def _parse_search_intent_with_ai(self, query: str, city_hint: str = "Đà Nẵng") -> Dict[str, Any]:
        """Parse structured search intent from natural query."""
        if self.gemini_client:
            prompt = (
                f"Bạn là bộ trích xuất thông tin tìm phòng trọ tại {city_hint}.\n"
                f"Hãy phân tích câu tìm kiếm và CHỈ TRẢ VỀ JSON thuần (không có chữ thừa, không bọc markdown):\n"
                f'{{"district": null, "city": "{city_hint}", "min_price": null, "max_price": null, '
                f'"occupants": null, "gender": null, "room_type": null, "amenities": [], "summary": "Tóm tắt"}}\n\n'
                f'Câu tìm kiếm: "{query}"\n'
                f'JSON:'
            )
            try:
                resp = self.gemini_client.models.generate_content(
                    model=settings.GEMINI_MODEL,
                    contents=prompt
                )
                raw_text = resp.text.strip()
                if raw_text.startswith("```"):
                    raw_text = re.sub(r'^```(?:json)?\s*', '', raw_text)
                    raw_text = re.sub(r'\s*```$', '', raw_text)
                parsed = json.loads(raw_text)
                if isinstance(parsed, dict):
                    rule_fallback = self._extract_intent_filters(query, city_hint)
                    for k, v in rule_fallback.items():
                        if not parsed.get(k):
                            parsed[k] = v
                    return parsed
            except Exception:
                pass

        return self._extract_intent_filters(query, city_hint)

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
        occupants = filters.get("occupants")
        gender = filters.get("gender")

        scored_docs: List[Tuple[Document, float]] = []
        norm_query = strip_accents(query)

        for idx, doc in enumerate(self.documents):
            score = float(similarities[idx])
            meta = doc.metadata

            if doc.doc_type == "room":
                status = meta.get("status", "AVAILABLE")
                if status != "AVAILABLE":
                    continue

                room_occ = meta.get("max_occupants") or 1
                if occupants is not None and room_occ < occupants:
                    continue  # Strict: cannot fit requested occupants

                if target_district and meta.get("district"):
                    if target_district.lower() not in meta["district"].lower():
                        continue  # Strict: outside requested district

                room_price = float(meta.get("price") or 0)
                if max_price is not None and room_price > max_price * 1.15:
                    continue  # Strict: exceeds budget

                if min_price is not None and room_price < min_price * 0.85:
                    continue

                # Gender check
                room_title_norm = strip_accents(meta.get("title", ""))
                if gender == "FEMALE" and (" nam " in f" {room_title_norm} " or "cho nam" in room_title_norm):
                    continue
                elif gender == "MALE" and (" nu " in f" {room_title_norm} " or "cho nu" in room_title_norm):
                    continue

                # Add relevance boost
                if occupants is not None and room_occ == occupants:
                    score += 0.45
                if max_price is not None and room_price <= max_price:
                    score += 0.25

                # Amenities matching
                amenities_str = strip_accents(meta.get("amenities", ""))
                for a in ["dieu hoa", "may giat", "tu lanh", "wifi", "ban cong", "bep", "thu cung", "thang may", "cho de xe"]:
                    if a in norm_query and a in amenities_str:
                        score += 0.15

            elif doc.doc_type == "policy":
                if any(w in norm_query for w in ["dat coc", "coc", "tra tien", "vnpay", "vi", "huy", "hoan tien", "cho duyet"]):
                    score += 0.40

            elif doc.doc_type == "roommate":
                if any(w in norm_query for w in ["o ghep", "roommate", "ban cung phong", "ghep"]):
                    score += 0.40

            scored_docs.append((doc, score))

        scored_docs.sort(key=lambda x: x[1], reverse=True)
        return scored_docs[:top_k]

    def natural_language_search(self, query: str, limit: int = 6, city_hint: str = "Đà Nẵng") -> Dict[str, Any]:
        """
        AI Natural Language Search:
        1. Extract structured search intent.
        2. Strict filtering: exclude unavailable rooms, wrong occupants, wrong districts, or over budget.
        3. Match and score rooms accurately based on database data.
        4. If no rooms match, returns empty list so API returns proper 404 error (NO MOCK DATA).
        """
        if not self.gemini_client:
            self._init_gemini()

        # Step 1: Parse intent
        filters = self._parse_search_intent_with_ai(query, city_hint)
        target_district = filters.get("district")
        target_city = filters.get("city") or city_hint
        landmark = filters.get("landmark")
        min_p = filters.get("min_price")
        max_p = filters.get("max_price")
        occupants = filters.get("occupants")
        gender = filters.get("gender")
        target_room_type = filters.get("room_type")
        wanted_amenities = filters.get("amenities", [])
        summary_desc = filters.get("summary") or query

        # If user searched for an unknown/unsupported location (e.g. Hoàng Sa, Hà Nội), return empty
        if filters.get("unknown_location"):
            return {
                "success": True,
                "query": query,
                "ai_summary": "Hiện tại không tìm thấy phòng trọ nào khớp với tiêu chí tại khu vực này trong cơ sở dữ liệu.",
                "parsed_filters": filters,
                "rooms": [],
                "total": 0,
                "model_used": "RAG-Database-Retriever"
            }

        # Step 2: Vector similarity
        query_vec = None
        if self.vectorizer is not None and self.tfidf_matrix is not None:
            try:
                query_vec = self.vectorizer.transform([query])
                similarities = cosine_similarity(query_vec, self.tfidf_matrix)[0]
            except Exception:
                similarities = [0.0] * len(self.documents)
        else:
            similarities = [0.0] * len(self.documents)

        # Step 3: Score and rank candidate rooms with strict filtering
        scored_rooms = []
        for idx, doc in enumerate(self.documents):
            if doc.doc_type != "room":
                continue
            meta = doc.metadata
            room_id = meta.get("room_id")
            room_name = meta.get("title") or "Phòng trọ"
            room_district = meta.get("district", "") or ""
            room_city = meta.get("city", "") or "Đà Nẵng"
            price = float(meta.get("price") or 0)
            max_occ = meta.get("max_occupants") or 1
            status = meta.get("status") or "AVAILABLE"
            amenities_str = meta.get("amenities", "") or ""
            norm_amenities = strip_accents(amenities_str)
            norm_title = strip_accents(room_name)
            norm_content = strip_accents(doc.content)

            # Strict Filter 1: Only AVAILABLE rooms
            if status != "AVAILABLE":
                continue

            # Strict Filter 2: Sức chứa (max_occupants)
            if occupants is not None and max_occ < occupants:
                continue

            # Strict Filter 3: Khu vực / Quận huyện
            if target_district and target_district.lower() not in room_district.lower():
                # Allow only if landmark explicitly matches this room
                if not (landmark and (strip_accents(landmark) in norm_title or strip_accents(landmark) in norm_content)):
                    continue

            # Strict Filter 4: Mức giá (Max Price)
            if max_p is not None and price > max_p * 1.15:
                continue
            if min_p is not None and price < min_p * 0.85:
                continue

            # Strict Filter 5: Giới tính
            if gender == "FEMALE" and ("cho nam" in norm_title or "nam" in norm_title.split()):
                continue
            if gender == "MALE" and ("cho nu" in norm_title or "nu" in norm_title.split()):
                continue

            # Base score calculation
            sim_score = float(similarities[idx]) if idx < len(similarities) else 0.0
            score = 60.0 + min(20.0, sim_score * 50.0)

            reasons: List[str] = []

            # 1. Occupants matching bonus & reason
            if occupants is not None:
                if max_occ == occupants:
                    score += 20.0
                    reasons.append(f"Sức chứa {max_occ} người (đúng yêu cầu)")
                elif max_occ > occupants:
                    score += 10.0
                    reasons.append(f"Sức chứa {max_occ} người (rộng rãi)")

            # 2. Gender matching
            if gender == "FEMALE" and ("cho nu" in norm_title or "nu" in norm_title.split()):
                score += 10.0
                reasons.append("Phòng dành riêng cho Nữ")
            elif gender == "MALE" and ("cho nam" in norm_title or "nam" in norm_title.split()):
                score += 10.0
                reasons.append("Phòng dành riêng cho Nam")

            # 3. Landmark & District matching
            if landmark and (strip_accents(landmark) in norm_title or strip_accents(landmark) in norm_content):
                score += 20.0
                reasons.append(f"Gần {landmark}")
            elif target_district and target_district.lower() in room_district.lower():
                score += 15.0
                reasons.append(f"Khu vực {room_district}")

            # 4. Price matching
            if max_p is not None:
                if price <= max_p:
                    score += 15.0
                    diff = (max_p - price) / 1_000_000
                    if diff >= 0.5:
                        reasons.append(f"Giá {meta.get('formatted_price')} (tiết kiệm {diff:.1f}tr)")
                    else:
                        reasons.append(f"Giá {meta.get('formatted_price')} (trong ngân sách)")

            # 5. Amenities matching
            matched_amenities_list = []
            if wanted_amenities:
                for a in wanted_amenities:
                    norm_a = strip_accents(a)
                    if norm_a in norm_amenities or norm_a in norm_title or norm_a in norm_content:
                        score += 10.0
                        matched_amenities_list.append(a)
                if matched_amenities_list:
                    reasons.append(f"Có {', '.join(matched_amenities_list[:3])}")
            else:
                room_ams = [a.strip() for a in amenities_str.split(',') if a.strip()]
                highlighted_ams = [a for a in room_ams if any(k in a for k in ["Điều hòa", "Máy giặt", "Ban công", "Bếp", "Khóa vân tay"])]
                if highlighted_ams:
                    reasons.append(f"Có {highlighted_ams[0]}")

            # 6. Room type matching
            if target_room_type and meta.get("room_type"):
                if target_room_type.upper() in str(meta.get("room_type")).upper():
                    score += 10.0
                    reasons.append("Đúng loại phòng yêu cầu")

            final_match_score = int(max(65, min(98, round(score))))
            ai_reason = " · ".join(reasons) if reasons else f"Phòng trọ tại {room_district}, giá {meta.get('formatted_price')}"

            amenities_array = [a.strip() for a in amenities_str.split(',') if a.strip()] if amenities_str else []

            room_item = {
                "id": room_id,
                "rental_id": meta.get("rental_id"),
                "title": room_name,
                "room_name": room_name,
                "price": price,
                "formatted_price": meta.get("formatted_price", format_price(price)),
                "size_m2": meta.get("size_m2"),
                "max_occupants": max_occ,
                "address": meta.get("address"),
                "district": room_district,
                "city": room_city,
                "amenities": amenities_array,
                "image_url": meta.get("image_url"),
                "images": [meta.get("image_url")] if meta.get("image_url") else [],
                "match_score": final_match_score,
                "ai_reason": ai_reason,
                "url": meta.get("url", f"/room/{room_id}"),
                "_raw_score": score
            }
            scored_rooms.append(room_item)

        scored_rooms.sort(key=lambda r: r["_raw_score"], reverse=True)
        top_rooms = scored_rooms[:limit]
        for r in top_rooms:
            r.pop("_raw_score", None)

        model_used = settings.GEMINI_MODEL if self.gemini_client else "RAG-Database-Retriever"

        # Formulate human summary
        if top_rooms:
            summary_bits = []
            if occupants:
                summary_bits.append(f"cho {occupants} người")
            if target_district:
                summary_bits.append(f"tại {target_district}")
            if max_p:
                summary_bits.append(f"dưới {format_price(max_p)}")

            if summary_bits:
                ai_summary = f"RentMate AI đã tìm thấy {len(top_rooms)} phòng phù hợp nhất {' '.join(summary_bits)}."
            else:
                ai_summary = f"RentMate AI đã tìm thấy {len(top_rooms)} phòng phù hợp nhất với tiêu chí '{query}'."
        else:
            ai_summary = "Không tìm thấy phòng trọ nào khớp với tiêu chí tìm kiếm của bạn trong cơ sở dữ liệu."

        return {
            "success": True,
            "query": query,
            "ai_summary": ai_summary,
            "parsed_filters": {
                "district": target_district,
                "city": target_city,
                "min_price": min_p,
                "max_price": max_p,
                "room_type": target_room_type,
                "occupants": occupants,
                "gender": gender,
                "amenities": wanted_amenities,
                "keywords": filters.get("keywords", []),
                "summary": summary_desc
            },
            "rooms": top_rooms,
            "total": len(top_rooms),
            "model_used": model_used
        }

    def generate_response(self, query: str, history: List[Dict[str, str]] = None) -> Dict[str, Any]:
        """Execute RAG pipeline for conversational chat."""
        if not self.gemini_client:
            self._init_gemini()

        retrieved = self.search(query, top_k=5)
        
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

            if doc.doc_type == "room" and score > 0.35:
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

        system_instructions = (
            "Bạn là Trợ lý AI của nền tảng tìm phòng trọ và bạn ở ghép RentMate.\n"
            "NHIỆM VỤ:\n"
            "1. CHỈ dựa vào phần 'DỮ LIỆU THỰC TẾ TRONG DATABASE' dưới đây để trả lời câu hỏi của người dùng.\n"
            "2. TUYỆT ĐỐI KHÔNG tự bịa ra thông tin phòng trọ, địa chỉ, số điện thoại hay giá cả không có trong dữ liệu.\n"
            "3. Nếu không tìm thấy phòng trọ nào khớp với yêu cầu trong dữ liệu, hãy thông báo rõ ràng rằng không có phòng phù hợp trong cơ sở dữ liệu hiện tại, tuyệt đối không bịa đặt.\n"
            "4. Định dạng câu trả lời thân thiện, gạch đầu dòng các phòng phù hợp gồm: Tên phòng, Giá thuê, Diện tích, Sức chứa, Địa chỉ/Quận, Tiện ích, và chèn đường link: [Xem chi tiết phòng](/room/{room_id}).\n"
            "5. Luôn trả lời bằng tiếng Việt tự nhiên, lịch sự và chuyên nghiệp."
        )

        history_str = ""
        if history:
            history_lines = []
            for h in history[-4:]:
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

        if self.gemini_client:
            try:
                response = self.gemini_client.models.generate_content(
                    model=settings.GEMINI_MODEL,
                    contents=prompt
                )
                reply_text = response.text.strip()
            except Exception as e:
                err_str = str(e)
                if "RESOURCE_EXHAUSTED" in err_str or "429" in err_str:
                    raise RuntimeError("Hạn mức Gemini API Free Tier tạm thời hết lượt (429 Quota Exceeded). Vui lòng thử lại sau.")
                raise RuntimeError(f"Lỗi xử lý Gemini AI: {err_str}")
        else:
            raise RuntimeError("Dịch vụ AI chưa được cấu hình GEMINI_API_KEY hợp lệ.")

        return {
            "reply": reply_text,
            "sources": sources,
            "recommended_rooms": recommended_rooms[:3],
            "model_used": model_name
        }

rag_engine = RagEngine()
