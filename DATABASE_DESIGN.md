# THIẾT KẾ CƠ SỞ DỮ LIỆU HỆ THỐNG RentMate / RENTMATE
> **Dự án**: Nền tảng Tìm kiếm Phòng trọ & Ghép bạn cùng phòng thông minh (RentMate / RentMate)  
> **Phiên bản tài liệu**: 2.0 (Chuẩn hóa toàn diện từ mã nguồn Front-End & Back-End)  
> **Mục tiêu**: Đảm bảo chuẩn hóa dữ liệu 1NF, 2NF, 3NF; toàn vẹn tham chiếu, tối ưu hóa hiệu năng và cung cấp mã nguồn DBML (dbdiagram.io) sẵn sàng sử dụng.

---

## MỤC LỤC
1. [Tổng Quan Nghiệp Vụ Từ Mã Nguồn Front-End](#1-tổng-quan-nghiệp-vụ-từ-mã-nguồn-front-end)
2. [Phân Tích & Chứng Minh Chuẩn Hóa Dữ Liệu (1NF - 2NF - 3NF)](#2-phân-tích--chứng-minh-chuẩn-hóa-dữ-liệu-1nf---2nf---3nf)
3. [Từ Điển Dữ Liệu Chi Tiết (Data Dictionary)](#3-từ-điển-dữ-liệu-chi-tiết-data-dictionary)
   - [Phân hệ 1: Người dùng, Phân quyền & Định danh (Auth & eKYC)](#phân-hệ-1-người-dùng-phân-quyền--định-danh-auth--ekyc)
   - [Phân hệ 2: Hồ sơ Lối sống & Nhu cầu Tìm bạn ở ghép (Lifestyle & Matching)](#phân-hệ-2-hồ-sơ-lối-sống--nhu-cầu-tìm-bạn-ở-ghép-lifestyle--matching)
   - [Phân hệ 3: Bất động sản, Phòng trọ & Tiện ích (Property & Rooms)](#phân-hệ-3-bất-động-sản-phòng-trọ--tiện-ích-property--rooms)
   - [Phân hệ 4: Đặt cọc, Hợp đồng & Chu kỳ thuê (Preorder & Rental Periods)](#phân-hệ-4-đặt-cọc-hợp-đồng--chu-kỳ-thuê-preorder--rental-periods)
   - [Phân hệ 5: Tài chính, Ví điện tử & Cổng thanh toán (Finance, Wallet & Gateway)](#phân-hệ-5-tài-chính-ví-điện-tử--cổng-thanh-toán-finance-wallet--gateway)
   - [Phân hệ 6: Gói hội viên VIP (VIP Memberships)](#phân-hệ-6-gói-hội-viên-vip-vip-memberships)
   - [Phân hệ 7: Hệ thống Đánh giá 3 Chiều (Multi-Dimensional Reviews)](#phân-hệ-7-hệ-thống-đánh-giá-3-chiều-multi-dimensional-reviews)
   - [Phân hệ 8: Kiểm duyệt & Xử lý Vi phạm (Moderation, Reports & Warnings)](#phân-hệ-8-kiểm-duyệt--xử-lý-vi-phạm-moderation-reports--warnings)
   - [Phân hệ 9: Blog & Tin tức (CMS)](#phân-hệ-9-blog--tin-tức-cms)
   - [Phân hệ 10: Tương tác, Chat, Thông báo & AI Vectors (Interactions & AI)](#phân-hệ-10-tương-tác-chat-thông-báo--ai-vectors-interactions--ai)
4. [Mã Nguồn DBDiagram (DBML Code)](#4-mã-nguồn-dbdiagram-dbml-code)
5. [Mã Nguồn Khởi Tạo PostgreSQL DDL (Database Schema Script)](#5-mã-nguồn-khởi-tạo-postgresql-ddl-database-schema-script)

---

## 1. TỔNG QUAN NGHIỆP VỤ TỪ MÃ NGUỒN FRONT-END

Qua phân tích chi tiết toàn bộ các module trên Front-End (`RentMate-fe`):
- **Phân hệ Người dùng & Phân quyền**: Hỗ trợ 5 vai trò (`ADMIN`, `MODERATOR`, `LANDLORD`, `TENANT`, `GUEST`). Người dùng có trạng thái (`ACTIVE`, `INACTIVE`, `SUSPENDED`, `BANNED`). Có tính năng xác minh CCCD/eKYC với hình ảnh mặt trước/sau và trạng thái duyệt.
- **Phân hệ Nhà cho thuê & Phòng trọ**: Mô hình phân cấp 2 tầng: `Rental` (Tòa nhà/Khu trọ) chứa nhiều `Room` (Phòng trọ cụ thể). Đi kèm là hồ sơ pháp lý (`RentalDocument` như sổ đỏ, GPKD, CCCD chủ nhà), danh sách ảnh tòa nhà và ảnh phòng trọ. Tiện ích phòng (`amenities`) liên kết nhiều-nhiều.
- **Phân hệ Tìm bạn ở ghép (Roommate Finder)**: Dựa trên hồ sơ lối sống (`LifestyleProfile` gồm giờ ngủ, độ sạch sẽ, hút thuốc, thú cưng, làm việc tại nhà, sở thích...) và tiêu chí tìm kiếm (`UserPreference` gồm ngân sách, khu vực, loại phòng mong muốn). Tương thích qua thuật toán tính điểm `compatibility_score` và gửi yêu cầu kết đôi (`RoommateMatch`).
- **Phân hệ Đặt cọc & Thuê phòng**: Người thuê tạo yêu cầu đặt cọc giữ phòng (`Preorder`) thanh toán qua PayOS/VNPAY. Khi đến ở thực tế, hình thành hợp đồng chu kỳ thuê (`RoomRentalPeriod`) ghi nhận giá thuê thực tế, tiền cọc và thời hạn thuê.
- **Phân hệ Ví điện tử & Kế toán hệ thống**: Quản lý số dư `Wallet`, lịch sử giao dịch nạp/rút/thanh toán `WalletTransaction`, hàng đợi duyệt rút tiền cho Admin, và sổ cái tài chính nền tảng `PlatformLedgerEntry` ghi nhận phí hoa hồng đặt cọc (`commission_fee`).
- **Phân hệ Gói VIP**: Các gói dịch vụ nổi bật cho Tenant (tìm phòng siêu tốc) và Landlord (đẩy tin ưu tiên, đăng tin không giới hạn), quản lý lịch sử mua và thời hạn kích hoạt.
- **Phân hệ Đánh giá 3 chiều (Multi-Dimensional Rating)**:
  1. *Khách đánh giá phòng/chủ nhà* (`Feedback`): chấm điểm sạch sẽ, vị trí, giá trị, chủ nhà.
  2. *Chủ nhà đánh giá khách thuê* (`TenantReview`): chấm điểm đúng hạn thanh toán, giữ gìn tài sản, giao tiếp.
  3. *Bạn cùng phòng đánh giá nhau* (`RoommateRating`): chấm điểm trải nghiệm ở ghép thực tế.
  Tất cả các đánh giá đều gắn liền với hợp đồng thuê (`RoomRentalPeriod`) để bảo đảm người thật - việc thật.
- **Phân hệ Báo cáo & Kiểm duyệt**: Moderator tiếp nhận hàng đợi duyệt tin (`ModerationQueue`), xử lý khiếu nại báo cáo (`Report`), ghi nhật ký (`ModeratorLog`), gửi cảnh cáo người dùng (`UserWarning`), và tra cứu lịch sử truy cập giấy tờ nhạy cảm (`DocumentAccessLog`).
- **Phân hệ Tìm kiếm AI & Đa phương tiện**: Tìm kiếm thông minh bằng văn bản, giọng nói (Whisper), và hình ảnh (CLIP ViT-B/32 Vector Embedding 512 chiều) để so khớp độ tương đồng trực quan giữa các phòng.

---

## 2. PHÂN TÍCH & CHỨNG MINH CHUẨN HÓA DỮ LIỆU (1NF - 2NF - 3NF)

### 2.1. Chuẩn Hóa Bậc 1 (1NF - First Normal Form)
**Quy tắc:**
1. Mỗi cột chỉ được chứa các giá trị nguyên tử (Atomic Values), không chứa danh sách hay mảng phân tách.
2. Không có các nhóm thuộc tính lặp lại (Repeating Groups).
3. Mỗi bảng phải có Khóa chính (Primary Key) xác định duy nhất từng bản ghi.

**Thực thi chuẩn 1NF trong thiết kế:**
- *Vấn đề trong schema cũ*: Các trường dạng mảng như `interests String[]`, `languages String[]` trong `lifestyle_profiles`, `preferred_amenities String[]`, `preferred_districts String[]` trong `user_preferences`, hay mảng tags trong blog vi phạm tính nguyên tử của chuẩn 1NF.
- *Giải pháp triệt để*:
  - Tách mảng tiện ích phòng thành bảng danh mục `amenities` và bảng kết hợp `room_amenities(room_id, amenity_id)`.
  - Tách mảng sở thích người dùng thành bảng danh mục `interests` và bảng kết hợp `user_interests(user_id, interest_id)`.
  - Tách mảng ngôn ngữ thành bảng danh mục `languages` và bảng kết hợp `user_languages(user_id, language_id)`.
  - Tách mảng quận/huyện ưa thích thành bảng liên kết `user_preferred_districts(preference_id, district)`.
  - Tách mảng thẻ bài viết thành `blog_tags` và `blog_post_tags(post_id, tag_id)`.
  - Mọi bảng đều sử dụng Khóa chính `UUID` tự sinh ngẫu nhiên hoặc Khóa chính phức hợp rõ ràng.

### 2.2. Chuẩn Hóa Bậc 2 (2NF - Second Normal Form)
**Quy tắc:**
1. Bảng phải đạt chuẩn 1NF.
2. Mọi thuộc tính không khóa (Non-prime Attributes) phải phụ thuộc hàm đầy đủ (Fully Functionally Dependent) vào toàn bộ Khóa chính, loại bỏ phụ thuộc một phần (Partial Dependency) khi Khóa chính là khóa phức hợp.

**Thực thi chuẩn 2NF trong thiết kế:**
- Các bảng kết hợp nhiều - nhiều (N:N) có khóa chính phức hợp gồm 2 khóa ngoại:
  - `room_amenities`: Khóa chính là `(room_id, amenity_id)`. Bảng không chứa tên tiện ích hay giá phòng (vì tên tiện ích chỉ phụ thuộc vào `amenity_id`, giá phòng chỉ phụ thuộc vào `room_id`). Bảng chỉ chứa thông tin liên kết hoặc thuộc tính riêng của mối quan hệ (ví dụ: `created_at`).
  - `blog_post_tags`: Khóa chính là `(post_id, tag_id)`. Bảng không chứa tiêu đề bài viết hay tên tag.
  - `favorite_rooms`: Khóa chính là `(user_id, room_id)`. Chỉ chứa thời điểm yêu thích `created_at`.
  - `roommate_matches`: Khóa chính là `(requester_id, target_id)`. Các thuộc tính `status`, `compatibility_score`, `created_at` phụ thuộc hàm đầy đủ vào cặp đôi người dùng `(requester_id, target_id)`.
- Nhờ loại bỏ hoàn toàn phụ thuộc một phần, hệ thống tránh được dị thường cập nhật (Update Anomaly) và dị thường xóa (Delete Anomaly).

### 2.3. Chuẩn Hóa Bậc 3 (3NF - Third Normal Form)
**Quy tắc:**
1. Bảng phải đạt chuẩn 2NF.
2. Mọi thuộc tính không khóa không được phụ thuộc bắc cầu (Transitive Dependency) vào Khóa chính thông qua một thuộc tính không khóa khác ($X \rightarrow Y$ và $Y \rightarrow Z$ thì phải loại bỏ $Z$ ra bảng riêng).

**Thực thi chuẩn 3NF trong thiết kế:**
- **Địa chỉ & Vị trí Bất động sản**:
  - *Vấn đề vi phạm 3NF*: Nếu bảng `rentals` lưu trực tiếp `address`, `district`, `city`, `latitude`, `longitude`, thông tin quận/huyện và thành phố sẽ phụ thuộc bắc cầu vào địa chỉ và lặp lại qua hàng nghìn bất động sản.
  - *Giải pháp 3NF*: Tách thành thực thể `locations(id, address, district, city, latitude, longitude)`. Bảng `rentals` chỉ lưu khóa ngoại `location_id`.
- **Gói VIP & Lịch sử Mua**:
  - *Vấn đề*: Trong bảng mua VIP `user_vip_purchases`, không lưu tên gói, thời hạn ngày của gói hay mô tả gói. Những thông tin này phụ thuộc vào `package_id`.
  - *Giải pháp 3NF*: Lưu thông tin gói tại `vip_packages`. Trong `user_vip_purchases`, chỉ lưu `package_id`, ngày bắt đầu, ngày kết thúc và `price_paid` (giá chốt thực tế tại thời điểm mua để phục vụ kế toán lịch sử).
- **Hợp đồng & Đánh giá**:
  - Trong các bảng đánh giá (`feedback`, `tenant_reviews`, `roommate_ratings`), không lưu lại `room_name`, `rental_title`, `owner_id` hay `tenant_name`. Mọi thông tin đều được suy dẫn thông qua liên kết khóa ngoại với `room_rental_periods` và `users`.
- **Đặt cọc & Thanh toán**:
  - Tách bạch giữa thực thể đơn đặt phòng nghiệp vụ (`preorders`), thực thể giao dịch thanh toán ngân hàng (`payment_orders`), và biến động số dư tài khoản nội bộ (`wallet_transactions`).

---

## 3. TỪ ĐIỂN DỮ LIỆU CHI TIẾT (DATA DICTIONARY)

### Phân hệ 1: Người dùng, Phân quyền & Định danh (Auth & eKYC)

#### 1. `users` (Thông tin tài khoản người dùng)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Định danh người dùng |
| `email` | `VARCHAR(255)` | **UNIQUE, NOT NULL** | Địa chỉ email đăng nhập |
| `password_hash`| `VARCHAR(255)` | **NOT NULL** | Mật khẩu mã hóa Argon2id / Bcrypt |
| `full_name` | `VARCHAR(100)` | **NOT NULL** | Họ và tên hiển thị |
| `phone` | `VARCHAR(20)` | Nullable | Số điện thoại liên lạc |
| `avatar_url` | `TEXT` | Nullable | Đường dẫn ảnh đại diện |
| `gender` | `VARCHAR(20)` | Default: `'OTHER'` | Giới tính (`MALE`, `FEMALE`, `OTHER`) |
| `birth_year` | `SMALLINT` | Nullable | Năm sinh |
| `role` | `VARCHAR(30)` | Default: `'TENANT'`, **NOT NULL** | Vai trò (`ADMIN`, `MODERATOR`, `LANDLORD`, `TENANT`, `GUEST`) |
| `status` | `VARCHAR(30)` | Default: `'ACTIVE'`, **NOT NULL** | Trạng thái (`ACTIVE`, `INACTIVE`, `SUSPENDED`, `BANNED`) |
| `is_vip` | `BOOLEAN` | Default: `FALSE` | Trạng thái hội viên VIP đang hoạt động |
| `vip_expires_at`| `TIMESTAMP` | Nullable | Thời điểm hết hạn gói VIP |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm tạo tài khoản |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm cập nhật cuối |

#### 2. `refresh_tokens` (Phiên đăng nhập JWT & Thiết bị)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã phiên refresh |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Người dùng sở hữu phiên |
| `token_hash` | `VARCHAR(128)` | **NOT NULL** | Hash SHA-256 của Refresh Token |
| `is_revoked` | `BOOLEAN` | Default: `FALSE` | Đã bị thu hồi / đăng xuất |
| `expires_at` | `TIMESTAMP` | **NOT NULL** | Thời gian hết hạn token |
| `user_agent` | `VARCHAR(500)` | Nullable | Trình duyệt và thiết bị đăng nhập |
| `ip_address` | `VARCHAR(45)` | Nullable | Địa chỉ IPv4/IPv6 |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian cấp token |
| `last_used_at` | `TIMESTAMP` | Nullable | Thời điểm làm mới gần nhất |

#### 3. `citizen_card_verifications` (Định danh điện tử eKYC - CCCD)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã hồ sơ xác minh CCCD |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Người dùng gửi hồ sơ |
| `citizen_card_number`| `VARCHAR(20)` | **NOT NULL** | Số CCCD / CMND (12 chữ số) |
| `front_image_url` | `TEXT` | **NOT NULL** | Ảnh mặt trước thẻ CCCD |
| `back_image_url` | `TEXT` | **NOT NULL** | Ảnh mặt sau thẻ CCCD |
| `status` | `VARCHAR(30)` | Default: `'PENDING'`, **NOT NULL** | Trạng thái (`PENDING`, `VERIFIED`, `REJECTED`) |
| `review_note` | `TEXT` | Nullable | Ghi chú của kiểm duyệt viên |
| `submitted_at`| `TIMESTAMP` | Default: `NOW()` | Thời gian nộp hồ sơ |
| `reviewed_at` | `TIMESTAMP` | Nullable | Thời gian hoàn tất kiểm duyệt |
| `reviewed_by` | `UUID` | **FK** -> `users.id`, Nullable | Moderator/Admin phê duyệt |

---

### Phân hệ 2: Hồ sơ Lối sống & Nhu cầu Tìm bạn ở ghép (Lifestyle & Matching)

#### 4. `lifestyle_profiles` (Hồ sơ lối sống 1:1 với người dùng)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã hồ sơ lối sống |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, UNIQUE, NOT NULL** | Khóa ngoại 1:1 với User |
| `smoking` | `BOOLEAN` | Default: `FALSE` | Hút thuốc (`TRUE`/`FALSE`) |
| `drinking` | `BOOLEAN` | Default: `FALSE` | Uống rượu bia (`TRUE`/`FALSE`) |
| `pets_allowed`| `BOOLEAN` | Default: `FALSE` | Nuôi thú cưng (`TRUE`/`FALSE`) |
| `work_from_home`| `BOOLEAN` | Default: `FALSE` | Làm việc tại nhà |
| `sleep_schedule`| `VARCHAR(50)` | Nullable | Lịch ngủ (`EARLY_BIRD`, `NIGHT_OWL`, `FLEXIBLE`) |
| `bedtime` | `VARCHAR(20)` | Nullable | Giờ đi ngủ trung bình (ví dụ: `23:30`) |
| `wake_time` | `VARCHAR(20)` | Nullable | Giờ thức dậy trung bình (ví dụ: `06:30`) |
| `cleanliness` | `VARCHAR(50)` | Nullable | Mức độ sạch sẽ (`VERY_CLEAN`, `MODERATE`, `RELAXED`) |
| `noise_tolerance`| `VARCHAR(50)`| Nullable | Mức chịu đựng tiếng ồn (`QUIET`, `NORMAL`, `LOUD`) |
| `cooking_frequency`| `VARCHAR(50)`| Nullable | Tần suất nấu ăn (`DAILY`, `OCCASIONALLY`, `NEVER`) |
| `guest_frequency`| `VARCHAR(50)`| Nullable | Tần suất mời khách về (`RARELY`, `SOMETIMES`, `OFTEN`) |
| `social_level`| `VARCHAR(50)` | Nullable | Mức độ giao tiếp xã hội (`INTROVERT`, `EXTROVERT`, `AMBIVERT`) |
| `personality_type`| `VARCHAR(20)`| Nullable | Nhóm tính cách MBTI (ví dụ: `INTJ`, `ENFP`) |
| `occupation_type`| `VARCHAR(50)`| Nullable | Nghề nghiệp (`STUDENT`, `IT`, `OFFICE`, `FREELANCER`) |
| `quiet_hours_preference`| `VARCHAR(50)`| Nullable | Khung giờ yên tĩnh mong muốn |
| `temperature_preference`| `VARCHAR(20)`| Nullable | Nhiệt độ phòng ưa thích (`COLD`, `NORMAL`, `WARM`) |
| `deal_breakers`| `TEXT` | Nullable | Điều tối kỵ trong lối sống |
| `move_in_date`| `DATE` | Nullable | Ngày dự kiến dọn vào ở |
| `preferred_lease_months`| `INTEGER` | Nullable | Số tháng dự định thuê |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian tạo |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian cập nhật |

#### 5. `interests` (Danh mục sở thích chuẩn hóa - 1NF)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã sở thích |
| `name` | `VARCHAR(100)` | **UNIQUE, NOT NULL** | Tên sở thích (Đọc sách, Thể thao, Chơi game...) |
| `category` | `VARCHAR(50)` | Nullable | Nhóm sở thích (Giải trí, Thể thao, Học thuật) |

#### 6. `user_interests` (Bảng liên kết Nhiều - Nhiều Người dùng & Sở thích)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Người dùng |
| `interest_id` | `UUID` | **FK** -> `interests.id`, **CASCADE, NOT NULL** | Sở thích |
| **PRIMARY KEY** | `(user_id, interest_id)` | Khóa chính phức hợp 2NF |

#### 7. `languages` (Danh mục ngôn ngữ chuẩn hóa - 1NF)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã ngôn ngữ |
| `code` | `VARCHAR(10)` | **UNIQUE, NOT NULL** | Mã chuẩn ISO (`vi`, `en`, `ja`, `ko`, `zh`) |
| `name` | `VARCHAR(50)` | **NOT NULL** | Tên tiếng Việt (Tiếng Việt, Tiếng Anh...) |

#### 8. `user_languages` (Bảng liên kết Nhiều - Nhiều Người dùng & Ngôn ngữ)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Người dùng |
| `language_id` | `UUID` | **FK** -> `languages.id`, **CASCADE, NOT NULL** | Ngôn ngữ giao tiếp |
| **PRIMARY KEY** | `(user_id, language_id)` | Khóa chính phức hợp 2NF |

#### 9. `user_preferences` (Tiêu chí tìm bạn ở ghép & tìm phòng 1:1)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã tiêu chí |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, UNIQUE, NOT NULL** | Khóa ngoại 1:1 với User |
| `budget_min` | `DECIMAL(12,2)` | Nullable | Mức ngân sách tối thiểu (VND) |
| `budget_max` | `DECIMAL(12,2)` | Nullable | Mức ngân sách tối đa (VND) |
| `preferred_gender`| `VARCHAR(20)`| Nullable | Giới tính mong muốn của bạn cùng phòng |
| `preferred_roommate_age_min`| `INTEGER`| Nullable | Độ tuổi tối thiểu của bạn ghép |
| `preferred_roommate_age_max`| `INTEGER`| Nullable | Độ tuổi tối đa của bạn ghép |
| `room_type` | `VARCHAR(30)` | Nullable | Loại phòng ưa thích (`PRIVATE`, `SHARED`, `STUDIO`, `APARTMENT`) |
| `max_distance_km`| `DECIMAL(6,2)`| Nullable | Bán kính tìm kiếm tối đa (km) |
| `lifestyle_match_weight`| `DECIMAL(3,2)`| Default: `0.70` | Trọng số ưu tiên độ hợp lối sống (0.00 - 1.00) |
| `pet_friendly` | `BOOLEAN` | Default: `FALSE` | Yêu cầu bắt buộc cho phép nuôi pet |
| `transport_nearby`| `BOOLEAN` | Default: `FALSE` | Yêu cầu gần trạm xe buýt / tàu điện |
| `safety_priority`| `INTEGER` | Default: `1` | Mức độ ưu tiên an ninh (1 - 5) |
| `move_in_date_min`| `DATE` | Nullable | Khoảng ngày dọn vào sớm nhất |
| `move_in_date_max`| `DATE` | Nullable | Khoảng ngày dọn vào muộn nhất |
| `preferred_lease_months`| `INTEGER`| Nullable | Thời hạn hợp đồng mong muốn (tháng) |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian tạo |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian cập nhật |

#### 10. `user_preference_districts` (Danh sách quận/huyện ưa thích - 1NF)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã mục |
| `preference_id`| `UUID` | **FK** -> `user_preferences.id`, **CASCADE, NOT NULL** | Khóa ngoại tới bộ tiêu chí |
| `city` | `VARCHAR(100)` | **NOT NULL** | Tỉnh / Thành phố (Hồ Chí Minh, Hà Nội, Đà Nẵng...) |
| `district` | `VARCHAR(100)` | **NOT NULL** | Quận / Huyện (Quận 1, Hải Châu, Cầu Giấy...) |
| **UNIQUE** | `(preference_id, city, district)` | Không trùng lặp khu vực |

#### 11. `user_preference_amenities` (Tiện ích phòng mong muốn - 1NF)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `preference_id`| `UUID` | **FK** -> `user_preferences.id`, **CASCADE, NOT NULL** | Bộ tiêu chí |
| `amenity_id` | `UUID` | **FK** -> `amenities.id`, **CASCADE, NOT NULL** | Tiện ích |
| `is_must_have` | `BOOLEAN` | Default: `FALSE` | Bắt buộc phải có (`TRUE`) hay chỉ ưu tiên (`FALSE`) |
| **PRIMARY KEY** | `(preference_id, amenity_id)` | Khóa chính phức hợp 2NF |

#### 12. `roommate_matches` (Yêu cầu kết đôi & ghép phòng)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã bản ghi kết đôi |
| `requester_id` | `UUID` | **FK** -> `users.id`, **NOT NULL** | Người gửi lời mời ghép phòng |
| `target_id` | `UUID` | **FK** -> `users.id`, **NOT NULL** | Người nhận lời mời |
| `compatibility_score`| `DECIMAL(5,2)`| Nullable | Điểm tương thích thuật toán (0.00 - 100.00%) |
| `status` | `VARCHAR(20)` | Default: `'PENDING'`, **NOT NULL** | Trạng thái (`PENDING`, `ACCEPTED`, `REJECTED`, `BLOCKED`) |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian gửi lời mời |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian phản hồi |
| **UNIQUE** | `(requester_id, target_id)` | Mỗi cặp người dùng chỉ có 1 quan hệ ghép đôi |

---

### Phân hệ 3: Bất động sản, Phòng trọ & Tiện ích (Property & Rooms)

#### 13. `locations` (Vị trí địa lý chuẩn hóa - 3NF)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã vị trí tọa độ |
| `address` | `TEXT` | **NOT NULL** | Địa chỉ chi tiết (Số nhà, tên đường, phường/xã) |
| `district` | `VARCHAR(100)` | **NOT NULL** | Quận / Huyện / Thị xã |
| `city` | `VARCHAR(100)` | **NOT NULL** | Tỉnh / Thành phố trực thuộc Trung ương |
| `latitude` | `DOUBLE PRECISION`| Nullable | Tọa độ vĩ độ (WGS84) |
| `longitude` | `DOUBLE PRECISION`| Nullable | Tọa độ kinh độ (WGS84) |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian tạo bản ghi |

#### 14. `rentals` (Tòa nhà / Khu bất động sản cho thuê)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã tòa nhà cho thuê |
| `owner_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Chủ nhà (Landlord) sở hữu |
| `location_id` | `UUID` | **FK** -> `locations.id`, **RESTRICT, NOT NULL** | Địa chỉ tọa lạc (Chuẩn 3NF) |
| `title` | `VARCHAR(200)` | **NOT NULL** | Tên tòa nhà / Tiêu đề tin tổng thể |
| `summary` | `VARCHAR(500)` | Nullable | Tóm tắt mô tả ngắn gọn |
| `description` | `TEXT` | Nullable | Mô tả chi tiết nội quy, môi trường xung quanh |
| `property_type`| `VARCHAR(30)` | Default: `'boarding_house'` | Loại BĐS (`boarding_house`, `apartment`, `house`, `studio`) |
| `available_rooms`| `INTEGER` | Default: `0`, **NOT NULL** | Số lượng phòng còn trống |
| `status` | `VARCHAR(30)` | Default: `'PENDING'`, **NOT NULL** | Trạng thái kiểm duyệt (`AVAILABLE`, `UNAVAILABLE`, `HIDDEN`, `VIOLATE`, `PENDING`, `SUSPEND`) |
| `moderated_by` | `UUID` | **FK** -> `users.id`, Nullable | Moderator thực hiện duyệt |
| `moderated_at` | `TIMESTAMP` | Nullable | Thời điểm duyệt |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm đăng tin |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm cập nhật cuối |

#### 15. `rental_images` (Bộ sưu tập hình ảnh tổng quan của tòa nhà)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã hình ảnh |
| `rental_id` | `UUID` | **FK** -> `rentals.id`, **CASCADE, NOT NULL** | Tòa nhà trực thuộc |
| `image_url` | `TEXT` | **NOT NULL** | URL hình ảnh (Supabase / S3 Cloud Storage) |
| `display_order`| `SMALLINT` | Default: `0` | Thứ tự hiển thị |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian tải lên |

#### 16. `rental_documents` (Giấy tờ pháp lý BĐS phục vụ kiểm duyệt)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã tài liệu pháp lý |
| `rental_id` | `UUID` | **FK** -> `rentals.id`, **CASCADE, NOT NULL** | Tòa nhà gắn liền |
| `document_type`| `VARCHAR(30)` | **NOT NULL** | Loại giấy tờ (`CCCD`, `SO_DO`, `GPKD`, `HOP_DONG`, `OTHER`) |
| `image_url` | `TEXT` | **NOT NULL** | URL ảnh scan giấy tờ pháp lý |
| `status` | `VARCHAR(30)` | Default: `'PENDING'`, **NOT NULL** | Trạng thái xác minh (`PENDING`, `VERIFIED`, `REJECTED`) |
| `note` | `TEXT` | Nullable | Phản hồi của kiểm duyệt viên |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian nộp |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian cập nhật |

#### 17. `rooms` (Phòng trọ cụ thể trong tòa nhà)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã phòng trọ |
| `rental_id` | `UUID` | **FK** -> `rentals.id`, **CASCADE, NOT NULL** | Tòa nhà chứa phòng |
| `room_name` | `VARCHAR(100)` | **NOT NULL** | Tên / Số phòng (ví dụ: `Phòng 302`) |
| `title` | `VARCHAR(200)` | **NOT NULL** | Tiêu đề tin đăng của phòng |
| `description` | `TEXT` | Nullable | Mô tả chi tiết trang thiết bị trong phòng |
| `room_type` | `VARCHAR(30)` | Default: `'PRIVATE'`, **NOT NULL** | Loại phòng (`PRIVATE`, `SHARED`, `STUDIO`, `APARTMENT`) |
| `price` | `DECIMAL(12,2)` | **NOT NULL** | Giá thuê niêm yết theo tháng (VND) |
| `size_m2` | `DECIMAL(8,2)` | Nullable | Diện tích phòng ($m^2$) |
| `max_occupants`| `INTEGER` | Default: `1`, **NOT NULL** | Số lượng người ở tối đa |
| `status` | `VARCHAR(30)` | Default: `'PENDING'`, **NOT NULL** | Trạng thái phòng (`PENDING`, `AVAILABLE`, `RENTED`, `MAINTENANCE`) |
| `search_count` | `INTEGER` | Default: `0` | Số lượt xem / tìm kiếm (phục vụ xếp hạng) |
| `moderated_by` | `UUID` | **FK** -> `users.id`, Nullable | Moderator phê duyệt |
| `moderated_at` | `TIMESTAMP` | Nullable | Thời điểm duyệt phòng |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm đăng phòng |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm cập nhật cuối |

#### 18. `room_images` (Hình ảnh thực tế của phòng trọ)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã hình ảnh phòng |
| `room_id` | `UUID` | **FK** -> `rooms.id`, **CASCADE, NOT NULL** | Phòng trọ tương ứng |
| `image_url` | `TEXT` | **NOT NULL** | URL hình ảnh chất lượng cao |
| `is_primary` | `BOOLEAN` | Default: `FALSE` | Ảnh đại diện chính |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm tải lên |

#### 19. `amenities` (Danh mục tiện ích chuẩn hóa - 1NF)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã tiện ích |
| `name` | `VARCHAR(100)` | **UNIQUE, NOT NULL** | Tên tiện ích (Điều hòa, Nóng lạnh, Máy giặt, Gác lửng, Ban công...) |
| `icon` | `VARCHAR(100)` | Nullable | Tên biểu tượng Lucide Icon hoặc SVG |

#### 20. `room_amenities` (Bảng liên kết Nhiều - Nhiều Phòng trọ & Tiện ích)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `room_id` | `UUID` | **FK** -> `rooms.id`, **CASCADE, NOT NULL** | Mã phòng |
| `amenity_id` | `UUID` | **FK** -> `amenities.id`, **CASCADE, NOT NULL** | Mã tiện ích |
| **PRIMARY KEY** | `(room_id, amenity_id)` | Khóa chính phức hợp 2NF |

#### 21. `favorite_rooms` (Danh sách phòng yêu thích của người dùng)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Người dùng đánh dấu thích |
| `room_id` | `UUID` | **FK** -> `rooms.id`, **CASCADE, NOT NULL** | Phòng được yêu thích |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm lưu yêu thích |
| **PRIMARY KEY** | `(user_id, room_id)` | Khóa chính phức hợp 2NF |

---

### Phân hệ 4: Đặt cọc, Hợp đồng & Chu kỳ thuê (Preorder & Rental Periods)

#### 22. `preorders` (Đơn đặt cọc giữ phòng trước)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã đơn đặt cọc giữ chỗ |
| `user_id` | `UUID` | **FK** -> `users.id`, **RESTRICT, NOT NULL** | Khách thuê đặt cọc |
| `room_id` | `UUID` | **FK** -> `rooms.id`, **RESTRICT, NOT NULL** | Phòng trọ được đặt giữ |
| `deposit_amount`| `DECIMAL(12,2)`| **NOT NULL** | Số tiền đặt cọc (VND) |
| `status` | `VARCHAR(30)` | Default: `'PENDING'`, **NOT NULL** | Trạng thái đơn (`PENDING`, `CONFIRMED`, `CANCELLED`, `EXPIRED`) |
| `payment_status`| `VARCHAR(30)` | Default: `'UNPAID'`, **NOT NULL** | Trạng thái thanh toán (`UNPAID`, `PAID`, `REFUNDED`) |
| `cancel_reason` | `VARCHAR(255)` | Nullable | Lý do hủy đơn nếu có |
| `refund_status` | `VARCHAR(30)` | Default: `'NOT_APPLICABLE'` | Trạng thái hoàn cọc (`NOT_APPLICABLE`, `ELIGIBLE`, `REFUNDED`, `NOT_REFUNDABLE`) |
| `refund_amount` | `DECIMAL(12,2)`| Default: `0.00` | Số tiền hoàn lại nếu hủy hợp lệ |
| `refunded_at` | `TIMESTAMP` | Nullable | Thời điểm thực hiện hoàn tiền |
| `commission_rate_bps`| `INTEGER` | Default: `500` | Phí nền tảng (basis points: 500 = 5.0%) |
| `platform_fee_amount`| `DECIMAL(12,2)`| Default: `0.00` | Số tiền hoa hồng sàn thu |
| `landlord_payout_amount`| `DECIMAL(12,2)`| Default: `0.00` | Số tiền cọc chuyển giao cho chủ nhà |
| `payout_at` | `TIMESTAMP` | Nullable | Thời điểm giải ngân cọc cho chủ nhà |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm tạo yêu cầu |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm cập nhật cuối |

#### 23. `room_rental_periods` (Hợp đồng thuê & Chu kỳ người ở thực tế)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã kỳ thuê / Hợp đồng ở thực tế |
| `room_id` | `UUID` | **FK** -> `rooms.id`, **CASCADE, NOT NULL** | Phòng đang được thuê |
| `user_id` | `UUID` | **FK** -> `users.id`, **RESTRICT, NOT NULL** | Khách thuê đứng tên hợp đồng |
| `preorder_id` | `UUID` | **FK** -> `preorders.id`, Nullable, **UNIQUE** | Đơn đặt cọc tương ứng (nếu có) |
| `start_date` | `DATE` | **NOT NULL** | Ngày bắt đầu vào ở |
| `end_date` | `DATE` | Nullable | Ngày kết thúc trả phòng (Null = đang ở) |
| `actual_price` | `DECIMAL(12,2)`| **NOT NULL** | Giá thuê chốt thực tế (VND/tháng) |
| `deposit` | `DECIMAL(12,2)`| Default: `0.00` | Tiền đặt cọc giữ hợp đồng thực tế |
| `status` | `VARCHAR(30)` | Default: `'ACTIVE'`, **NOT NULL** | Trạng thái kỳ thuê (`ACTIVE`, `COMPLETED`, `CANCELLED`, `OVERDUE`) |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm ký tạo hợp đồng |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm cập nhật |

---

### Phân hệ 5: Tài chính, Ví điện tử & Cổng thanh toán (Finance, Wallet & Gateway)

#### 24. `wallets` (Ví điện tử nội bộ người dùng 1:1)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã ví |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, UNIQUE, NOT NULL** | Người dùng sở hữu ví (1:1) |
| `balance` | `DECIMAL(14,2)`| Default: `0.00`, **NOT NULL** | Số dư khả dụng (VND) |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm khởi tạo ví |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm biến động số dư |

#### 25. `wallet_transactions` (Lịch sử giao dịch biến động số dư ví)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã giao dịch ví |
| `wallet_id` | `UUID` | **FK** -> `wallets.id`, **CASCADE, NOT NULL** | Ví thực hiện giao dịch |
| `transaction_type`| `VARCHAR(30)` | **NOT NULL** | Loại giao dịch (`DEPOSIT`, `WITHDRAW`, `TRANSFER`, `PREORDER`, `REFUND`, `PAYMENT`) |
| `amount` | `DECIMAL(14,2)`| **NOT NULL** | Số tiền giao dịch (+/- VND) |
| `status` | `VARCHAR(30)` | Default: `'PENDING'`, **NOT NULL** | Trạng thái (`PENDING`, `SUCCESS`, `FAILED`, `CANCELLED`) |
| `description` | `TEXT` | Nullable | Nội dung mô tả giao dịch |
| `ref_type` | `VARCHAR(50)` | Nullable | Thực thể liên quan (`preorders`, `vip_purchases`, `bank_transfers`) |
| `ref_id` | `UUID` | Nullable | ID của thực thể liên quan |
| `refund_for_txn_id`| `UUID` | **FK** -> `wallet_transactions.id`, Nullable | Tham chiếu giao dịch gốc nếu đây là hoàn tiền |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm phát sinh giao dịch |

#### 26. `payment_orders` (Đơn thanh toán qua Cổng trung gian PayOS / VNPAY)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã đơn giao dịch cổng |
| `user_id` | `UUID` | **FK** -> `users.id`, **RESTRICT, NOT NULL** | Người thực hiện thanh toán |
| `order_code` | `VARCHAR(50)` | **UNIQUE, NOT NULL** | Mã đơn định danh trên PayOS/VNPAY |
| `amount` | `DECIMAL(14,2)`| **NOT NULL** | Số tiền thanh toán cổng (VND) |
| `purpose` | `VARCHAR(30)` | **NOT NULL** | Mục đích (`WALLET_TOPUP`, `PREORDER_DEPOSIT`, `VIP_PURCHASE`) |
| `status` | `VARCHAR(30)` | Default: `'PENDING'`, **NOT NULL** | Trạng thái (`PENDING`, `SUCCESS`, `FAILED`, `EXPIRED`, `CANCELLED`) |
| `ref_type` | `VARCHAR(50)` | Nullable | Bảng nghiệp vụ tương ứng |
| `ref_id` | `UUID` | Nullable | ID nghiệp vụ tương ứng (ID preorder hoặc package) |
| `transaction_no`| `VARCHAR(100)`| Nullable | Mã giao dịch ngân hàng / gateway phản hồi |
| `bank_code` | `VARCHAR(30)` | Nullable | Mã ngân hàng thực hiện |
| `paid_at` | `TIMESTAMP` | Nullable | Thời gian thanh toán thành công |
| `raw_ipn_payload`| `JSONB` | Nullable | Dữ liệu Webhook IPN gốc để đối soát tài chính |
| `refund_status` | `VARCHAR(30)` | Default: `'NOT_REQUESTED'` | Trạng thái hoàn tiền (`NOT_REQUESTED`, `REQUESTED`, `PROCESSING`, `SUCCESS`, `FAILED`) |
| `refund_amount` | `DECIMAL(14,2)`| Nullable | Số tiền hoàn trả |
| `refund_reason` | `VARCHAR(255)` | Nullable | Lý do hoàn tiền |
| `refund_requested_by`| `UUID` | **FK** -> `users.id`, Nullable | Người gửi yêu cầu hoàn tiền (User hoặc Admin) |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian tạo đơn |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian cập nhật |

#### 27. `platform_ledger_entries` (Sổ cái doanh thu hoa hồng của Sàn)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã bút toán sổ cái |
| `entry_type` | `VARCHAR(50)` | **NOT NULL** | Loại doanh thu (`PREORDER_FEE`, `VIP_SUBSCRIPTION_FEE`) |
| `amount` | `DECIMAL(14,2)`| **NOT NULL** | Doanh thu ghi nhận (VND) |
| `ref_type` | `VARCHAR(50)` | **NOT NULL** | Bảng nguồn (`preorders`, `payment_orders`) |
| `ref_id` | `UUID` | **NOT NULL** | Mã định danh nguồn |
| `created_by` | `UUID` | **FK** -> `users.id`, Nullable | Nhân sự hạch toán hoặc System Bot |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm hạch toán |
| **UNIQUE** | `(entry_type, ref_type, ref_id)` | Khóa chống trùng lặp ghi nhận doanh thu (Idempotency) |

---

### Phân hệ 6: Gói hội viên VIP (VIP Memberships)

#### 28. `vip_packages` (Bảng giá các gói hội viên VIP - 3NF)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã gói VIP |
| `name` | `VARCHAR(100)` | **NOT NULL** | Tên gói (VIP Tìm Phòng Siêu Tốc, VIP Chủ Nhà Đỉnh Cao...) |
| `duration_days` | `INTEGER` | **NOT NULL** | Thời hạn hiệu lực của gói (ngày, ví dụ: 30, 90, 365) |
| `price` | `DECIMAL(12,2)`| **NOT NULL** | Giá niêm yết (VND) |
| `description` | `TEXT` | Nullable | Mô tả quyền lợi đặc quyền của gói |
| `target_role` | `VARCHAR(20)` | **NOT NULL** | Đối tượng sử dụng (`TENANT` hoặc `LANDLORD`) |
| `is_active` | `BOOLEAN` | Default: `TRUE` | Đang mở bán (`TRUE`/`FALSE`) |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm tạo gói |

#### 29. `user_vip_purchases` (Lịch sử thuê bao gói VIP)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã bản ghi mua VIP |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Người mua VIP |
| `package_id` | `UUID` | **FK** -> `vip_packages.id`, **RESTRICT, NOT NULL** | Gói VIP được chọn mua |
| `price_paid` | `DECIMAL(12,2)`| **NOT NULL** | Giá thực tế đã thanh toán tại thời điểm mua (3NF) |
| `start_date` | `TIMESTAMP` | **NOT NULL** | Thời điểm bắt đầu kích hoạt |
| `end_date` | `TIMESTAMP` | **NOT NULL** | Thời điểm kết thúc hiệu lực VIP |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm thanh toán |

---

### Phân hệ 7: Hệ thống Đánh giá 3 Chiều (Multi-Dimensional Reviews)

#### 30. `feedback` (Khách thuê đánh giá Phòng trọ & Chủ nhà)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã đánh giá phòng |
| `rental_period_id`| `UUID` | **FK** -> `room_rental_periods.id`, **CASCADE, NOT NULL** | Hợp đồng kỳ thuê làm căn cứ đánh giá |
| `user_id` | `UUID` | **FK** -> `users.id`, **RESTRICT, NOT NULL** | Khách thuê thực hiện đánh giá |
| `room_id` | `UUID` | **FK** -> `rooms.id`, **CASCADE, NOT NULL** | Phòng trọ được đánh giá |
| `rating` | `SMALLINT` | **NOT NULL**, Check: 1-5 | Điểm đánh giá tổng quan (1 - 5 sao) |
| `cleanliness_rating`| `SMALLINT`| Nullable, Check: 1-5 | Điểm tiêu chí: Độ sạch sẽ |
| `location_rating`| `SMALLINT` | Nullable, Check: 1-5 | Điểm tiêu chí: Vị trí & An ninh |
| `value_rating` | `SMALLINT` | Nullable, Check: 1-5 | Điểm tiêu chí: Mức giá tương xứng |
| `landlord_rating`| `SMALLINT` | Nullable, Check: 1-5 | Điểm tiêu chí: Thái độ phục vụ của chủ trọ |
| `comment` | `TEXT` | Nullable | Nội dung nhận xét chi tiết |
| `landlord_reply`| `TEXT` | Nullable | Phản hồi của chủ nhà |
| `replied_at` | `TIMESTAMP` | Nullable | Thời gian chủ nhà phản hồi |
| `status` | `VARCHAR(30)` | Default: `'PENDING'`, **NOT NULL** | Trạng thái duyệt (`PENDING`, `APPROVED`, `REJECTED`, `HIDDEN`) |
| `reviewed_by` | `UUID` | **FK** -> `users.id`, Nullable | Moderator phê duyệt review |
| `moderator_note`| `TEXT` | Nullable | Ghi chú của kiểm duyệt viên |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm gửi đánh giá |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm sửa đổi |
| **UNIQUE** | `(user_id, rental_period_id)` | Mỗi khách chỉ được đánh giá 1 lần cho mỗi hợp đồng ở |

#### 31. `tenant_reviews` (Chủ nhà đánh giá Khách thuê)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã đánh giá khách thuê |
| `rental_period_id`| `UUID` | **FK** -> `room_rental_periods.id`, **CASCADE, NOT NULL** | Hợp đồng kỳ thuê căn cứ |
| `reviewer_id` | `UUID` | **FK** -> `users.id`, **NOT NULL** | Chủ nhà (Reviewer) |
| `reviewee_id` | `UUID` | **FK** -> `users.id`, **NOT NULL** | Khách thuê được đánh giá (Reviewee) |
| `rating` | `SMALLINT` | **NOT NULL**, Check: 1-5 | Điểm tổng quát (1 - 5 sao) |
| `payment_punctuality_rating`| `SMALLINT`| Nullable, Check: 1-5 | Điểm: Đúng hạn thanh toán tiền phòng |
| `property_care_rating`| `SMALLINT`| Nullable, Check: 1-5 | Điểm: Giữ gìn đồ đạc, phòng ốc |
| `communication_rating`| `SMALLINT`| Nullable, Check: 1-5 | Điểm: Ý thức giao tiếp & cư xử |
| `comment` | `TEXT` | Nullable | Lời nhận xét về khách trọ |
| `tenant_reply` | `TEXT` | Nullable | Phản hồi giải trình từ khách thuê |
| `replied_at` | `TIMESTAMP` | Nullable | Thời gian khách phản hồi |
| `status` | `VARCHAR(30)` | Default: `'PENDING'`, **NOT NULL** | Trạng thái (`PENDING`, `APPROVED`, `REJECTED`, `HIDDEN`) |
| `reviewed_by` | `UUID` | **FK** -> `users.id`, Nullable | Moderator duyệt |
| `moderator_note`| `TEXT` | Nullable | Ghi chú kiểm duyệt |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian tạo |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian cập nhật |
| **UNIQUE** | `(reviewer_id, rental_period_id)` | Mỗi chủ nhà chỉ đánh giá 1 lần cho 1 hợp đồng |

#### 32. `roommate_ratings` (Bạn cùng phòng đánh giá lẫn nhau sau khi ở ghép)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã đánh giá bạn ghép |
| `rental_period_id`| `UUID` | **FK** -> `room_rental_periods.id`, **CASCADE, NOT NULL** | Căn cứ kỳ ở chung phòng |
| `reviewer_id` | `UUID` | **FK** -> `users.id`, **NOT NULL** | Bạn cùng phòng gửi đánh giá |
| `target_id` | `UUID` | **FK** -> `users.id`, **NOT NULL** | Bạn cùng phòng nhận đánh giá |
| `overall_rating`| `SMALLINT` | **NOT NULL**, Check: 1-5 | Điểm trải nghiệm ở cùng (1 - 5 sao) |
| `comment` | `TEXT` | Nullable | Nhận xét chi tiết về thói quen sinh hoạt |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm đánh giá |
| **UNIQUE** | `(reviewer_id, target_id, rental_period_id)` | Không đánh giá trùng lặp |

---

### Phân hệ 8: Kiểm duyệt & Xử lý Vi phạm (Moderation, Reports & Warnings)

#### 33. `reports` (Khiếu nại & Báo cáo vi phạm từ người dùng)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã báo cáo vi phạm |
| `reporter_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Người gửi báo cáo |
| `target_type` | `VARCHAR(30)` | **NOT NULL** | Loại đối tượng bị báo cáo (`USER`, `ROOM`, `RENTAL`, `REVIEW`, `BOOKING`) |
| `target_id` | `UUID` | **NOT NULL** | ID của đối tượng bị báo cáo |
| `reason` | `VARCHAR(100)` | **NOT NULL** | Danh mục vi phạm (`SPAM`, `FRAUD`, `OFFENSIVE`, `MISLEADING`, `OTHER`) |
| `description` | `TEXT` | Nullable | Mô tả chi tiết hành vi sai phạm |
| `status` | `VARCHAR(30)` | Default: `'PENDING'`, **NOT NULL** | Trạng thái xử lý (`PENDING`, `APPROVED`, `REJECTED`, `DISMISSED`) |
| `reviewed_by` | `UUID` | **FK** -> `users.id`, Nullable | Moderator thụ lý vụ việc |
| `moderator_note`| `TEXT` | Nullable | Kết luận & giải pháp xử lý |
| `reviewed_at` | `TIMESTAMP` | Nullable | Thời điểm hoàn thành xử lý |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm tạo báo cáo |
| **UNIQUE** | `(reporter_id, target_type, target_id)` | Chống spam báo cáo trùng lặp |

#### 34. `moderation_queue` (Hàng đợi kiểm duyệt tự động & phân công tác vụ)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã hàng đợi tác vụ |
| `target_type` | `VARCHAR(30)` | **NOT NULL** | Đối tượng duyệt (`RENTAL`, `ROOM`, `USER`, `DOCUMENT`, `FEEDBACK`, `REPORT`) |
| `target_id` | `UUID` | **NOT NULL** | ID đối tượng cần duyệt |
| `priority` | `VARCHAR(20)` | Default: `'NORMAL'`, **NOT NULL** | Mức độ khẩn cấp (`LOW`, `NORMAL`, `HIGH`, `URGENT`) |
| `category` | `VARCHAR(50)` | **NOT NULL** | Phân loại (`NEW_LISTING`, `DOCUMENT_REVIEW`, `REPORTED_CONTENT`, `FRAUD_SUSPICION`) |
| `status` | `VARCHAR(30)` | Default: `'OPEN'`, **NOT NULL** | Trạng thái hàng đợi (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `ESCALATED`, `EXPIRED`) |
| `assigned_to` | `UUID` | **FK** -> `users.id`, Nullable | Moderator được phân công xử lý |
| `assigned_at` | `TIMESTAMP` | Nullable | Thời điểm phân công |
| `due_by` | `TIMESTAMP` | Nullable | Hạn chót xử lý theo cam kết SLA |
| `resolved_at` | `TIMESTAMP` | Nullable | Thời điểm hoàn tất duyệt |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm đẩy vào hàng đợi |

#### 35. `moderator_logs` (Nhật ký hành động kiểm duyệt - Audit Trail)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã nhật ký |
| `moderator_id` | `UUID` | **FK** -> `users.id`, **NOT NULL** | Moderator thực thi thao tác |
| `target_type` | `VARCHAR(30)` | **NOT NULL** | Loại mục can thiệp |
| `target_id` | `UUID` | **NOT NULL** | ID mục can thiệp |
| `action` | `VARCHAR(50)` | **NOT NULL** | Thao tác (`APPROVE`, `REJECT`, `HIDE`, `SUSPEND`, `BAN`, `WARN`, `RESOLVE`...) |
| `previous_status`| `VARCHAR(30)`| Nullable | Trạng thái trước khi thao tác |
| `new_status` | `VARCHAR(30)` | Nullable | Trạng thái sau khi thao tác |
| `reason` | `TEXT` | Nullable | Lý do thực hiện |
| `metadata` | `JSONB` | Nullable | Dữ liệu bổ sung dạng JSON |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm ghi log |

#### 36. `user_warnings` (Biên bản cảnh cáo người dùng vi phạm quy chuẩn)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã lệnh cảnh cáo |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Người dùng nhận cảnh cáo |
| `issued_by` | `UUID` | **FK** -> `users.id`, **NOT NULL** | Moderator / Admin ban hành |
| `level` | `VARCHAR(30)` | Default: `'WARNING'`, **NOT NULL** | Mức độ (`NOTICE`, `WARNING`, `STRIKE`, `FINAL_WARNING`) |
| `reason` | `TEXT` | **NOT NULL** | Căn cứ xử phạt cảnh cáo |
| `expires_at` | `TIMESTAMP` | Nullable | Thời điểm hết hạn cảnh cáo |
| `acknowledged`| `BOOLEAN` | Default: `FALSE` | Người dùng đã đọc và xác nhận vi phạm |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm ban hành |

#### 37. `document_access_logs` (Nhật ký bảo mật xem giấy tờ cá nhân nhạy cảm)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã bản ghi truy cập |
| `document_id` | `UUID` | **FK** -> `rental_documents.id`, **CASCADE, NOT NULL** | Tài liệu pháp lý bị xem |
| `user_id` | `UUID` | **FK** -> `users.id`, **NOT NULL** | Moderator/Admin mở xem tài liệu |
| `action` | `VARCHAR(50)` | **NOT NULL** | Hành động (`VIEW_IMAGE`, `DOWNLOAD`, `VERIFY`) |
| `ip_address` | `VARCHAR(45)` | Nullable | Địa chỉ IP của người truy cập |
| `accessed_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm truy xuất |

---

### Phân hệ 9: Blog & Tin tức (CMS)

#### 38. `blog_categories` (Chuyên mục bài viết)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã danh mục |
| `name` | `VARCHAR(120)` | **UNIQUE, NOT NULL** | Tên chuyên mục (Kinh nghiệm thuê phòng, Mẹo ở ghép...) |
| `slug` | `VARCHAR(150)` | **UNIQUE, NOT NULL** | Đường dẫn tĩnh thân thiện SEO |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm tạo |

#### 39. `blog_posts` (Bài viết nội dung)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã bài viết |
| `title` | `VARCHAR(200)` | **NOT NULL** | Tiêu đề bài viết |
| `slug` | `VARCHAR(220)` | **UNIQUE, NOT NULL** | Slug URL bài viết |
| `excerpt` | `VARCHAR(500)` | Nullable | Đoạn trích tóm tắt |
| `content` | `TEXT` | **NOT NULL** | Nội dung bài viết (Markdown / HTML) |
| `cover_image_url`| `TEXT` | Nullable | Ảnh bìa bài viết |
| `status` | `VARCHAR(30)` | Default: `'DRAFT'`, **NOT NULL** | Trạng thái xuất bản (`DRAFT`, `PUBLISHED`, `ARCHIVED`) |
| `author_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Tác giả bài viết |
| `category_id` | `UUID` | **FK** -> `blog_categories.id`, Nullable | Chuyên mục cha |
| `published_at` | `TIMESTAMP` | Nullable | Thời gian xuất bản chính thức |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian tạo bài viết |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian cập nhật |

#### 40. `blog_tags` (Thẻ phân loại bài viết - 1NF)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã thẻ |
| `name` | `VARCHAR(120)` | **UNIQUE, NOT NULL** | Tên thẻ (#sinhvien, #quan1, #ghep-phong) |
| `slug` | `VARCHAR(150)` | **UNIQUE, NOT NULL** | Slug thẻ bài viết |

#### 41. `blog_post_tags` (Bảng liên kết Nhiều - Nhiều Bài viết & Thẻ - 2NF)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `post_id` | `UUID` | **FK** -> `blog_posts.id`, **CASCADE, NOT NULL** | Mã bài viết |
| `tag_id` | `UUID` | **FK** -> `blog_tags.id`, **CASCADE, NOT NULL** | Mã thẻ |
| **PRIMARY KEY** | `(post_id, tag_id)` | Khóa chính phức hợp 2NF |

---

### Phân hệ 10: Tương tác, Chat, Thông báo & AI Vectors (Interactions & AI)

#### 42. `messages` (Tin nhắn trò chuyện trực tiếp giữa người dùng)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã tin nhắn |
| `sender_id` | `UUID` | **FK** -> `users.id`, **RESTRICT, NOT NULL** | Người gửi tin |
| `receiver_id` | `UUID` | **FK** -> `users.id`, **RESTRICT, NOT NULL** | Người nhận tin |
| `content` | `TEXT` | **NOT NULL** | Nội dung tin nhắn |
| `message_type`| `VARCHAR(20)` | Default: `'TEXT'`, **NOT NULL** | Phân loại (`TEXT`, `IMAGE`, `SYSTEM`) |
| `status` | `VARCHAR(20)` | Default: `'SENT'`, **NOT NULL** | Tình trạng (`SENT`, `DELIVERED`, `READ`) |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm gửi |

#### 43. `notifications` (Thông báo đẩy nội bộ hệ thống)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã thông báo |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Người nhận thông báo |
| `type` | `VARCHAR(50)` | **NOT NULL** | Phân loại (`SYSTEM`, `MESSAGE`, `PAYMENT`, `PREORDER`, `ROOM_MATCH`, `FAVORITE`, `ROOMMATE_INVITE`) |
| `title` | `VARCHAR(200)` | **NOT NULL** | Tiêu đề thông báo |
| `body` | `TEXT` | Nullable | Chi tiết nội dung thông báo |
| `status` | `VARCHAR(20)` | Default: `'UNREAD'`, **NOT NULL** | Trạng thái đọc (`UNREAD`, `READ`, `ARCHIVED`) |
| `related_entity_type`| `VARCHAR(50)`| Nullable | Bảng liên quan (`preorders`, `rooms`, `messages`...) |
| `related_entity_id`| `UUID` | Nullable | ID bản ghi liên quan |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian tạo thông báo |

#### 44. `clip_vectors` (Vector đặc trưng hình ảnh cho tìm kiếm AI CLIP)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã vector đặc trưng |
| `room_image_id` | `UUID` | **FK** -> `room_images.id`, **CASCADE, NOT NULL** | Ảnh phòng trọ được trích xuất vector |
| `model` | `VARCHAR(50)` | Default: `'CLIP'` | Mô hình AI áp dụng (`CLIP`, `GEMINI`, `CUSTOM`) |
| `model_version` | `VARCHAR(50)` | Default: `'ViT-B/32'` | Phiên bản checkpoint của mô hình |
| `dimensions` | `INTEGER` | Default: `512`, **NOT NULL** | Số chiều không gian vector đặc trưng |
| `embedding` | `VECTOR(512)` | **NOT NULL** (pgvector extension) | Dữ liệu vector embedding 512 chiều |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian tính toán vector |

#### 45. `room_text_embeddings` (Vector ngữ nghĩa văn bản mô tả phòng - OpenAI / Gemini)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã vector văn bản |
| `room_id` | `UUID` | **FK** -> `rooms.id`, **CASCADE, UNIQUE, NOT NULL** | Phòng trọ tương ứng (1:1) |
| `content` | `TEXT` | **NOT NULL** | Nội dung đoạn văn được trích xuất vector |
| `embedding` | `TEXT` | Nullable | Chuỗi lưu trữ vector hoặc pgvector |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời điểm tạo |

#### 46. `user_room_interactions` (Theo dõi hành vi người dùng học đề xuất)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã tương tác |
| `user_id` | `UUID` | **FK** -> `users.id`, **CASCADE, NOT NULL** | Người dùng thực hiện tương tác |
| `room_id` | `UUID` | **FK** -> `rooms.id`, **CASCADE, NOT NULL** | Phòng tương tác |
| `interaction_type`| `VARCHAR(50)`| **NOT NULL** | Hành vi (`view`, `favorite`, `contact_landlord`, `share`) |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian tương tác |

#### 47. `system_settings` (Cấu hình tham số nghiệp vụ toàn hệ thống)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | **PK**, Default: `gen_random_uuid()` | Mã cấu hình |
| `key` | `VARCHAR(100)` | **UNIQUE, NOT NULL** | Khóa cài đặt (`preorder.deposit`, `platform.commission`, `site.homeBanner`...) |
| `value_json` | `JSONB` | **NOT NULL** | Giá trị tham số dạng cấu trúc JSON |
| `updated_by` | `UUID` | **FK** -> `users.id`, Nullable | Admin cập nhật |
| `created_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian khởi tạo |
| `updated_at` | `TIMESTAMP` | Default: `NOW()` | Thời gian cập nhật |

---

## 4. MÃ NGUỒN DBDIAGRAM (DBML CODE)

Sao chép toàn bộ khối mã DBML dưới đây và dán trực tiếp vào trình soạn thảo [dbdiagram.io](https://dbdiagram.io) để trực quan hóa sơ đồ thực thể mối quan hệ (ERD).

```dbml
// =========================================================================
// HỆ THỐNG CƠ SỞ DỮ LIỆU RentMate / RENTMATE
// Chuẩn hóa 1NF, 2NF, 3NF - Đầy đủ quan hệ thực thể
// =========================================================================

// --- ENUMS ---
Enum user_role_enum {
  ADMIN
  MODERATOR
  LANDLORD
  TENANT
  GUEST
}

Enum user_status_enum {
  ACTIVE
  INACTIVE
  SUSPENDED
  BANNED
}

Enum citizen_card_status_enum {
  PENDING
  VERIFIED
  REJECTED
}

Enum property_type_enum {
  boarding_house
  apartment
  house
  studio
}

Enum rental_status_enum {
  AVAILABLE
  UNAVAILABLE
  HIDDEN
  VIOLATE
  PENDING
  SUSPEND
}

Enum room_type_enum {
  PRIVATE
  SHARED
  STUDIO
  APARTMENT
}

Enum room_status_enum {
  PENDING
  AVAILABLE
  RENTED
  MAINTENANCE
}

Enum document_type_enum {
  CCCD
  SO_DO
  GPKD
  HOP_DONG
  OTHER
}

Enum preorder_status_enum {
  PENDING
  CONFIRMED
  CANCELLED
  EXPIRED
}

Enum preorder_payment_enum {
  UNPAID
  PAID
  REFUNDED
}

Enum preorder_refund_enum {
  NOT_APPLICABLE
  ELIGIBLE
  REFUNDED
  NOT_REFUNDABLE
}

Enum rental_period_status_enum {
  ACTIVE
  COMPLETED
  CANCELLED
  OVERDUE
}

Enum transaction_type_enum {
  DEPOSIT
  WITHDRAW
  TRANSFER
  PREORDER
  REFUND
  PAYMENT
}

Enum transaction_status_enum {
  PENDING
  SUCCESS
  FAILED
  CANCELLED
}

Enum payment_purpose_enum {
  WALLET_TOPUP
  PREORDER_DEPOSIT
  VIP_PURCHASE
}

Enum review_status_enum {
  PENDING
  APPROVED
  REJECTED
  HIDDEN
}

Enum report_status_enum {
  PENDING
  APPROVED
  REJECTED
  DISMISSED
}

Enum report_target_type_enum {
  USER
  ROOM
  RENTAL
  REVIEW
  BOOKING
}

Enum queue_status_enum {
  OPEN
  IN_PROGRESS
  RESOLVED
  ESCALATED
  EXPIRED
}

Enum match_status_enum {
  PENDING
  ACCEPTED
  REJECTED
  BLOCKED
}

Enum blog_post_status_enum {
  DRAFT
  PUBLISHED
  ARCHIVED
}

// --- TABLES ---

// 1. Phân hệ User & Auth
Table users {
  id uuid [pk, default: `gen_random_uuid()`]
  email varchar(255) [unique, not null]
  password_hash varchar(255) [not null]
  full_name varchar(100) [not null]
  phone varchar(20)
  avatar_url text
  gender varchar(20) [default: 'OTHER']
  birth_year smallint
  role user_role_enum [default: 'TENANT', not null]
  status user_status_enum [default: 'ACTIVE', not null]
  is_vip boolean [default: false]
  vip_expires_at timestamp
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]

  indexes {
    role [name: 'idx_users_role']
    email [name: 'idx_users_email']
  }
}

Table refresh_tokens {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [not null]
  token_hash varchar(128) [not null]
  is_revoked boolean [default: false]
  expires_at timestamp [not null]
  user_agent varchar(500)
  ip_address varchar(45)
  created_at timestamp [default: `now()`]
  last_used_at timestamp

  indexes {
    user_id [name: 'idx_refresh_tokens_user']
  }
}

Table citizen_card_verifications {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [not null]
  citizen_card_number varchar(20) [not null]
  front_image_url text [not null]
  back_image_url text [not null]
  status citizen_card_status_enum [default: 'PENDING', not null]
  review_note text
  submitted_at timestamp [default: `now()`]
  reviewed_at timestamp
  reviewed_by uuid

  indexes {
    user_id [name: 'idx_cccd_user']
    status [name: 'idx_cccd_status']
  }
}

// 2. Phân hệ Hồ sơ Lối sống & Nhu cầu ghép phòng
Table lifestyle_profiles {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [unique, not null]
  smoking boolean [default: false]
  drinking boolean [default: false]
  pets_allowed boolean [default: false]
  work_from_home boolean [default: false]
  sleep_schedule varchar(50)
  bedtime varchar(20)
  wake_time varchar(20)
  cleanliness varchar(50)
  noise_tolerance varchar(50)
  cooking_frequency varchar(50)
  guest_frequency varchar(50)
  social_level varchar(50)
  personality_type varchar(20)
  occupation_type varchar(50)
  quiet_hours_preference varchar(50)
  temperature_preference varchar(20)
  deal_breakers text
  move_in_date date
  preferred_lease_months integer
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
}

Table interests {
  id uuid [pk, default: `gen_random_uuid()`]
  name varchar(100) [unique, not null]
  category varchar(50)
}

Table user_interests {
  user_id uuid [not null]
  interest_id uuid [not null]

  indexes {
    (user_id, interest_id) [pk]
  }
}

Table languages {
  id uuid [pk, default: `gen_random_uuid()`]
  code varchar(10) [unique, not null]
  name varchar(50) [not null]
}

Table user_languages {
  user_id uuid [not null]
  language_id uuid [not null]

  indexes {
    (user_id, language_id) [pk]
  }
}

Table user_preferences {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [unique, not null]
  budget_min decimal(12,2)
  budget_max decimal(12,2)
  preferred_gender varchar(20)
  preferred_roommate_age_min integer
  preferred_roommate_age_max integer
  room_type room_type_enum
  max_distance_km decimal(6,2)
  lifestyle_match_weight decimal(3,2) [default: 0.70]
  pet_friendly boolean [default: false]
  transport_nearby boolean [default: false]
  safety_priority integer [default: 1]
  move_in_date_min date
  move_in_date_max date
  preferred_lease_months integer
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
}

Table user_preference_districts {
  id uuid [pk, default: `gen_random_uuid()`]
  preference_id uuid [not null]
  city varchar(100) [not null]
  district varchar(100) [not null]

  indexes {
    (preference_id, city, district) [unique]
  }
}

Table user_preference_amenities {
  preference_id uuid [not null]
  amenity_id uuid [not null]
  is_must_have boolean [default: false]

  indexes {
    (preference_id, amenity_id) [pk]
  }
}

Table roommate_matches {
  id uuid [pk, default: `gen_random_uuid()`]
  requester_id uuid [not null]
  target_id uuid [not null]
  compatibility_score decimal(5,2)
  status match_status_enum [default: 'PENDING', not null]
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]

  indexes {
    (requester_id, target_id) [unique]
  }
}

// 3. Phân hệ Bất động sản & Phòng trọ
Table locations {
  id uuid [pk, default: `gen_random_uuid()`]
  address text [not null]
  district varchar(100) [not null]
  city varchar(100) [not null]
  latitude double [note: 'WGS84 Lat']
  longitude double [note: 'WGS84 Lng']
  created_at timestamp [default: `now()`]

  indexes {
    (city, district) [name: 'idx_locations_city_district']
  }
}

Table rentals {
  id uuid [pk, default: `gen_random_uuid()`]
  owner_id uuid [not null]
  location_id uuid [not null]
  title varchar(200) [not null]
  summary varchar(500)
  description text
  property_type property_type_enum [default: 'boarding_house', not null]
  available_rooms integer [default: 0, not null]
  status rental_status_enum [default: 'PENDING', not null]
  moderated_by uuid
  moderated_at timestamp
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]

  indexes {
    owner_id [name: 'idx_rentals_owner']
    status [name: 'idx_rentals_status']
    location_id [name: 'idx_rentals_location']
  }
}

Table rental_images {
  id uuid [pk, default: `gen_random_uuid()`]
  rental_id uuid [not null]
  image_url text [not null]
  display_order smallint [default: 0]
  created_at timestamp [default: `now()`]
}

Table rental_documents {
  id uuid [pk, default: `gen_random_uuid()`]
  rental_id uuid [not null]
  document_type document_type_enum [not null]
  image_url text [not null]
  status citizen_card_status_enum [default: 'PENDING', not null]
  note text
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]

  indexes {
    rental_id [name: 'idx_rental_docs_rental']
    status [name: 'idx_rental_docs_status']
  }
}

Table rooms {
  id uuid [pk, default: `gen_random_uuid()`]
  rental_id uuid [not null]
  room_name varchar(100) [not null]
  title varchar(200) [not null]
  description text
  room_type room_type_enum [default: 'PRIVATE', not null]
  price decimal(12,2) [not null]
  size_m2 decimal(8,2)
  max_occupants integer [default: 1, not null]
  status room_status_enum [default: 'PENDING', not null]
  search_count integer [default: 0]
  moderated_by uuid
  moderated_at timestamp
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]

  indexes {
    rental_id [name: 'idx_rooms_rental']
    status [name: 'idx_rooms_status']
    price [name: 'idx_rooms_price']
  }
}

Table room_images {
  id uuid [pk, default: `gen_random_uuid()`]
  room_id uuid [not null]
  image_url text [not null]
  is_primary boolean [default: false]
  created_at timestamp [default: `now()`]

  indexes {
    room_id [name: 'idx_room_images_room']
  }
}

Table amenities {
  id uuid [pk, default: `gen_random_uuid()`]
  name varchar(100) [unique, not null]
  icon varchar(100)
}

Table room_amenities {
  room_id uuid [not null]
  amenity_id uuid [not null]

  indexes {
    (room_id, amenity_id) [pk]
  }
}

Table favorite_rooms {
  user_id uuid [not null]
  room_id uuid [not null]
  created_at timestamp [default: `now()`]

  indexes {
    (user_id, room_id) [pk]
  }
}

// 4. Phân hệ Đặt cọc & Kỳ thuê thực tế
Table preorders {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [not null]
  room_id uuid [not null]
  deposit_amount decimal(12,2) [not null]
  status preorder_status_enum [default: 'PENDING', not null]
  payment_status preorder_payment_enum [default: 'UNPAID', not null]
  cancel_reason varchar(255)
  refund_status preorder_refund_enum [default: 'NOT_APPLICABLE']
  refund_amount decimal(12,2) [default: 0]
  refunded_at timestamp
  commission_rate_bps integer [default: 500]
  platform_fee_amount decimal(12,2) [default: 0]
  landlord_payout_amount decimal(12,2) [default: 0]
  payout_at timestamp
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]

  indexes {
    user_id [name: 'idx_preorders_user']
    room_id [name: 'idx_preorders_room']
    status [name: 'idx_preorders_status']
  }
}

Table room_rental_periods {
  id uuid [pk, default: `gen_random_uuid()`]
  room_id uuid [not null]
  user_id uuid [not null]
  preorder_id uuid [unique]
  start_date date [not null]
  end_date date
  actual_price decimal(12,2) [not null]
  deposit decimal(12,2) [default: 0]
  status rental_period_status_enum [default: 'ACTIVE', not null]
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]

  indexes {
    room_id [name: 'idx_rental_periods_room']
    user_id [name: 'idx_rental_periods_user']
    status [name: 'idx_rental_periods_status']
  }
}

// 5. Phân hệ Tài chính, Ví & Cổng thanh toán
Table wallets {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [unique, not null]
  balance decimal(14,2) [default: 0, not null]
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
}

Table wallet_transactions {
  id uuid [pk, default: `gen_random_uuid()`]
  wallet_id uuid [not null]
  transaction_type transaction_type_enum [not null]
  amount decimal(14,2) [not null]
  status transaction_status_enum [default: 'PENDING', not null]
  description text
  ref_type varchar(50)
  ref_id uuid
  refund_for_txn_id uuid
  created_at timestamp [default: `now()`]

  indexes {
    wallet_id [name: 'idx_wallet_tx_wallet']
    status [name: 'idx_wallet_tx_status']
  }
}

Table payment_orders {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [not null]
  order_code varchar(50) [unique, not null]
  amount decimal(14,2) [not null]
  purpose payment_purpose_enum [not null]
  status transaction_status_enum [default: 'PENDING', not null]
  ref_type varchar(50)
  ref_id uuid
  transaction_no varchar(100)
  bank_code varchar(30)
  paid_at timestamp
  raw_ipn_payload jsonb
  refund_status varchar(30) [default: 'NOT_REQUESTED']
  refund_amount decimal(14,2)
  refund_reason varchar(255)
  refund_requested_by uuid
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]

  indexes {
    order_code [name: 'idx_payment_orders_code']
    user_id [name: 'idx_payment_orders_user']
  }
}

Table platform_ledger_entries {
  id uuid [pk, default: `gen_random_uuid()`]
  entry_type varchar(50) [not null]
  amount decimal(14,2) [not null]
  ref_type varchar(50) [not null]
  ref_id uuid [not null]
  created_by uuid
  created_at timestamp [default: `now()`]

  indexes {
    (entry_type, ref_type, ref_id) [unique, name: 'uq_ledger_idempotency']
  }
}

// 6. Phân hệ Gói VIP
Table vip_packages {
  id uuid [pk, default: `gen_random_uuid()`]
  name varchar(100) [not null]
  duration_days integer [not null]
  price decimal(12,2) [not null]
  description text
  target_role user_role_enum [not null]
  is_active boolean [default: true]
  created_at timestamp [default: `now()`]
}

Table user_vip_purchases {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [not null]
  package_id uuid [not null]
  price_paid decimal(12,2) [not null]
  start_date timestamp [not null]
  end_date timestamp [not null]
  created_at timestamp [default: `now()`]

  indexes {
    user_id [name: 'idx_vip_purchases_user']
    end_date [name: 'idx_vip_purchases_end']
  }
}

// 7. Phân hệ Đánh giá 3 chiều
Table feedback {
  id uuid [pk, default: `gen_random_uuid()`]
  rental_period_id uuid [not null]
  user_id uuid [not null]
  room_id uuid [not null]
  rating smallint [not null]
  cleanliness_rating smallint
  location_rating smallint
  value_rating smallint
  landlord_rating smallint
  comment text
  landlord_reply text
  replied_at timestamp
  status review_status_enum [default: 'PENDING', not null]
  reviewed_by uuid
  moderator_note text
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]

  indexes {
    (user_id, rental_period_id) [unique, name: 'uq_feedback_user_period']
    room_id [name: 'idx_feedback_room']
    status [name: 'idx_feedback_status']
  }
}

Table tenant_reviews {
  id uuid [pk, default: `gen_random_uuid()`]
  rental_period_id uuid [not null]
  reviewer_id uuid [not null]
  reviewee_id uuid [not null]
  rating smallint [not null]
  payment_punctuality_rating smallint
  property_care_rating smallint
  communication_rating smallint
  comment text
  tenant_reply text
  replied_at timestamp
  status review_status_enum [default: 'PENDING', not null]
  reviewed_by uuid
  moderator_note text
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]

  indexes {
    (reviewer_id, rental_period_id) [unique, name: 'uq_tenant_reviews_reviewer_period']
    reviewee_id [name: 'idx_tenant_reviews_reviewee']
  }
}

Table roommate_ratings {
  id uuid [pk, default: `gen_random_uuid()`]
  rental_period_id uuid [not null]
  reviewer_id uuid [not null]
  target_id uuid [not null]
  overall_rating smallint [not null]
  comment text
  created_at timestamp [default: `now()`]

  indexes {
    (reviewer_id, target_id, rental_period_id) [unique]
  }
}

// 8. Phân hệ Kiểm duyệt & Báo cáo
Table reports {
  id uuid [pk, default: `gen_random_uuid()`]
  reporter_id uuid [not null]
  target_type report_target_type_enum [not null]
  target_id uuid [not null]
  reason varchar(100) [not null]
  description text
  status report_status_enum [default: 'PENDING', not null]
  reviewed_by uuid
  moderator_note text
  reviewed_at timestamp
  created_at timestamp [default: `now()`]

  indexes {
    (reporter_id, target_type, target_id) [unique]
    status [name: 'idx_reports_status']
  }
}

Table moderation_queue {
  id uuid [pk, default: `gen_random_uuid()`]
  target_type varchar(30) [not null]
  target_id uuid [not null]
  priority varchar(20) [default: 'NORMAL', not null]
  category varchar(50) [not null]
  status queue_status_enum [default: 'OPEN', not null]
  assigned_to uuid
  assigned_at timestamp
  due_by timestamp
  resolved_at timestamp
  created_at timestamp [default: `now()`]

  indexes {
    (status, priority) [name: 'idx_mod_queue_status_prio']
    assigned_to [name: 'idx_mod_queue_assigned']
  }
}

Table moderator_logs {
  id uuid [pk, default: `gen_random_uuid()`]
  moderator_id uuid [not null]
  target_type varchar(30) [not null]
  target_id uuid [not null]
  action varchar(50) [not null]
  previous_status varchar(30)
  new_status varchar(30)
  reason text
  metadata jsonb
  created_at timestamp [default: `now()`]

  indexes {
    moderator_id [name: 'idx_mod_logs_moderator']
    created_at [name: 'idx_mod_logs_created']
  }
}

Table user_warnings {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [not null]
  issued_by uuid [not null]
  level varchar(30) [default: 'WARNING', not null]
  reason text [not null]
  expires_at timestamp
  acknowledged boolean [default: false]
  created_at timestamp [default: `now()`]

  indexes {
    user_id [name: 'idx_user_warnings_user']
  }
}

Table document_access_logs {
  id uuid [pk, default: `gen_random_uuid()`]
  document_id uuid [not null]
  user_id uuid [not null]
  action varchar(50) [not null]
  ip_address varchar(45)
  accessed_at timestamp [default: `now()`]

  indexes {
    document_id [name: 'idx_doc_access_doc']
    user_id [name: 'idx_doc_access_user']
  }
}

// 9. Phân hệ Blog
Table blog_categories {
  id uuid [pk, default: `gen_random_uuid()`]
  name varchar(120) [unique, not null]
  slug varchar(150) [unique, not null]
  created_at timestamp [default: `now()`]
}

Table blog_posts {
  id uuid [pk, default: `gen_random_uuid()`]
  title varchar(200) [not null]
  slug varchar(220) [unique, not null]
  excerpt varchar(500)
  content text [not null]
  cover_image_url text
  status blog_post_status_enum [default: 'DRAFT', not null]
  author_id uuid [not null]
  category_id uuid
  published_at timestamp
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]

  indexes {
    (status, published_at) [name: 'idx_blog_posts_pub']
    category_id [name: 'idx_blog_posts_cat']
  }
}

Table blog_tags {
  id uuid [pk, default: `gen_random_uuid()`]
  name varchar(120) [unique, not null]
  slug varchar(150) [unique, not null]
}

Table blog_post_tags {
  post_id uuid [not null]
  tag_id uuid [not null]

  indexes {
    (post_id, tag_id) [pk]
  }
}

// 10. Phân hệ Chat, Thông báo, Tương tác & AI
Table messages {
  id uuid [pk, default: `gen_random_uuid()`]
  sender_id uuid [not null]
  receiver_id uuid [not null]
  content text [not null]
  message_type varchar(20) [default: 'TEXT', not null]
  status varchar(20) [default: 'SENT', not null]
  created_at timestamp [default: `now()`]

  indexes {
    receiver_id [name: 'idx_messages_receiver']
    (sender_id, receiver_id) [name: 'idx_messages_thread']
  }
}

Table notifications {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [not null]
  type varchar(50) [not null]
  title varchar(200) [not null]
  body text
  status varchar(20) [default: 'UNREAD', not null]
  related_entity_type varchar(50)
  related_entity_id uuid
  created_at timestamp [default: `now()`]

  indexes {
    user_id [name: 'idx_notifications_user']
  }
}

Table clip_vectors {
  id uuid [pk, default: `gen_random_uuid()`]
  room_image_id uuid [not null]
  model varchar(50) [default: 'CLIP']
  model_version varchar(50) [default: 'ViT-B/32']
  dimensions integer [default: 512, not null]
  created_at timestamp [default: `now()`]
}

Table room_text_embeddings {
  id uuid [pk, default: `gen_random_uuid()`]
  room_id uuid [unique, not null]
  content text [not null]
  embedding text
  created_at timestamp [default: `now()`]
}

Table user_room_interactions {
  id uuid [pk, default: `gen_random_uuid()`]
  user_id uuid [not null]
  room_id uuid [not null]
  interaction_type varchar(50) [not null]
  created_at timestamp [default: `now()`]

  indexes {
    (user_id, room_id) [name: 'idx_interactions_user_room']
    interaction_type [name: 'idx_interactions_type']
  }
}

Table system_settings {
  id uuid [pk, default: `gen_random_uuid()`]
  key varchar(100) [unique, not null]
  value_json jsonb [not null]
  updated_by uuid
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
}

// --- RELATIONSHIPS (REFS) ---

// Auth & Profiles
Ref: refresh_tokens.user_id > users.id [delete: cascade]
Ref: citizen_card_verifications.user_id > users.id [delete: cascade]
Ref: citizen_card_verifications.reviewed_by > users.id [delete: set null]
Ref: lifestyle_profiles.user_id - users.id [delete: cascade]
Ref: user_interests.user_id > users.id [delete: cascade]
Ref: user_interests.interest_id > interests.id [delete: cascade]
Ref: user_languages.user_id > users.id [delete: cascade]
Ref: user_languages.language_id > languages.id [delete: cascade]
Ref: user_preferences.user_id - users.id [delete: cascade]
Ref: user_preference_districts.preference_id > user_preferences.id [delete: cascade]
Ref: user_preference_amenities.preference_id > user_preferences.id [delete: cascade]
Ref: user_preference_amenities.amenity_id > amenities.id [delete: cascade]
Ref: roommate_matches.requester_id > users.id [delete: cascade]
Ref: roommate_matches.target_id > users.id [delete: cascade]

// Rentals & Rooms
Ref: rentals.owner_id > users.id [delete: cascade]
Ref: rentals.location_id > locations.id [delete: restrict]
Ref: rentals.moderated_by > users.id [delete: set null]
Ref: rental_images.rental_id > rentals.id [delete: cascade]
Ref: rental_documents.rental_id > rentals.id [delete: cascade]
Ref: rooms.rental_id > rentals.id [delete: cascade]
Ref: rooms.moderated_by > users.id [delete: set null]
Ref: room_images.room_id > rooms.id [delete: cascade]
Ref: room_amenities.room_id > rooms.id [delete: cascade]
Ref: room_amenities.amenity_id > amenities.id [delete: cascade]
Ref: favorite_rooms.user_id > users.id [delete: cascade]
Ref: favorite_rooms.room_id > rooms.id [delete: cascade]

// Preorders & Rental Periods
Ref: preorders.user_id > users.id [delete: restrict]
Ref: preorders.room_id > rooms.id [delete: restrict]
Ref: room_rental_periods.room_id > rooms.id [delete: cascade]
Ref: room_rental_periods.user_id > users.id [delete: restrict]
Ref: room_rental_periods.preorder_id - preorders.id [delete: set null]

// Wallets & Finance
Ref: wallets.user_id - users.id [delete: cascade]
Ref: wallet_transactions.wallet_id > wallets.id [delete: cascade]
Ref: wallet_transactions.refund_for_txn_id > wallet_transactions.id [delete: set null]
Ref: payment_orders.user_id > users.id [delete: cascade]
Ref: payment_orders.refund_requested_by > users.id [delete: set null]
Ref: platform_ledger_entries.created_by > users.id [delete: set null]

// VIP
Ref: user_vip_purchases.user_id > users.id [delete: cascade]
Ref: user_vip_purchases.package_id > vip_packages.id [delete: restrict]

// Reviews & Ratings
Ref: feedback.rental_period_id > room_rental_periods.id [delete: cascade]
Ref: feedback.user_id > users.id [delete: restrict]
Ref: feedback.room_id > rooms.id [delete: cascade]
Ref: feedback.reviewed_by > users.id [delete: set null]
Ref: tenant_reviews.rental_period_id > room_rental_periods.id [delete: cascade]
Ref: tenant_reviews.reviewer_id > users.id [delete: restrict]
Ref: tenant_reviews.reviewee_id > users.id [delete: restrict]
Ref: tenant_reviews.reviewed_by > users.id [delete: set null]
Ref: roommate_ratings.rental_period_id > room_rental_periods.id [delete: cascade]
Ref: roommate_ratings.reviewer_id > users.id [delete: restrict]
Ref: roommate_ratings.target_id > users.id [delete: restrict]

// Moderation & Reports
Ref: reports.reporter_id > users.id [delete: cascade]
Ref: reports.reviewed_by > users.id [delete: set null]
Ref: moderation_queue.assigned_to > users.id [delete: set null]
Ref: moderator_logs.moderator_id > users.id [delete: restrict]
Ref: user_warnings.user_id > users.id [delete: cascade]
Ref: user_warnings.issued_by > users.id [delete: restrict]
Ref: document_access_logs.document_id > rental_documents.id [delete: cascade]
Ref: document_access_logs.user_id > users.id [delete: restrict]

// Blogs
Ref: blog_posts.author_id > users.id [delete: cascade]
Ref: blog_posts.category_id > blog_categories.id [delete: set null]
Ref: blog_post_tags.post_id > blog_posts.id [delete: cascade]
Ref: blog_post_tags.tag_id > blog_tags.id [delete: cascade]

// Communications & AI
Ref: messages.sender_id > users.id [delete: restrict]
Ref: messages.receiver_id > users.id [delete: restrict]
Ref: notifications.user_id > users.id [delete: cascade]
Ref: clip_vectors.room_image_id > room_images.id [delete: cascade]
Ref: room_text_embeddings.room_id - rooms.id [delete: cascade]
Ref: user_room_interactions.user_id > users.id [delete: cascade]
Ref: user_room_interactions.room_id > rooms.id [delete: cascade]
Ref: system_settings.updated_by > users.id [delete: set null]
```

---

## 5. MÃ NGUỒN KHỞI TẠO POSTGRESQL DDL (DATABASE SCHEMA SCRIPT)

Dưới đây là mã SQL khởi tạo hoàn chỉnh cho PostgreSQL (sử dụng được trên Supabase / RDS / Docker PostgreSQL). Script đã thiết lập đầy đủ khóa chính, khóa ngoại, chỉ mục, ràng buộc CHECK và hàm kích hoạt tự động cập nhật thời gian.

```sql
-- Kích hoạt extension UUID và Vector Search
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- CREATE EXTENSION IF NOT EXISTS "vector"; -- Kích hoạt nếu dùng pgvector cho AI Search

-- =========================================================================
-- 1. BẢNG PHÂN HỆ NGƯỜI DÙNG & XÁC THỰC
-- =========================================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    avatar_url TEXT,
    gender VARCHAR(20) DEFAULT 'OTHER',
    birth_year SMALLINT,
    role VARCHAR(30) NOT NULL DEFAULT 'TENANT',
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    is_vip BOOLEAN DEFAULT FALSE,
    vip_expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_email ON users(email);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(128) NOT NULL,
    is_revoked BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP NOT NULL,
    user_agent VARCHAR(500),
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_used_at TIMESTAMP
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at);

CREATE TABLE citizen_card_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    citizen_card_number VARCHAR(20) NOT NULL,
    front_image_url TEXT NOT NULL,
    back_image_url TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    review_note TEXT,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP,
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_cccd_user ON citizen_card_verifications(user_id);
CREATE INDEX idx_cccd_status ON citizen_card_verifications(status);

-- =========================================================================
-- 2. HỒ SƠ LỐI SỐNG & TIÊU CHÍ GHÉP PHÒNG (CHUẨN 1NF, 2NF, 3NF)
-- =========================================================================
CREATE TABLE lifestyle_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    smoking BOOLEAN DEFAULT FALSE,
    drinking BOOLEAN DEFAULT FALSE,
    pets_allowed BOOLEAN DEFAULT FALSE,
    work_from_home BOOLEAN DEFAULT FALSE,
    sleep_schedule VARCHAR(50),
    bedtime VARCHAR(20),
    wake_time VARCHAR(20),
    cleanliness VARCHAR(50),
    noise_tolerance VARCHAR(50),
    cooking_frequency VARCHAR(50),
    guest_frequency VARCHAR(50),
    social_level VARCHAR(50),
    personality_type VARCHAR(20),
    occupation_type VARCHAR(50),
    quiet_hours_preference VARCHAR(50),
    temperature_preference VARCHAR(20),
    deal_breakers TEXT,
    move_in_date DATE,
    preferred_lease_months INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE interests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    category VARCHAR(50)
);

CREATE TABLE user_interests (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    interest_id UUID NOT NULL REFERENCES interests(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, interest_id)
);

CREATE TABLE languages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(50) NOT NULL
);

CREATE TABLE user_languages (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    language_id UUID NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, language_id)
);

CREATE TABLE user_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    budget_min DECIMAL(12,2),
    budget_max DECIMAL(12,2),
    preferred_gender VARCHAR(20),
    preferred_roommate_age_min INTEGER,
    preferred_roommate_age_max INTEGER,
    room_type VARCHAR(30),
    max_distance_km DECIMAL(6,2),
    lifestyle_match_weight DECIMAL(3,2) DEFAULT 0.70,
    pet_friendly BOOLEAN DEFAULT FALSE,
    transport_nearby BOOLEAN DEFAULT FALSE,
    safety_priority INTEGER DEFAULT 1,
    move_in_date_min DATE,
    move_in_date_max DATE,
    preferred_lease_months INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_preference_districts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    preference_id UUID NOT NULL REFERENCES user_preferences(id) ON DELETE CASCADE,
    city VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    CONSTRAINT uq_pref_city_district UNIQUE (preference_id, city, district)
);

CREATE TABLE user_preference_amenities (
    preference_id UUID NOT NULL REFERENCES user_preferences(id) ON DELETE CASCADE,
    amenity_id UUID NOT NULL, -- Tham chiếu tới amenities(id)
    is_must_have BOOLEAN DEFAULT FALSE,
    PRIMARY KEY (preference_id, amenity_id)
);

CREATE TABLE roommate_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    compatibility_score DECIMAL(5,2),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_roommate_pair UNIQUE (requester_id, target_id)
);

-- =========================================================================
-- 3. BẤT ĐỘNG SẢN & PHÒNG TRỌ (CHUẨN 3NF VỚI LOCATIONS RIÊNG)
-- =========================================================================
CREATE TABLE locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    address TEXT NOT NULL,
    district VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_locations_city_district ON locations(city, district);

CREATE TABLE rentals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
    title VARCHAR(200) NOT NULL,
    summary VARCHAR(500),
    description TEXT,
    property_type VARCHAR(30) NOT NULL DEFAULT 'boarding_house',
    available_rooms INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    moderated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    moderated_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_rentals_owner ON rentals(owner_id);
CREATE INDEX idx_rentals_status ON rentals(status);

CREATE TABLE rental_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_id UUID NOT NULL REFERENCES rentals(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    display_order SMALLINT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rental_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_id UUID NOT NULL REFERENCES rentals(id) ON DELETE CASCADE,
    document_type VARCHAR(30) NOT NULL,
    image_url TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_id UUID NOT NULL REFERENCES rentals(id) ON DELETE CASCADE,
    room_name VARCHAR(100) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    room_type VARCHAR(30) NOT NULL DEFAULT 'PRIVATE',
    price DECIMAL(12,2) NOT NULL,
    size_m2 DECIMAL(8,2),
    max_occupants INTEGER NOT NULL DEFAULT 1,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    search_count INTEGER DEFAULT 0,
    moderated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    moderated_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_rooms_rental ON rooms(rental_id);
CREATE INDEX idx_rooms_status_price ON rooms(status, price);

CREATE TABLE room_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE amenities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    icon VARCHAR(100)
);

-- Thêm khóa ngoại cho user_preference_amenities
ALTER TABLE user_preference_amenities
    ADD CONSTRAINT fk_pref_amenity FOREIGN KEY (amenity_id) REFERENCES amenities(id) ON DELETE CASCADE;

CREATE TABLE room_amenities (
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    amenity_id UUID NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
    PRIMARY KEY (room_id, amenity_id)
);

CREATE TABLE favorite_rooms (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, room_id)
);

-- =========================================================================
-- 4. ĐẶT CỌC & HỢP ĐỒNG KỲ THUÊ
-- =========================================================================
CREATE TABLE preorders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
    deposit_amount DECIMAL(12,2) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    payment_status VARCHAR(30) NOT NULL DEFAULT 'UNPAID',
    cancel_reason VARCHAR(255),
    refund_status VARCHAR(30) DEFAULT 'NOT_APPLICABLE',
    refund_amount DECIMAL(12,2) DEFAULT 0,
    refunded_at TIMESTAMP,
    commission_rate_bps INTEGER DEFAULT 500,
    platform_fee_amount DECIMAL(12,2) DEFAULT 0,
    landlord_payout_amount DECIMAL(12,2) DEFAULT 0,
    payout_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_preorders_user ON preorders(user_id);
CREATE INDEX idx_preorders_room ON preorders(room_id);

CREATE TABLE room_rental_periods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    preorder_id UUID UNIQUE REFERENCES preorders(id) ON DELETE SET NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    actual_price DECIMAL(12,2) NOT NULL,
    deposit DECIMAL(12,2) DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_rental_periods_room ON room_rental_periods(room_id);
CREATE INDEX idx_rental_periods_user ON room_rental_periods(user_id);
CREATE INDEX idx_rental_periods_status ON room_rental_periods(status);

-- =========================================================================
-- 5. VÍ ĐIỆN TỬ, CỔNG THANH TOÁN & SỔ CÁI DOANH THU
-- =========================================================================
CREATE TABLE wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    balance DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
    transaction_type VARCHAR(30) NOT NULL,
    amount DECIMAL(14,2) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    description TEXT,
    ref_type VARCHAR(50),
    ref_id UUID,
    refund_for_txn_id UUID REFERENCES wallet_transactions(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_wallet_tx_wallet ON wallet_transactions(wallet_id);
CREATE INDEX idx_wallet_tx_status ON wallet_transactions(status);

CREATE TABLE payment_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    order_code VARCHAR(50) UNIQUE NOT NULL,
    amount DECIMAL(14,2) NOT NULL,
    purpose VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    ref_type VARCHAR(50),
    ref_id UUID,
    transaction_no VARCHAR(100),
    bank_code VARCHAR(30),
    paid_at TIMESTAMP,
    raw_ipn_payload JSONB,
    refund_status VARCHAR(30) DEFAULT 'NOT_REQUESTED',
    refund_amount DECIMAL(14,2),
    refund_reason VARCHAR(255),
    refund_requested_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payment_orders_user ON payment_orders(user_id);

CREATE TABLE platform_ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_type VARCHAR(50) NOT NULL,
    amount DECIMAL(14,2) NOT NULL,
    ref_type VARCHAR(50) NOT NULL,
    ref_id UUID NOT NULL,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_ledger_idempotency UNIQUE (entry_type, ref_type, ref_id)
);

-- =========================================================================
-- 6. GÓI HỘI VIÊN VIP
-- =========================================================================
CREATE TABLE vip_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    duration_days INTEGER NOT NULL,
    price DECIMAL(12,2) NOT NULL,
    description TEXT,
    target_role VARCHAR(20) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_vip_purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    package_id UUID NOT NULL REFERENCES vip_packages(id) ON DELETE RESTRICT,
    price_paid DECIMAL(12,2) NOT NULL,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_vip_purchases_user ON user_vip_purchases(user_id);
CREATE INDEX idx_vip_purchases_end ON user_vip_purchases(end_date);

-- =========================================================================
-- 7. ĐÁNH GIÁ 3 CHIỀU (GẮN LIỀN CHU KỲ THUÊ CHỐNG FAKE REVIEW)
-- =========================================================================
CREATE TABLE feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_period_id UUID NOT NULL REFERENCES room_rental_periods(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    cleanliness_rating SMALLINT CHECK (cleanliness_rating BETWEEN 1 AND 5),
    location_rating SMALLINT CHECK (location_rating BETWEEN 1 AND 5),
    value_rating SMALLINT CHECK (value_rating BETWEEN 1 AND 5),
    landlord_rating SMALLINT CHECK (landlord_rating BETWEEN 1 AND 5),
    comment TEXT,
    landlord_reply TEXT,
    replied_at TIMESTAMP,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    moderator_note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_feedback_user_period UNIQUE (user_id, rental_period_id)
);

CREATE TABLE tenant_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_period_id UUID NOT NULL REFERENCES room_rental_periods(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    reviewee_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    payment_punctuality_rating SMALLINT CHECK (payment_punctuality_rating BETWEEN 1 AND 5),
    property_care_rating SMALLINT CHECK (property_care_rating BETWEEN 1 AND 5),
    communication_rating SMALLINT CHECK (communication_rating BETWEEN 1 AND 5),
    comment TEXT,
    tenant_reply TEXT,
    replied_at TIMESTAMP,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    moderator_note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tenant_reviews_reviewer_period UNIQUE (reviewer_id, rental_period_id)
);

CREATE TABLE roommate_ratings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rental_period_id UUID NOT NULL REFERENCES room_rental_periods(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    target_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    overall_rating SMALLINT NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_roommate_rating UNIQUE (reviewer_id, target_id, rental_period_id)
);

-- =========================================================================
-- 8. KIỂM DUYỆT, BÁO CÁO & BẢO MẬT TÀI LIỆU
-- =========================================================================
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_type VARCHAR(30) NOT NULL,
    target_id UUID NOT NULL,
    reason VARCHAR(100) NOT NULL,
    description TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    moderator_note TEXT,
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_report_reporter_target UNIQUE (reporter_id, target_type, target_id)
);

CREATE TABLE moderation_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_type VARCHAR(30) NOT NULL,
    target_id UUID NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    category VARCHAR(50) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_at TIMESTAMP,
    due_by TIMESTAMP,
    resolved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE moderator_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moderator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    target_type VARCHAR(30) NOT NULL,
    target_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL,
    previous_status VARCHAR(30),
    new_status VARCHAR(30),
    reason TEXT,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_warnings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    issued_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    level VARCHAR(30) NOT NULL DEFAULT 'WARNING',
    reason TEXT NOT NULL,
    expires_at TIMESTAMP,
    acknowledged BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE document_access_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES rental_documents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    action VARCHAR(50) NOT NULL,
    ip_address VARCHAR(45),
    accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================================
-- 9. BLOG & TIN TỨC (CHUẨN 2NF VỚI POST_TAGS)
-- =========================================================================
CREATE TABLE blog_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) UNIQUE NOT NULL,
    slug VARCHAR(150) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE blog_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(220) UNIQUE NOT NULL,
    excerpt VARCHAR(500),
    content TEXT NOT NULL,
    cover_image_url TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id UUID REFERENCES blog_categories(id) ON DELETE SET NULL,
    published_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE blog_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) UNIQUE NOT NULL,
    slug VARCHAR(150) UNIQUE NOT NULL
);

CREATE TABLE blog_post_tags (
    post_id UUID NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES blog_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);

-- =========================================================================
-- 10. CHAT, THÔNG BÁO, TƯƠNG TÁC & VECTƠ AI
-- =========================================================================
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    content TEXT NOT NULL,
    message_type VARCHAR(20) NOT NULL DEFAULT 'TEXT',
    status VARCHAR(20) NOT NULL DEFAULT 'SENT',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_messages_thread ON messages(sender_id, receiver_id);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    body TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'UNREAD',
    related_entity_type VARCHAR(50),
    related_entity_id UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notifications_user_status ON notifications(user_id, status);

CREATE TABLE clip_vectors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_image_id UUID NOT NULL REFERENCES room_images(id) ON DELETE CASCADE,
    model VARCHAR(50) DEFAULT 'CLIP',
    model_version VARCHAR(50) DEFAULT 'ViT-B/32',
    dimensions INTEGER NOT NULL DEFAULT 512,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE room_text_embeddings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID UNIQUE NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    embedding TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_room_interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    interaction_type VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_room_interactions ON user_room_interactions(user_id, room_id, interaction_type);

CREATE TABLE system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key VARCHAR(100) UNIQUE NOT NULL,
    value_json JSONB NOT NULL,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```
