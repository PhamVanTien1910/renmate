# Sơ đồ Tuần tự (Sequence Diagram)

## 1. Đăng ký tài khoản

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'background': '#ffffff',
    'primaryColor': '#ffffff',
    'primaryTextColor': '#000000',
    'primaryBorderColor': '#000000',
    'secondaryColor': '#ffffff',
    'secondaryTextColor': '#000000',
    'secondaryBorderColor': '#000000',
    'tertiaryColor': '#ffffff',
    'tertiaryTextColor': '#000000',
    'tertiaryBorderColor': '#000000',
    'lineColor': '#000000',
    'textColor': '#000000',
    'actorBkg': '#ffffff',
    'actorBorder': '#000000',
    'actorTextColor': '#000000',
    'actorLineColor': '#000000',
    'signalColor': '#000000',
    'signalTextColor': '#000000',
    'labelBoxBkgColor': '#ffffff',
    'labelBoxBorderColor': '#000000',
    'labelTextColor': '#000000',
    'loopTextColor': '#000000',
    'noteBkgColor': '#ffffff',
    'noteTextColor': '#000000',
    'noteBorderColor': '#000000',
    'activationBkgColor': '#f0f0f0',
    'activationBorderColor': '#000000',
    'sequenceNumberColor': '#ffffff'
  }
}}%%
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    User->>FE: Nhập thông tin và nhấn "Đăng ký"
    activate FE
    FE->>BE: POST /auth/register (RegisterRequestDto)
    activate BE

    BE->>BE: Chuẩn hóa và kiểm tra dữ liệu đầu vào
    BE->>DB: Kiểm tra Email tồn tại trong bảng Users
    activate DB
    DB-->>BE: Kết quả kiểm tra (exists)
    deactivate DB

    alt Dữ liệu không hợp lệ hoặc Email đã tồn tại
        BE-->>FE: 400 Bad Request (message)
        FE-->>User: Hiển thị thông báo lỗi
    else Hợp lệ (Email chưa tồn tại)
        BE->>BE: Băm mật khẩu (BCrypt) và gán vai trò
        BE->>DB: Thêm mới bản ghi vào bảng Users
        activate DB
        DB-->>BE: Lưu thành công
        deactivate DB

        BE->>BE: Sinh JWT Access Token
        BE-->>FE: 201 Created (user, accessToken)
        FE-->>User: Thông báo thành công và chuyển sang /login
    end

    deactivate BE
    deactivate FE
```

## 2. Đăng nhập tài khoản

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'background': '#ffffff',
    'primaryColor': '#ffffff',
    'primaryTextColor': '#000000',
    'primaryBorderColor': '#000000',
    'secondaryColor': '#ffffff',
    'secondaryTextColor': '#000000',
    'secondaryBorderColor': '#000000',
    'tertiaryColor': '#ffffff',
    'tertiaryTextColor': '#000000',
    'tertiaryBorderColor': '#000000',
    'lineColor': '#000000',
    'textColor': '#000000',
    'actorBkg': '#ffffff',
    'actorBorder': '#000000',
    'actorTextColor': '#000000',
    'actorLineColor': '#000000',
    'signalColor': '#000000',
    'signalTextColor': '#000000',
    'labelBoxBkgColor': '#ffffff',
    'labelBoxBorderColor': '#000000',
    'labelTextColor': '#000000',
    'loopTextColor': '#000000',
    'noteBkgColor': '#ffffff',
    'noteTextColor': '#000000',
    'noteBorderColor': '#000000',
    'activationBkgColor': '#f0f0f0',
    'activationBorderColor': '#000000',
    'sequenceNumberColor': '#ffffff'
  }
}}%%
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    User->>FE: Nhập Email, Mật khẩu và nhấn "Đăng nhập"
    activate FE
    FE->>BE: POST /auth/login (email, password)
    activate BE

    BE->>DB: Truy vấn User theo Email
    activate DB
    DB-->>BE: Thông tin User hoặc null
    deactivate DB

    BE->>BE: Kiểm tra mật khẩu (BCrypt) và trạng thái

    alt Sai thông tin hoặc tài khoản bị khóa
        BE-->>FE: 401 Unauthorized / 403 Forbidden
        FE-->>User: Hiển thị thông báo lỗi
    else Hợp lệ (ACTIVE)
        BE->>BE: Sinh JWT Access Token
        BE-->>FE: 200 OK (accessToken, user)
        FE->>FE: Lưu token vào localStorage
        FE-->>User: Chuyển hướng vào trang chính theo vai trò
    end

    deactivate BE
    deactivate FE
```

## 3. Tìm kiếm và xem chi tiết phòng

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'background': '#ffffff',
    'primaryColor': '#ffffff',
    'primaryTextColor': '#000000',
    'primaryBorderColor': '#000000',
    'secondaryColor': '#ffffff',
    'secondaryTextColor': '#000000',
    'secondaryBorderColor': '#000000',
    'tertiaryColor': '#ffffff',
    'tertiaryTextColor': '#000000',
    'tertiaryBorderColor': '#000000',
    'lineColor': '#000000',
    'textColor': '#000000',
    'actorBkg': '#ffffff',
    'actorBorder': '#000000',
    'actorTextColor': '#000000',
    'actorLineColor': '#000000',
    'signalColor': '#000000',
    'signalTextColor': '#000000',
    'labelBoxBkgColor': '#ffffff',
    'labelBoxBorderColor': '#000000',
    'labelTextColor': '#000000',
    'loopTextColor': '#000000',
    'noteBkgColor': '#ffffff',
    'noteTextColor': '#000000',
    'noteBorderColor': '#000000',
    'activationBkgColor': '#f0f0f0',
    'activationBorderColor': '#000000',
    'sequenceNumberColor': '#ffffff'
  }
}}%%
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    User->>FE: Nhập bộ lọc và nhấn "Tìm kiếm"
    activate FE
    FE->>BE: GET /public/search (RoomFilterDto)
    activate BE

    BE->>DB: Truy vấn danh sách phòng theo bộ lọc
    activate DB
    DB-->>BE: Danh sách Room và tổng số bản ghi
    deactivate DB

    BE-->>FE: 200 OK (danh sách phòng)
    deactivate BE
    FE-->>User: Hiển thị danh sách phòng phù hợp
    deactivate FE

    User->>FE: Chọn một phòng để xem chi tiết
    activate FE
    FE->>BE: GET /rooms/{id}
    activate BE

    BE->>DB: Truy vấn chi tiết Room, Rental và chủ trọ
    activate DB
    DB-->>BE: Chi tiết Room hoặc null
    deactivate DB

    alt Không tìm thấy phòng
        BE-->>FE: 404 Not Found
        FE-->>User: Hiển thị thông báo không tìm thấy
    else Tìm thấy phòng
        BE-->>FE: 200 OK (RoomDetailDto)
        FE-->>User: Hiển thị trang chi tiết phòng
    end

    deactivate BE
    deactivate FE
```

## 4. Đăng tin phòng trọ

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'background': '#ffffff',
    'primaryColor': '#ffffff',
    'primaryTextColor': '#000000',
    'primaryBorderColor': '#000000',
    'secondaryColor': '#ffffff',
    'secondaryTextColor': '#000000',
    'secondaryBorderColor': '#000000',
    'tertiaryColor': '#ffffff',
    'tertiaryTextColor': '#000000',
    'tertiaryBorderColor': '#000000',
    'lineColor': '#000000',
    'textColor': '#000000',
    'actorBkg': '#ffffff',
    'actorBorder': '#000000',
    'actorTextColor': '#000000',
    'actorLineColor': '#000000',
    'signalColor': '#000000',
    'signalTextColor': '#000000',
    'labelBoxBkgColor': '#ffffff',
    'labelBoxBorderColor': '#000000',
    'labelTextColor': '#000000',
    'loopTextColor': '#000000',
    'noteBkgColor': '#ffffff',
    'noteTextColor': '#000000',
    'noteBorderColor': '#000000',
    'activationBkgColor': '#f0f0f0',
    'activationBorderColor': '#000000',
    'sequenceNumberColor': '#ffffff'
  }
}}%%
sequenceDiagram
    autonumber
    actor Landlord as Chủ trọ
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    Landlord->>FE: Nhập thông tin phòng và nhấn "Tạo phòng"
    activate FE
    FE->>FE: Kiểm tra dữ liệu hợp lệ
    FE->>BE: POST /rooms (CreateRoomPostDto)
    activate BE

    BE->>DB: Kiểm tra thông tin khu trọ (Rental)
    activate DB
    DB-->>BE: Thông tin Rental
    deactivate DB

    alt Khu trọ chưa duyệt hoặc không hợp lệ
        BE-->>FE: 400 Bad Request (message)
        FE-->>Landlord: Hiển thị thông báo lỗi
    else Khu trọ hợp lệ (ACTIVE)
        BE->>DB: Lưu Room, ảnh, tiện ích và cập nhật Rental
        activate DB
        DB-->>BE: Lưu thành công
        deactivate DB

        BE-->>FE: 200 OK (thông tin phòng mới)
        FE-->>Landlord: Chuyển về danh sách phòng
    end

    deactivate BE
    deactivate FE
```

## 5. Kiểm duyệt bài đăng phòng

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'background': '#ffffff',
    'primaryColor': '#ffffff',
    'primaryTextColor': '#000000',
    'primaryBorderColor': '#000000',
    'secondaryColor': '#ffffff',
    'secondaryTextColor': '#000000',
    'secondaryBorderColor': '#000000',
    'tertiaryColor': '#ffffff',
    'tertiaryTextColor': '#000000',
    'tertiaryBorderColor': '#000000',
    'lineColor': '#000000',
    'textColor': '#000000',
    'actorBkg': '#ffffff',
    'actorBorder': '#000000',
    'actorTextColor': '#000000',
    'actorLineColor': '#000000',
    'signalColor': '#000000',
    'signalTextColor': '#000000',
    'labelBoxBkgColor': '#ffffff',
    'labelBoxBorderColor': '#000000',
    'labelTextColor': '#000000',
    'loopTextColor': '#000000',
    'noteBkgColor': '#ffffff',
    'noteTextColor': '#000000',
    'noteBorderColor': '#000000',
    'activationBkgColor': '#f0f0f0',
    'activationBorderColor': '#000000',
    'sequenceNumberColor': '#ffffff'
  }
}}%%
sequenceDiagram
    autonumber
    actor Mod as Kiểm duyệt viên
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    Mod->>FE: Mở trang kiểm duyệt bài đăng phòng
    activate FE
    FE->>BE: GET /moderator/rooms
    activate BE
    BE->>BE: Kiểm tra quyền MODERATOR / ADMIN
    BE->>DB: Truy vấn danh sách bài đăng phòng
    activate DB
    DB-->>BE: Danh sách Room
    deactivate DB
    BE-->>FE: 200 OK (danh sách bài đăng)
    deactivate BE
    FE-->>Mod: Hiển thị danh sách và chi tiết bài đăng
    deactivate FE

    Mod->>FE: Nhập ghi chú và chọn "Duyệt" hoặc "Từ chối"
    activate FE
    FE->>BE: PUT /moderator/rooms/{id}/moderate (decision, note)
    activate BE

    BE->>DB: Truy vấn Room theo roomId
    activate DB
    DB-->>BE: Thông tin Room hoặc null
    deactivate DB

    alt Không tìm thấy phòng hoặc quyết định sai
        BE-->>FE: 404 Not Found / 400 Bad Request
        FE-->>Mod: Hiển thị thông báo lỗi
    else Hợp lệ (approved / rejected)
        BE->>BE: Đổi trạng thái (AVAILABLE / MAINTENANCE)
        BE->>DB: Cập nhật Room, Queue và ghi ModeratorLog
        activate DB
        DB-->>BE: Lưu thành công
        deactivate DB

        BE-->>FE: 200 OK (ModerateRoomResultDto)
        FE-->>Mod: Cập nhật trạng thái bài đăng trên giao diện
    end

    deactivate BE
    deactivate FE
```

## 6. Đặt cọc phòng bằng ví

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'background': '#ffffff',
    'primaryColor': '#ffffff',
    'primaryTextColor': '#000000',
    'primaryBorderColor': '#000000',
    'secondaryColor': '#ffffff',
    'secondaryTextColor': '#000000',
    'secondaryBorderColor': '#000000',
    'tertiaryColor': '#ffffff',
    'tertiaryTextColor': '#000000',
    'tertiaryBorderColor': '#000000',
    'lineColor': '#000000',
    'textColor': '#000000',
    'actorBkg': '#ffffff',
    'actorBorder': '#000000',
    'actorTextColor': '#000000',
    'actorLineColor': '#000000',
    'signalColor': '#000000',
    'signalTextColor': '#000000',
    'labelBoxBkgColor': '#ffffff',
    'labelBoxBorderColor': '#000000',
    'labelTextColor': '#000000',
    'loopTextColor': '#000000',
    'noteBkgColor': '#ffffff',
    'noteTextColor': '#000000',
    'noteBorderColor': '#000000',
    'activationBkgColor': '#f0f0f0',
    'activationBorderColor': '#000000',
    'sequenceNumberColor': '#ffffff'
  }
}}%%
sequenceDiagram
    autonumber
    actor Tenant as Người thuê
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    Tenant->>FE: Nhấn "Đặt cọc giữ phòng"
    activate FE
    FE->>BE: GET /wallet
    activate BE
    BE->>DB: Truy vấn ví của người thuê (Wallets)
    activate DB
    DB-->>BE: Thông tin Wallet (balance)
    deactivate DB
    BE-->>FE: 200 OK (số dư ví)
    deactivate BE
    FE-->>Tenant: Hiển thị Modal đặt cọc kèm số dư ví
    deactivate FE

    Tenant->>FE: Chọn phương thức Ví và xác nhận đặt cọc
    activate FE
    FE->>BE: POST /preorders/deposit/pay (roomId, amount, WALLET)
    activate BE

    BE->>DB: Truy vấn thông tin Room và Wallet
    activate DB
    DB-->>BE: Thông tin Room và Wallet
    deactivate DB

    alt Phòng không tồn tại hoặc số dư ví không đủ
        BE-->>FE: ApiResponse.Fail (thông báo lỗi)
        FE-->>Tenant: Hiển thị lỗi không đủ số dư
    else Đủ số dư ví
        BE->>BE: Trừ số dư ví, tạo Preorder (PAID) và giao dịch
        BE->>DB: Cập nhật Wallet, lưu Preorder và WalletTransaction
        activate DB
        DB-->>BE: Lưu thành công
        deactivate DB

        BE-->>FE: 200 OK (PreorderResultDto)
        FE-->>Tenant: Thông báo thành công và chuyển tới trang kết quả
    end

    deactivate BE
    deactivate FE
```

## 7. Chủ trọ xử lý cho thuê

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'background': '#ffffff',
    'primaryColor': '#ffffff',
    'primaryTextColor': '#000000',
    'primaryBorderColor': '#000000',
    'secondaryColor': '#ffffff',
    'secondaryTextColor': '#000000',
    'secondaryBorderColor': '#000000',
    'tertiaryColor': '#ffffff',
    'tertiaryTextColor': '#000000',
    'tertiaryBorderColor': '#000000',
    'lineColor': '#000000',
    'textColor': '#000000',
    'actorBkg': '#ffffff',
    'actorBorder': '#000000',
    'actorTextColor': '#000000',
    'actorLineColor': '#000000',
    'signalColor': '#000000',
    'signalTextColor': '#000000',
    'labelBoxBkgColor': '#ffffff',
    'labelBoxBorderColor': '#000000',
    'labelTextColor': '#000000',
    'loopTextColor': '#000000',
    'noteBkgColor': '#ffffff',
    'noteTextColor': '#000000',
    'noteBorderColor': '#000000',
    'activationBkgColor': '#f0f0f0',
    'activationBorderColor': '#000000',
    'sequenceNumberColor': '#ffffff'
  }
}}%%
sequenceDiagram
    autonumber
    actor Landlord as Chủ trọ
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    Landlord->>FE: Mở trang quản lý yêu cầu đặt cọc
    activate FE
    FE->>BE: GET /preorders/landlord
    activate BE
    BE->>DB: Truy vấn danh sách Preorder của chủ trọ
    activate DB
    DB-->>BE: Danh sách Preorder
    deactivate DB
    BE-->>FE: 200 OK (danh sách yêu cầu)
    deactivate BE
    FE-->>Landlord: Hiển thị danh sách yêu cầu chờ xử lý
    deactivate FE

    alt Chủ trọ từ chối yêu cầu
        Landlord->>FE: Chọn "Từ chối" yêu cầu đặt cọc
        activate FE
        FE->>BE: PATCH /preorders/{id}/reject (reason)
        activate BE
        BE->>DB: Cập nhật Preorder sang CANCELLED
        activate DB
        DB-->>BE: Lưu thành công
        deactivate DB
        BE-->>FE: 200 OK
        deactivate BE
        FE-->>Landlord: Cập nhật trạng thái đã từ chối
        deactivate FE
    else Chủ trọ chấp nhận cho thuê
        Landlord->>FE: Chọn "Xác nhận" yêu cầu đặt cọc
        activate FE
        FE->>BE: PATCH /preorders/{id}/confirm
        activate BE
        BE->>DB: Cập nhật Preorder (CONFIRMED) và Room (RENTED)
        activate DB
        DB-->>BE: Lưu thành công
        deactivate DB
        BE-->>FE: 200 OK
        deactivate BE
        FE-->>Landlord: Thông báo duyệt yêu cầu thành công
        deactivate FE

        opt Tạo hợp đồng / kỳ thuê phòng
            Landlord->>FE: Chọn người thuê, kỳ hạn và tạo hợp đồng
            activate FE
            FE->>BE: POST /rooms/{roomId}/contracts (CreateRoomContractDto)
            activate BE
            BE->>DB: Lưu RoomRentalPeriod, cập nhật Room và tạo Notification
            activate DB
            DB-->>BE: Lưu thành công
            deactivate DB
            BE-->>FE: 200 OK (RoomContractCreatedDto)
            deactivate BE
            FE-->>Landlord: Hiển thị người thuê trong phòng
            deactivate FE
        end
    end
```

## 8. Gửi và phản hồi lời mời ở ghép

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'background': '#ffffff',
    'primaryColor': '#ffffff',
    'primaryTextColor': '#000000',
    'primaryBorderColor': '#000000',
    'secondaryColor': '#ffffff',
    'secondaryTextColor': '#000000',
    'secondaryBorderColor': '#000000',
    'tertiaryColor': '#ffffff',
    'tertiaryTextColor': '#000000',
    'tertiaryBorderColor': '#000000',
    'lineColor': '#000000',
    'textColor': '#000000',
    'actorBkg': '#ffffff',
    'actorBorder': '#000000',
    'actorTextColor': '#000000',
    'actorLineColor': '#000000',
    'signalColor': '#000000',
    'signalTextColor': '#000000',
    'labelBoxBkgColor': '#ffffff',
    'labelBoxBorderColor': '#000000',
    'labelTextColor': '#000000',
    'loopTextColor': '#000000',
    'noteBkgColor': '#ffffff',
    'noteTextColor': '#000000',
    'noteBorderColor': '#000000',
    'activationBkgColor': '#f0f0f0',
    'activationBorderColor': '#000000',
    'sequenceNumberColor': '#ffffff'
  }
}}%%
sequenceDiagram
    autonumber
    actor Tenant as Người thuê
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    Tenant->>FE: (Người gửi) Chọn ứng viên và nhấn "Gửi lời mời"
    activate FE
    FE->>BE: POST /roommate/request/{targetId}
    activate BE
    BE->>DB: Kiểm tra người nhận và RoommateMatch hiện tại
    activate DB
    DB-->>BE: Thông tin Target và Match
    deactivate DB

    alt Người nhận không hợp lệ hoặc đã chặn (BLOCKED)
        BE-->>FE: 400 Bad Request / 404 Not Found
        FE-->>Tenant: Hiển thị thông báo lỗi
    else Hợp lệ
        BE->>BE: Tính điểm tương thích (CompatibilityCalculator)
        BE->>DB: Lưu RoommateMatch (PENDING) và tạo Notification
        activate DB
        DB-->>BE: Lưu thành công
        deactivate DB
        BE-->>FE: 200 OK (matchId, PENDING)
        FE-->>Tenant: Hiển thị trạng thái đã gửi lời mời
    end
    deactivate BE
    deactivate FE

    Tenant->>FE: (Người nhận) Chọn "Chấp nhận" hoặc "Từ chối" lời mời
    activate FE
    FE->>BE: PATCH /roommate/matches/{matchId} (status)
    activate BE
    BE->>DB: Truy vấn RoommateMatch theo matchId
    activate DB
    DB-->>BE: Thông tin RoommateMatch
    deactivate DB

    alt Chấp nhận lời mời (ACCEPTED)
        BE->>DB: Cập nhật Match (ACCEPTED) và tạo Notification
        activate DB
        DB-->>BE: Lưu thành công
        deactivate DB
    else Từ chối lời mời (REJECTED)
        BE->>DB: Cập nhật Match sang REJECTED
        activate DB
        DB-->>BE: Lưu thành công
        deactivate DB
    end

    BE-->>FE: 200 OK (matchId, status)
    deactivate BE
    FE-->>Tenant: Cập nhật trạng thái kết nối ở ghép
    deactivate FE
```

## 9. Chatbot tư vấn phòng trọ

```mermaid
%%{init: {
  'theme': 'base',
  'themeVariables': {
    'background': '#ffffff',
    'primaryColor': '#ffffff',
    'primaryTextColor': '#000000',
    'primaryBorderColor': '#000000',
    'secondaryColor': '#ffffff',
    'secondaryTextColor': '#000000',
    'secondaryBorderColor': '#000000',
    'tertiaryColor': '#ffffff',
    'tertiaryTextColor': '#000000',
    'tertiaryBorderColor': '#000000',
    'lineColor': '#000000',
    'textColor': '#000000',
    'actorBkg': '#ffffff',
    'actorBorder': '#000000',
    'actorTextColor': '#000000',
    'actorLineColor': '#000000',
    'signalColor': '#000000',
    'signalTextColor': '#000000',
    'labelBoxBkgColor': '#ffffff',
    'labelBoxBorderColor': '#000000',
    'labelTextColor': '#000000',
    'loopTextColor': '#000000',
    'noteBkgColor': '#ffffff',
    'noteTextColor': '#000000',
    'noteBorderColor': '#000000',
    'activationBkgColor': '#f0f0f0',
    'activationBorderColor': '#000000',
    'sequenceNumberColor': '#ffffff'
  }
}}%%
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant FE as Frontend
    participant AI as AI Service (RAG)
    participant LLM as Google Gemini

    User->>FE: Mở trợ lý AI và gửi câu hỏi tư vấn phòng
    activate FE
    FE->>AI: POST /api/chat (message, history)
    activate AI

    AI->>AI: Truy xuất top phòng phù hợp từ RAG Vector Index
    AI->>AI: Tổng hợp dữ liệu phòng và lịch sử hội thoại
    AI->>LLM: Gửi prompt kèm ngữ cảnh thực tế (generate_content)
    activate LLM
    LLM-->>AI: Nội dung tư vấn hoặc lỗi API
    deactivate LLM

    alt Lỗi kết nối hoặc hết hạn mức API (429 / 500)
        AI-->>FE: 500 Internal Server Error (detail)
        FE-->>User: Hiển thị thông báo lỗi tạm thời
    else Sinh phản hồi thành công
        AI-->>FE: 200 OK (reply, recommended_rooms)
        FE-->>User: Hiển thị câu trả lời và thẻ phòng gợi ý
    end

    deactivate AI
    deactivate FE
```
