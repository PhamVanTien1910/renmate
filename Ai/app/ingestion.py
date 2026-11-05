from typing import List, Dict, Any
from app.db import fetch_rooms_data, fetch_roommates_data

class Document:
    def __init__(self, doc_id: str, doc_type: str, title: str, content: str, metadata: Dict[str, Any]):
        self.doc_id = doc_id
        self.doc_type = doc_type
        self.title = title
        self.content = content
        self.metadata = metadata

    def to_dict(self) -> Dict[str, Any]:
        return {
            "doc_id": self.doc_id,
            "doc_type": self.doc_type,
            "title": self.title,
            "content": self.content,
            "metadata": self.metadata
        }

def format_price(amount: float) -> str:
    try:
        val = float(amount)
        if val >= 1_000_000:
            millions = val / 1_000_000
            if millions.is_integer():
                return f"{int(millions)} triệu VNĐ"
            return f"{millions:.1f} triệu VNĐ"
        return f"{val:,.0f} VNĐ"
    except Exception:
        return f"{amount} VNĐ"

def ingest_rooms() -> List[Document]:
    """Ingest rooms from PostgreSQL into RAG documents."""
    raw_rooms = fetch_rooms_data()
    docs = []
    for r in raw_rooms:
        room_id = str(r.get("room_id"))
        room_name = r.get("room_name") or r.get("room_title") or "Phòng trọ"
        rental_title = r.get("rental_title") or ""
        price = float(r.get("price") or 0)
        formatted_p = format_price(price)
        size_m2 = r.get("size_m2") or 0
        max_occupants = r.get("max_occupants") or 1
        address = r.get("address") or ""
        district = r.get("district") or ""
        city = r.get("city") or "Đà Nẵng"
        amenities = r.get("amenities") or "Chưa cập nhật"
        desc = r.get("room_description") or r.get("rental_description") or ""
        landlord = r.get("landlord_name") or "Chủ nhà"
        phone = r.get("landlord_phone") or ""
        status = r.get("room_status") or "AVAILABLE"
        image_url = r.get("image_url") or ""

        # Comprehensive text description for semantic search and LLM context
        text_lines = [
            f"Phòng trọ: {room_name}",
            f"Mã phòng ID: {room_id}",
            f"Thuộc khu nhà trọ: {rental_title}",
            f"Giá thuê: {price:,.0f} VNĐ/tháng ({formatted_p})",
            f"Diện tích: {size_m2} m2",
            f"Số người ở tối đa: {max_occupants} người",
            f"Địa chỉ: {address}, {district}, {city}",
            f"Quận/Huyện: {district}",
            f"Thành phố: {city}",
            f"Tiện ích đi kèm: {amenities}",
            f"Trạng thái phòng: {status} (Khả dụng: {'Có thể thuê ngay' if status in ['AVAILABLE', 'nearly_available'] else 'Đã có người ở hoặc bảo trì'})",
            f"Chủ trọ liên hệ: {landlord} - SĐT: {phone}",
            f"Mô tả chi tiết: {desc}",
            f"Đường dẫn xem phòng: /room/{room_id}"
        ]
        content = "\n".join(text_lines)

        metadata = {
            "room_id": room_id,
            "rental_id": str(r.get("rental_id")) if r.get("rental_id") else None,
            "room_type": r.get("room_type"),
            "title": room_name,
            "rental_title": rental_title,
            "price": price,
            "formatted_price": formatted_p,
            "size_m2": size_m2,
            "max_occupants": max_occupants,
            "address": address,
            "district": district,
            "city": city,
            "amenities": amenities,
            "image_url": image_url,
            "status": status,
            "url": f"/room/{room_id}"
        }

        docs.append(Document(
            doc_id=f"room_{room_id}",
            doc_type="room",
            title=room_name,
            content=content,
            metadata=metadata
        ))
    return docs

def ingest_roommates() -> List[Document]:
    """Ingest roommate profiles into RAG documents."""
    raw_roommates = fetch_roommates_data()
    docs = []
    for rm in raw_roommates:
        user_id = str(rm.get("user_id"))
        name = rm.get("full_name") or "Người dùng RentMate"
        gender = rm.get("gender") or "Không rõ"
        b_min = rm.get("budget_min") or 0
        b_max = rm.get("budget_max") or 0
        districts = rm.get("preferred_districts") or "Đà Nẵng"
        job = rm.get("occupation_type") or "Sinh viên / Đi làm"
        clean = rm.get("cleanliness") or "Sạch sẽ"
        sleep = rm.get("sleep_schedule") or "Bình thường"
        smoke = "Có hút thuốc" if rm.get("smoking") else "Không hút thuốc"
        pets = "Có nuôi thú cưng" if rm.get("pets_allowed") else "Không thú cưng"

        text_lines = [
            f"Ứng viên tìm bạn ở ghép: {name}",
            f"Giới tính: {gender}",
            f"Nghề nghiệp: {job}",
            f"Ngân sách dự kiến: {b_min:,.0f} - {b_max:,.0f} VNĐ/tháng",
            f"Khu vực ưu tiên: {districts}",
            f"Thói quen sinh hoạt: {smoke}, {pets}, Mức độ sạch sẽ: {clean}, Giờ giấc sinh hoạt: {sleep}",
            f"Liên hệ: {rm.get('phone', '')} | {rm.get('email', '')}"
        ]
        content = "\n".join(text_lines)

        docs.append(Document(
            doc_id=f"roommate_{user_id}",
            doc_type="roommate",
            title=f"Tìm ở ghép - {name}",
            content=content,
            metadata={
                "user_id": user_id,
                "name": name,
                "gender": gender,
                "budget_min": b_min,
                "budget_max": b_max,
                "districts": districts
            }
        ))
    return docs

def ingest_platform_policies() -> List[Document]:
    """Ingest RentMate platform policies and booking FAQs."""
    policies = [
        {
            "id": "policy_deposit",
            "title": "Chính sách đặt cọc giữ phòng và thanh toán",
            "content": (
                "Quy trình đặt cọc phòng trên RentMate:\n"
                "1. Người thuê đăng nhập bằng tài khoản vai trò Người thuê (TENANT).\n"
                "2. Chọn phòng còn trống (AVAILABLE) và nhấn nút 'Đặt cọc ngay' trên trang chi tiết phòng.\n"
                "3. Có thể chọn mức đặt cọc: 0.5 tháng, 1 tháng, 2 tháng hoặc nhập số tiền tùy chọn.\n"
                "4. Hai phương thức thanh toán an toàn hỗ trợ:\n"
                "   - Thanh toán bằng Số dư Ví RentMate: Tiền trừ trực tiếp trong ví người thuê ngay lập tức.\n"
                "   - Thanh toán qua cổng VNPay Sandbox: Quét mã QR qua ứng dụng ngân hàng hoặc ví VNPAY.\n"
                "5. Sau khi thanh toán, đơn cọc sẽ ở trạng thái 'Chờ chủ trọ duyệt'. Khi chủ trọ vào duyệt, hợp đồng thuê phòng được kích hoạt."
            )
        },
        {
            "id": "policy_view_deposits",
            "title": "Cách xem lại phòng đã đặt cọc và chờ duyệt",
            "content": (
                "Nơi xem phòng đã đặt cọc:\n"
                "1. Bấm vào Avatar tài khoản ở góc trên bên phải màn hình.\n"
                "2. Chọn 'Phòng đã cọc & thuê' (đường dẫn: /profile?tab=bookings).\n"
                "3. Tại đây sẽ hiển thị chi tiết các đơn đặt cọc giữ phòng kèm huy hiệu trạng thái: 'Chờ chủ trọ duyệt', 'Chủ trọ đã duyệt' hoặc 'Đã hủy'."
            )
        },
        {
            "id": "policy_roommate_matching",
            "title": "Tính năng tìm bạn cùng phòng ở ghép (Roommate Matching)",
            "content": (
                "RentMate cung cấp tính năng Tìm bạn ở ghép thông minh tại đường dẫn /roommate.\n"
                "Hệ thống tự động chấm điểm độ tương thích (Matching Score) dựa trên ngân sách, khu vực mong muốn, lịch sinh hoạt, thói quen sạch sẽ, nuôi thú cưng và hút thuốc để gợi ý người bạn cùng phòng lý tưởng nhất."
            )
        }
    ]
    return [
        Document(
            doc_id=p["id"],
            doc_type="policy",
            title=p["title"],
            content=p["content"],
            metadata={"title": p["title"]}
        )
        for p in policies
    ]

def ingest_all_documents() -> List[Document]:
    """Ingest all data sources into a unified document collection."""
    all_docs = []
    all_docs.extend(ingest_rooms())
    all_docs.extend(ingest_roommates())
    all_docs.extend(ingest_platform_policies())
    print(f"[Ingestion] Successfully indexed {len(all_docs)} documents ({len([d for d in all_docs if d.doc_type == 'room'])} rooms).")
    return all_docs
