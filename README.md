# PBL3: RentMate - Nền Tảng Tìm Trọ & Quản Lý Nhà Trọ Thông Minh

Hệ thống **RentMate** là giải pháp toàn diện kết nối người tìm phòng trọ, tìm bạn ở ghép (Roommate Matching) và chủ nhà trọ quản lý bài đăng, phòng ở, hoá đơn tiện ích.

---

## 📑 Mục lục
- [Kiến trúc hệ thống](#-kiến-trúc-hệ-thống)
- [Yêu cầu môi trường](#-yêu-cầu-môi-trường)
- [Cách 1: Khởi chạy nhanh bằng Docker Compose (Khuyên dùng)](#-cách-1-khởi-chạy-nhanh-bằng-docker-compose-khuyên-dùng)
- [Tài khoản Demo sẵn có](#-tài-khoản-demo-sẵn-có)
- [Cách 2: Chạy thủ công từng service (Local Development)](#-cách-2-chạy-thủ-công-từng-service-local-development)
  - [1. Chạy Database & Storage](#1-chạy-database-và-storage)
  - [2. Chạy Backend .NET 8 API](#2-chạy-backend-net-8-api)
  - [3. Chạy Frontend React Vite](#3-chạy-frontend-react-vite)
  - [4. Chạy AI Chatbot & Natural Search (Tuỳ chọn)](#4-chạy-dịch-vụ-ai-tuỳ-chọn)
- [Cấu trúc thư mục dự án](#-cấu-trúc-thư-mục-dự-án)
- [Xử lý sự cố thường gặp (Troubleshooting)](#-xử-lý-sự-cố-thường-gặp-troubleshooting)

---

## 🏗 Kiến trúc hệ thống

| Phân hệ | Công nghệ | Cổng mặc định | Mô tả |
|---|---|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS 4, Ant Design 6 | `4173` (Docker) / `5173` (Dev) | Giao diện người dùng Web SPA |
| **Backend API** | ASP.NET Core 8 Web API, EF Core 8, JWT Auth, VNPay | `5283` (Proxy Kestrel 8080) | RESTful API & Business Logic |
| **Database** | PostgreSQL 16 Alpine | `5433` (Host) -> `5432` (Container) | Cơ sở dữ liệu chính |
| **Storage** | MinIO (S3-compatible) | `9100` (API) & `9101` (Web Console) | Lưu trữ ảnh phòng, avatar, tài liệu |
| **AI Assistant** | Python 3.11+, FastAPI, Google Gemini 2.5 Flash, RAG | `8000` | Chatbot tư vấn phòng trọ & Natural Language Search |

---

## 💻 Yêu cầu môi trường

- **Docker Desktop** (bản 24+ kèm Docker Compose v2+)
- *(Nếu phát triển không dùng Docker)*:
  - **Node.js** >= 20.x và `npm`
  - **.NET 8.0 SDK**
  - **Python** >= 3.10 (nếu chạy AI)
  - **Git**

---

## 🚀 Cách 1: Khởi chạy nhanh bằng Docker Compose (Khuyên dùng)

Toàn bộ Backend, Frontend, PostgreSQL và MinIO đã được cấu hình trong `docker-compose.yml`. Dữ liệu mẫu (Seed Data) sẽ tự động được khởi tạo vào cơ sở dữ liệu.

### Bước 1: Sao chép file cấu hình môi trường
Mở terminal tại thư mục gốc của dự án (`ez-room-fe`):
```bash
# Trên Windows PowerShell:
Copy-Item .env.example .env

# Trên Linux / macOS / Git Bash:
cp .env.example .env
```
*(Nếu dùng mặc định cho local dev, bạn không cần thay đổi gì trong `.env`)*.

### Bước 2: Build và khởi chạy các container
```bash
docker compose up -d --build
```

### Bước 3: Kiểm tra trạng thái
```bash
docker compose ps
```
Khi thấy cả 4 services đều có trạng thái `Up` hoặc `(healthy)`:
- 🌐 **Frontend**: [http://localhost:4173](http://localhost:4173)
- 🔌 **Backend Swagger API**: [http://localhost:5283/swagger](http://localhost:5283/swagger)
- 🗄️ **MinIO Console**: [http://localhost:9101](http://localhost:9101) *(Tài khoản: `rentmate` / Mật khẩu: `rentmate-secret`)*
- 🐘 **PostgreSQL**: `127.0.0.1:5433` *(Database: `RentMate_db` | User: `postgres` | Password: `postgres`)*

### Các lệnh Docker thông dụng:
```bash
# Xem log toàn bộ hệ thống
docker compose logs -f

# Xem log riêng một service (ví dụ backend API hoặc frontend)
docker compose logs -f api
docker compose logs -f frontend

# Khởi động lại hệ thống sau khi chỉnh sửa code
docker compose restart api
docker compose restart frontend

# Tắt hệ thống (giữ lại dữ liệu database và ảnh đã upload)
docker compose down

# Xoá toàn bộ container và xoá cả dữ liệu volume để nạp lại từ đầu
docker compose down -v
```

---

## 👤 Tài khoản Demo sẵn có

Database Seeder đã tạo sẵn các tài khoản demo phục vụ test mọi vai trò với mật khẩu chung:

👉 **Mật khẩu chung cho tất cả tài khoản:** `Password123@`

| Vai trò (Role) | Email đăng nhập | Tên người dùng | Quyền hạn & Chức năng |
|---|---|---|---|
| **Admin** | `admin@RentMate.vn` *(hoặc `tienpham@gmail.com`)* | Quản Trị Viên | Quản lý toàn bộ hệ thống, duyệt bài đăng, xem báo cáo, doanh thu |
| **Chủ trọ (Landlord)** | `landlord@RentMate.vn` *(hoặc `cuongngocdoan@gmail.com`)* | Chủ Nhà Trọ | Đăng bài trọ, quản lý phòng, duyệt yêu cầu thuê, hợp đồng, dịch vụ |
| **Người thuê (Tenant)** | `user@RentMate.vn` *(hoặc `duynguyen@gmail.com`)* | Người Thuê Trọ | Tìm kiếm phòng trọ, lưu phòng yêu thích, gửi yêu cầu thuê, ở ghép |
| **Người ở ghép (Roommate)** | `le.thi.mai@danang.vn` | Lê Thị Mai | Tìm bạn ở ghép, ghép đôi sở thích (Roommate Matching) |

---

## 🛠 Cách 2: Chạy thủ công từng service (Local Development)

Dành cho các thành viên cần code tính năng mới, debug hoặc chạy hot-reload trên máy tính:

### 1. Chạy Database và Storage
Cách nhanh nhất là dùng Docker để chạy riêng Postgres và MinIO:
```bash
docker compose up -d postgres minio
```
- PostgreSQL mở tại port `5433`
- MinIO mở tại port `9100` (API) và `9101` (Console)

### 2. Chạy Backend (.NET 8 API)
```bash
cd backend
dotnet restore
dotnet run --project RentMate.Api
```
- API sẽ chạy tại: [http://localhost:5283](http://localhost:5283) hoặc `https://localhost:7283`
- Swagger UI: [http://localhost:5283/swagger](http://localhost:5283/swagger)

> [!NOTE]
> File cấu hình backend nằm tại `backend/RentMate.Api/appsettings.json`. Nếu chạy Postgres qua cổng `5433` ở trên, kiểm tra ConnectionString trỏ đúng `Port=5433`.

### 3. Chạy Frontend (React + Vite)
```bash
cd frontend

# Cài đặt thư viện
npm install

# Khởi chạy dev server (có Hot Module Replacement)
npm run dev
```
- Mở trình duyệt tại: [http://localhost:5173](http://localhost:5173)
- Frontend tự động kết nối Backend tại `http://localhost:5283` (cấu hình trong `frontend/.env`).

### 4. Chạy dịch vụ AI (Tuỳ chọn)
Dịch vụ cung cấp Chatbot tư vấn thuê phòng và Natural Language Search (sử dụng Google Gemini + RAG over Database):
```bash
cd Ai

# Tạo môi trường ảo Python
python -m venv venv
# Kích hoạt venv (Windows):
.\venv\Scripts\activate
# Kích hoạt venv (Linux/macOS):
source venv/bin/activate

# Cài đặt thư viện
pip install -r requirements.txt

# Cấu hình API Key (sao chép .env.example)
cp .env.example .env
# Điền GEMINI_API_KEY vào file .env vừa tạo

# Chạy server
python run.py
```
- AI service hoạt động tại: [http://localhost:8000](http://localhost:8000)
- Swagger docs của AI: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 📁 Cấu trúc thư mục dự án

```text
ez-room-fe/
├── backend/                         # Source code Backend .NET 8
│   ├── RentMate.Api/                # Web API project, Controllers, Middlewares
│   ├── RentMate.Application/        # DTOs, Business Services, Interfaces
│   ├── RentMate.Domain/             # Core Entities, Enums
│   ├── RentMate.Infrastructure/     # EF Core DataContext, Repositories, DatabaseSeeder
│   └── InitialRentMatePostgresDb.sql# Script DDL khởi tạo schema Postgres ban đầu
├── frontend/                        # Source code Frontend React 19 Vite
│   ├── src/
│   │   ├── app/                     # Components, Layouts, Features (Home, Admin, Detail, ...)
│   │   ├── lib/                     # API client, Auth, Models, Theme
│   │   └── i18n/                    # Đa ngôn ngữ (Tiếng Việt / Tiếng Anh)
│   ├── Dockerfile                   # Dockerfile multi-stage build Nginx
│   └── nginx.conf                   # Cấu hình Nginx reverse proxy & SPA routing
├── Ai/                              # Dịch vụ Trợ lý ảo AI Chatbot & RAG
│   ├── app/                         # FastAPI application, RAG Engine, Gemini integration
│   ├── requirements.txt             # Dependencies Python
│   └── run.py                       # Điểm khởi chạy Uvicorn server
├── docker-compose.yml               # Cấu hình Orchestration chạy toàn bộ hệ thống
├── .env.example                     # File mẫu biến môi trường Docker & Service
└── README.md                        # Hướng dẫn onboarding dự án (Tài liệu này)
```

---

## ❓ Xử lý sự cố thường gặp (Troubleshooting)

### 1. Xung đột cổng `5432` trên máy chủ
- **Nguyên nhân**: Máy tính bạn đã có sẵn PostgreSQL cục bộ đang chạy ở cổng `5432`.
- **Giải pháp**: Trong `docker-compose.yml` và `.env`, cổng PostgreSQL của RentMate đã được map sang cổng ngoài `5433` (`127.0.0.1:5433:5432`), nên sẽ không bị xung đột.

### 2. Frontend không gọi được API khi chạy Docker
- Đảm bảo biến `VITE_API_URL` trong file `.env` trỏ đúng địa chỉ máy bạn có thể truy cập được từ trình duyệt (mặc định: `http://localhost:5283`).
- Khi sửa biến môi trường trong `.env`, cần build lại image frontend:
  ```bash
  docker compose up -d --build frontend
  ```

### 3. Cần làm mới (Reset) lại toàn bộ dữ liệu mẫu Database
Chỉ cần chạy lệnh:
```bash
docker compose down -v
docker compose up -d
```
Cờ `-v` sẽ xoá volume `postgres_data` cũ, container Postgres sẽ tự động chạy lại file SQL và nạp dữ liệu seed chuẩn ban đầu.

---

🎉 *Chúc bạn onboarding dự án thành công và có trải nghiệm phát triển tuyệt vời với RentMate!*
