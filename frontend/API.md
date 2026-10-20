# RentMate – API phía Frontend cần

Danh sách endpoint backend mà frontend **đang thực sự gọi**, sinh từ code trong `frontend/src` (chỉ gồm các hàm API được UI import/sử dụng). Tổng: **137 endpoint**.

- Base URL: biến môi trường `VITE_API_URL` (mặc định `http://localhost:3000`). Nếu không đặt `VITE_API_URL` hoặc `VITE_USE_DEMO_MODE=true`, một số API trả dữ liệu mock (`src/lib/demo-data.ts`).
- Xác thực: header `Authorization: Bearer <accessToken>`; refresh token nằm trong cookie (`credentials: 'include'`). Khi gặp 401, FE gọi `POST /auth/refresh` rồi thử lại.
- Response chuẩn FE đang đọc: `{ success: boolean, data?: ..., message?: string }` (lỗi đọc `message`).
- Cột **Auth**: 🔒 bắt buộc đăng nhập · 🔓 không bắt buộc (gửi token nếu đã đăng nhập; có màn gọi công khai, có màn gọi kèm token) · — công khai.
- `{x}` trong đường dẫn là path param. Cột **Query / Body** liệt kê tên trường FE gửi (`?` = không bắt buộc; *multipart* = `FormData`).

## Mục lục

- [Xác thực & tài khoản](#auth) (15)
- [Public (không cần đăng nhập)](#public) (6)
- [Phòng](#rooms) (13)
- [Toà nhà / tin cho thuê (Rental)](#rentals) (13)
- [Tìm kiếm](#search) (5)
- [Yêu thích](#favorites) (4)
- [Đặt cọc / yêu cầu thuê (Preorder)](#preorders) (8)
- [Đánh giá phòng (Feedback)](#feedback) (3)
- [Đánh giá người thuê](#tenant-reviews) (1)
- [Ở ghép (Roommate)](#roommate) (9)
- [Tin nhắn](#messages) (3)
- [Thông báo](#notifications) (4)
- [Ví](#wallet) (5)
- [Gói VIP](#vip) (4)
- [Báo cáo vi phạm](#reports) (1)
- [Blog](#blogs) (6)
- [Upload](#upload) (1)
- [Dịch](#translate) (1)
- [Admin – Tiện ích](#amenities) (4)
- [Admin – Địa điểm](#locations) (5)
- [Admin](#admin) (26)

<a id="auth"></a>
## Xác thực & tài khoản

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| PATCH | `/auth/change-password` | 🔒 | Body: `currentPassword`, `newPassword`, `confirmNewPassword` | `changePasswordRequest` | ProfilePage |
| POST | `/auth/forgot-password` | — | Body: `email` | `forgotPasswordRequest` | ForgotPasswordPage |
| GET | `/auth/lifestyle` | 🔒 | — | `getLifestyleRequest` | ProfilePage |
| PUT | `/auth/lifestyle` | 🔒 | Body: `smoking?`, `drinking?`, `pets_allowed?`, `sleep_schedule?`, `personalityType?`, `cleanliness?`, `noise_tolerance?`, `guest_frequency?`, `cooking_frequency?`, `work_from_home?`, `wake_time?`, `bedtime?`, `social_level?`, `occupation_type?`, `interests?`, `languages?`, `preferred_lease_months?`, `move_in_date?`, `temperature_preference?`, `quiet_hours_preference?`, `deal_breakers?` | `upsertLifestyleRequest` | ProfilePage |
| POST | `/auth/login` | — | Body: `email`, `password` | `loginWithEmail` | AuthProvider |
| POST | `/auth/logout` | — | — | `logoutCurrentSessionRequest` | AuthProvider |
| GET | `/auth/me` | 🔒 | — | `fetchAuthMe` | FindRoommatePage, VipPlansPage |
| GET | `/auth/preference` | 🔒 | — | `getPreferenceRequest` | ProfilePage |
| PUT | `/auth/preference` | 🔒 | Body: `budget_min?`, `budget_max?`, `preferredLocation?`, `preferred_districts?`, `room_type?`, `preferred_amenities?`, `must_have_amenities?`, `preferred_lease_months?`, `move_in_date_min?`, `move_in_date_max?`, `max_distance_km?`, `transport_nearby?`, `pet_friendly?`, `preferred_gender?`, `preferred_roommate_age_min?`, `preferred_roommate_age_max?`, `lifestyle_match_weight?`, `safety_priority?` | `upsertPreferenceRequest` | ProfilePage |
| PATCH | `/auth/profile` | 🔒 | Body: `fullName?`, `phone?`, `avatarUrl?`, `gender?` | `updateProfileRequest` | ProfilePage |
| POST | `/auth/refresh` | — | — | `refreshAccessTokenRequest` | authFetch (tự làm mới token) |
| POST | `/auth/register` | — | Body: `fullName`, `email`, `phone?`, `password`, `confirmPassword`, `role` | `registerRequest` | RegisterPage |
| POST | `/auth/register-oauth` | — | Body: `email`, `fullName`, `phone?`, `role` | `registerOAuthRequest` | CompleteSignupPage |
| POST | `/auth/reset-password` | — | Body: `token`, `newPassword`, `confirmPassword` | `resetPasswordRequest` | ResetPasswordPage |
| GET | `/auth/suggest-password` | — | — | `suggestPasswordRequest` | RegisterPage, ResetPasswordPage |

<a id="public"></a>
## Public (không cần đăng nhập)

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/public/landlord/{userId}` | — | — | `getLandlordProfileRequest` | ViewLandlordPage |
| GET | `/public/rentals` | — | Query: `page`, `limit`, `district`, `city`, `sort` | `getPublicRentalsRequest` | BrowsePage, usePublicRentals |
| GET | `/public/rentals/{rentalId}` | — | — | `getPublicRentalByIdRequest` | RentalDetailPage |
| GET | `/public/room-types` | — | — | `getPublicRoomTypesRequest` | useRoomTypes |
| GET | `/public/search` | 🔓 | Query: `q`, `city`, `district`, `address`, `minPrice`, `maxPrice`, `roomType`, `minArea`, `maxArea`, `amenities`, `page`, `limit` | `smartSearchRequest` | useSearch |
| GET | `/public/site-config` | — | — | `getPublicSiteConfigRequest` | HomePage |

<a id="rooms"></a>
## Phòng

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/rooms` | 🔓 | Query: `page`, `limit`, `roomType`, `minPrice`, `maxPrice`, `sort`, `rental_id`, `includeAllStatuses` | `getPublicRoomsRequest`, `listRoomPostsByRentalId` | HomePage, RoomsPage, ViewListRoomPostPage |
| POST | `/rooms` | 🔒 | Body: `rental_id`, `title`, `description?`, `price`, `area`, `max_occupants`, `status?`, `thumbnail_url?`, `images?`, `amenityIds?` | `createRoomPost` | CreateRoomPostPage |
| GET | `/rooms/{roomId}` | — | — | `getRoomByIdRequest` | Header |
| POST | `/rooms/{roomId}/contracts` | 🔒 | Body: `tenantId`, `startDate`, `endDate`, `actualPrice`, `deposit` | `createRentalContract` | CreateContractModal |
| GET | `/rooms/{roomId}/search-roommate` | 🔓 | — | `getRoomByIdForSearchRoomateRequest` | RoomDetailPage |
| GET | `/rooms/{roomPostId}` | 🔒 | — | `getRoomPostById` | EditRoomPostPage, ViewRoomPostDetailPage |
| PUT | `/rooms/{roomPostId}` | 🔒 | Body: `rental_id?`, `title?`, `description?`, `price?`, `area?`, `max_occupants?`, `status?`, `thumbnail_url?`, `images?`, `amenityIds?`, `resubmit?` | `updateRoomPost` | EditRoomPostPage |
| DELETE | `/rooms/{roomPostId}` | 🔒 | — | `deleteRoomPost` | ViewRoomPostDetailPage |
| GET | `/rooms/{roomPostId}/tenants` | 🔒 | — | `getRoomTenants` | ViewRoomPostDetailPage |
| GET | `/rooms/amenities` | 🔓 | — | `getRoomsAmenitiesRequest`, `fetchAmenities` | useAmenities, EditRoomPostPage, CreateRoomPostPage |
| GET | `/rooms/my-bookings` | 🔒 | — | `getMyBookingsRequest` | BookingHistoryPage, ProfilePage |
| GET | `/rooms/rental-periods/{rentalPeriodId}/landlord-peer` | 🔒 | — | `getLandlordPeerForRentalPeriodRequest` | ChatPage |
| GET | `/rooms/search-tenants` | 🔒 | Query: `q` | `searchTenants` | CreateContractModal |

<a id="rentals"></a>
## Toà nhà / tin cho thuê (Rental)

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/rentals` | 🔒 | Query: `page?`, `limit?`, `status?`, `ownerId?`, `search?`, `city?` | `getRentals` | AdminRentalsPage |
| POST | `/rentals` | 🔒 | Body (*multipart*): `title`, `description`, `city`, `district`, `address`, `images`, `file`, `document_type` | `createRentalRequest` | CreateRentalPage |
| GET | `/rentals/{rentalId}` | 🔒 | — | `getRentalByIdRequest`, `getRentalById` | ViewRentalDetailPage, EditRentalPage, rental-storage, +1 |
| PUT | `/rentals/{rentalId}` | 🔒 | Body (*multipart*): `title`, `description`, `address`, `district`, `city`, `status`, `resubmit`, `deleted_documents`, `images`, `file`, `document_type` | `updateRentalRequest` | EditRentalPage |
| DELETE | `/rentals/{rentalId}` | 🔒 | — | `deleteRentalRequest`, `deleteRental` | ViewRentalDetailPage, AdminRentalsPage |
| GET | `/rentals/{rentalId}/landlord-documents` | 🔒 | — | `getLandlordRentalDocumentsRequest` | LandlordDocumentsViewer, EditRentalPage |
| PATCH | `/rentals/{rentalId}/status` | 🔒 | — | `updateRentalStatus` | AdminRentalsPage |
| GET | `/rentals/dashboard` | 🔒 | Query: `month` | `getLandlordDashboardStatsRequest` | LandlordDashboardPage |
| GET | `/rentals/my-rentals` | 🔒 | Query: `page`, `limit`, `status` | `getMyRentalsRequest` | ViewListRentalPage |
| GET | `/rentals/performance` | 🔒 | Query: `month` | `getLandlordPerformanceMetricsRequest` | LandlordDashboardPage |
| GET | `/rentals/rejection-info` | 🔒 | Query: `length` | `getRejectionInfoRequest` | EditRoomPostPage, ViewRentalDetailPage, EditRentalPage |
| GET | `/rentals/stats` | 🔒 | — | `getRentalStats` | AdminRentalsPage, AdminDashboardPage |
| GET | `/rentals/top-searched` | 🔒 | Query: `limit` | `getTopSearchedRoomsRequest` | LandlordDashboardPage |

<a id="search"></a>
## Tìm kiếm

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/search/advanced` | 🔒 | Query: `q`, `city`, `district`, `address`, `minPrice`, `maxPrice`, `roomType`, `minArea`, `maxArea`, `amenities`, `page`, `limit`, `lat`, `lng` | `advancedSearchRequest` | useSearch |
| POST | `/search/by-image` | 🔒 | Body (*multipart*): `file`, `text_hint`, `q`, `city`, `district`, `address`, `minPrice`, `maxPrice`, `roomType`, `minArea`, `maxArea`, `amenities`, `lat`, `lng` | `searchByImageRequest` | useSearch |
| GET | `/search/nearby` | 🔒 | Query: `lat`, `lng`, `radius`, `page`, `limit` | `nearbySearchRequest` | useSearch |
| GET | `/search/recommend` | 🔒 | — | `getRecommendRequest` | useRecommendedRooms, SearchRecommendBlock |
| POST | `/search/transcribe` | 🔒 | Body (*multipart*): `file` | `transcribeSearchVoiceRequest` | VoiceSearchButton |

<a id="favorites"></a>
## Yêu thích

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/favorites` | 🔒 | — | `getMyFavoritesRequest` | FavoritesProvider |
| POST | `/favorites/{roomId}` | 🔒 | — | `addFavoriteRequest` | FavoritesProvider |
| DELETE | `/favorites/{roomId}` | 🔒 | — | `removeFavoriteRequest` | FavoritesProvider |
| GET | `/favorites/room/{roomId}/wishers` | 🔒 | — | `getRoomWishers` | ViewListRoomPostPage |

<a id="preorders"></a>
## Đặt cọc / yêu cầu thuê (Preorder)

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| PATCH | `/preorders/{preorderId}/cancel` | 🔒 | Body: `reason` | `cancelUnpaidPreorderRequest` | ProfilePage |
| PATCH | `/preorders/{preorderId}/confirm` | 🔒 | — | `confirmRentalRequest` | RequestsPage |
| PATCH | `/preorders/{preorderId}/reject` | 🔒 | Body: `reason` | `rejectRentalRequest` | RequestsPage |
| GET | `/preorders/{preorderId}/resume-payment` | 🔒 | — | `resumePreorderPaymentRequest` | ProfilePage |
| POST | `/preorders/deposit/pay` | 🔒 | Body: `roomId`, `depositMonths?`, `depositPercent?`, `depositAmount?`, `buyerName?`, `buyerEmail?`, `buyerPhone?` | `createPreorderDepositPaymentRequest` | RoomDetail |
| GET | `/preorders/landlord` | 🔒 | Query: `status`, `search`, `page`, `limit` | `getLandlordRentalRequests` | RequestsPage |
| GET | `/preorders/mine` | 🔒 | Query: `page`, `limit`, `status`, `paymentStatus` | `getMyPreordersRequest` | ProfilePage |
| GET | `/preorders/verify-payment` | 🔒 | Query: `orderCode`, `preorderId` | `verifyPreorderPaymentRequest` | PayOSResultPage |

<a id="feedback"></a>
## Đánh giá phòng (Feedback)

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| POST | `/feedback` | 🔓 | Body: `rentalPeriodId?`, `roomId`, `rating`, `comment`, `cleanlinessRating?`, `locationRating?`, `valueRating?`, `landlordRating?` | `createFeedbackRequest` | BookingHistoryPage, ProfilePage, RoomReviews |
| GET | `/feedback/by-rental-period/{rentalPeriodId}` | 🔒 | — | `getFeedbackByRentalPeriodRequest` | BookingHistoryPage, ProfilePage |
| GET | `/feedback/room/{roomId}` | — | Query: `page`, `limit` | `getRoomReviewsRequest` | RoomReviews |

<a id="tenant-reviews"></a>
## Đánh giá người thuê

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| POST | `/tenant-reviews` | 🔒 | Body: `rentalPeriodId`, `rating`, `paymentPunctualityRating?`, `propertyCareRating?`, `communicationRating?`, `comment` | `createTenantReviewRequest` | TenantReviewDashboard |

<a id="roommate"></a>
## Ở ghép (Roommate)

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| POST | `/roommate/experiences` | 🔒 | Body: `targetId`, `rentalPeriodId`, `overallRating`, `comment?` | `createRoommateRatingRequest` | RoommateRatingModal |
| GET | `/roommate/experiences/check` | 🔒 | — | `checkRoommateRatingRequest` | ProfilePage |
| POST | `/roommate/invite-room/{targetUserId}` | 🔒 | Body: `roomId` | `inviteRoommateRequest` | FindRoommatePage |
| GET | `/roommate/matches` | 🔒 | — | `getRoommateMatchesRequest` | FindRoommatePage |
| PATCH | `/roommate/matches/{matchId}` | 🔒 | Body: `status` | `updateRoommateMatchStatusRequest` | FindRoommatePage |
| GET | `/roommate/my-active-rooms` | 🔒 | — | `getMyActiveRoomsRequest` | FindRoommatePage |
| GET | `/roommate/profile/{userId}` | 🔒 | — | `getRoommateProfileRequest` | RoommateProfileModal |
| POST | `/roommate/request/{targetId}` | 🔒 | — | `sendRoommateRequestRequest` | FindRoommatePage |
| GET | `/roommate/suggestions` | 🔒 | Query: `limit`, `weights` | `getRoommateSuggestionsRequest` | FindRoommatePage |

<a id="messages"></a>
## Tin nhắn

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| POST | `/messages` | 🔒 | Body: `receiverId`, `content` | `sendMessageRequest` | FloatingChatBox, ChatPage |
| GET | `/messages/conversations` | 🔒 | — | `getConversationsRequest` | FloatingChatBox, ChatPage |
| GET | `/messages/with/{userId}` | 🔒 | Query: `limit`, `before` | `getThreadRequest` | FloatingChatBox, ChatPage |

<a id="notifications"></a>
## Thông báo

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/notifications` | 🔒 | Query: `page`, `limit` | `getNotificationsRequest` | Header |
| PATCH | `/notifications/{id}/read` | 🔒 | — | `markNotificationReadRequest` | Header |
| PATCH | `/notifications/read-all` | 🔒 | — | `markAllNotificationsReadRequest` | Header |
| GET | `/notifications/unread-count` | 🔒 | — | `getUnreadCountRequest` | Header |

<a id="wallet"></a>
## Ví

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/wallet` | 🔒 | — | `getMyWalletRequest` | WalletPage |
| POST | `/wallet/deposit` | 🔒 | Body: `amount`, `description?` | `depositWalletRequest` | WalletPage |
| GET | `/wallet/transactions` | 🔒 | Query: `page`, `limit`, `type` | `getMyWalletTransactionsRequest` | WalletPage |
| GET | `/wallet/verify-deposit` | 🔒 | Query: `orderCode` | `verifyWalletDepositRequest` | WalletPage, WalletPaymentResultPage |
| POST | `/wallet/withdraw` | 🔒 | Body: `amount`, `description?` | `withdrawWalletRequest` | WalletPage |

<a id="vip"></a>
## Gói VIP

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/vip/my-status` | 🔒 | — | `getMyVipStatusRequest` | LandlordDashboardPage, VipManagementPage |
| GET | `/vip/packages` | — | Query: `targetRole` | `getVipPackagesRequest` | VipManagementPage, VipPlansPage |
| POST | `/vip/purchase` | 🔒 | Body: `packageId` | `createVipPurchaseRequest` | VipManagementPage, VipPlansPage |
| GET | `/vip/verify` | 🔒 | Query: `orderCode` | `verifyVipPurchaseRequest` | VipPlansPage |

<a id="reports"></a>
## Báo cáo vi phạm

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| POST | `/reports` | 🔒 | Body: `targetType`, `targetId`, `reason`, `description?` | `createReportRequest` | BookingHistoryPage, ProfilePage, LandlordProfileHeader |

<a id="blogs"></a>
## Blog

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/blogs` | — | Query: `page`, `limit`, `search`, `category`, `tag` | `getPublicBlogPostsRequest` | BlogListPage |
| GET | `/blogs/{slug}` | — | — | `getPublicBlogPostBySlugRequest` | BlogDetailPage |
| GET | `/blogs/admin/posts` | 🔒 | Query: `page`, `limit`, `search`, `status` | `getAdminBlogPostsRequest` | AdminBlogPostsPage |
| POST | `/blogs/admin/posts` | 🔒 | Body: `title`, `slug?`, `excerpt?`, `content`, `coverImageUrl?`, `status?`, `publishedAt?`, `categoryName?`, `tagNames?` | `createBlogPostRequest` | AdminBlogPostsPage |
| PATCH | `/blogs/admin/posts/{postId}` | 🔒 | Body: `title?`, `slug?`, `excerpt?`, `content?`, `coverImageUrl?`, `status?`, `publishedAt?`, `categoryName?`, `tagNames?` | `updateBlogPostRequest` | AdminBlogPostsPage |
| DELETE | `/blogs/admin/posts/{postId}` | 🔒 | — | `deleteBlogPostRequest` | AdminBlogPostsPage |

<a id="upload"></a>
## Upload

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| POST | `/upload/image` | 🔓 | Body (*multipart*): `file` | `uploadImageRequest` | ImageUpload, MultiImageUpload |

<a id="translate"></a>
## Dịch

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| POST | `/translate` | — | Body: `texts`, `from`, `to` | `translateBatch` | LanguageContext, useSearch |

<a id="amenities"></a>
## Admin – Tiện ích

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/amenities` | 🔒 | — | `getAmenities` | AdminAmenitiesPage |
| POST | `/amenities` | 🔒 | Body: `name` | `createAmenity` | AdminAmenitiesPage |
| PATCH | `/amenities/{id}` | 🔒 | Body: `name` | `updateAmenity` | AdminAmenitiesPage |
| DELETE | `/amenities/{id}` | 🔒 | — | `deleteAmenity` | AdminAmenitiesPage |

<a id="locations"></a>
## Admin – Địa điểm

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/locations` | 🔒 | — | `getLocations` | AdminLocationsPage |
| POST | `/locations` | 🔒 | Body: `address`, `city?`, `district?`, `latitude?`, `longitude?` | `createLocation` | AdminLocationsPage |
| PATCH | `/locations/{id}` | 🔒 | Body: `address?`, `city?`, `district?`, `latitude?`, `longitude?` | `updateLocation` | AdminLocationsPage |
| DELETE | `/locations/{id}` | 🔒 | — | `deleteLocation` | AdminLocationsPage |
| GET | `/locations/cities` | 🔒 | — | `getCities` | AdminLocationsPage |

<a id="admin"></a>
## Admin

| Method | Endpoint | Auth | Query / Body | Hàm FE | Dùng ở |
|---|---|---|---|---|---|
| GET | `/admin/finance/pending-orders` | 🔒 | Query: `page?`, `limit?`, `purpose?`, `search?`, `sortBy?`, `order?`, `createdAfter?`, `createdBefore?` | `getPendingPaymentOrders` | AdminFinancePage |
| PATCH | `/admin/finance/pending-orders/{source}/{itemId}/cancel` | 🔒 | — | `cancelPendingPaymentOrder` | AdminFinancePage |
| GET | `/admin/finance/reconciliation` | 🔒 | Query: `from?`, `to?`, `page?`, `limit?` | `getFinanceReconciliation` | AdminFinancePage |
| POST | `/admin/finance/reconciliation/run` | 🔒 | — | `runPreorderReconciliationNow` | AdminFinancePage |
| GET | `/admin/finance/summary` | 🔒 | Query: `from?`, `to?` | `getFinanceSummary` | AdminFinancePage |
| GET | `/admin/moderators/kpis` | 🔒 | Query: `from?`, `to?` | `getModeratorKpis` | AdminModeratorsPage |
| GET | `/admin/settings` | 🔒 | — | `getSystemSettings` | AdminHomeConfigPage, AdminSettingsPage |
| PATCH | `/admin/settings` | 🔒 | Body: `settings` | `updateSystemSettings` | AdminHomeConfigPage, AdminSettingsPage |
| GET | `/admin/stats` | 🔒 | — | `getAdminStats` | AdminDashboardPage |
| GET | `/admin/users` | 🔒 | Query: `page?`, `limit?`, `role?`, `status?`, `search?` | `getUsers` | AdminUsersPage |
| GET | `/admin/users/{userId}` | 🔒 | — | `getUserDetail` | AdminUsersPage |
| PATCH | `/admin/users/{userId}/role` | 🔒 | — | `updateUserRole` | AdminUsersPage |
| PATCH | `/admin/users/{userId}/status` | 🔒 | — | `updateUserStatus` | AdminUsersPage |
| GET | `/admin/vip/packages` | 🔒 | Query: `page?`, `limit?`, `status?`, `targetRole?`, `search?` | `getAdminVipPackages` | AdminVipPackagesPage |
| POST | `/admin/vip/packages` | 🔒 | Body: `name`, `durationDays`, `price`, `description?`, `targetRole`, `isActive?` | `createAdminVipPackage` | AdminVipPackagesPage |
| PATCH | `/admin/vip/packages/{packageId}` | 🔒 | Body: `name?`, `durationDays?`, `price?`, `description?`, `targetRole?`, `isActive?` | `updateAdminVipPackage` | AdminVipPackagesPage |
| GET | `/admin/vip/purchases` | 🔒 | Query: `page?`, `limit?`, `status?`, `refundStatus?`, `userId?`, `packageId?`, `search?`, `createdFrom?`, `createdTo?` | `getAdminVipPurchases` | AdminVipPackagesPage |
| PATCH | `/admin/vip/purchases/{orderId}/refund` | 🔒 | Body: `reasonCode`, `reason`, `amount?`, `revokeVip?` | `refundAdminVipPurchase` | AdminVipPackagesPage |
| GET | `/admin/wallets` | 🔒 | Query: `page?`, `limit?`, `search?`, `minBalance?`, `maxBalance?` | `getWallets` | AdminWalletsPage |
| GET | `/admin/wallets/{walletId}/transactions` | 🔒 | Query: `page?`, `limit?`, `type?`, `status?` | `getWalletTransactions` | AdminWalletsPage |
| GET | `/admin/wallets/stats` | 🔒 | — | `getWalletStats` | AdminWalletsPage |
| PATCH | `/admin/wallets/withdrawals/{transactionId}/approve` | 🔒 | — | `approveWalletWithdrawal` | AdminWalletsPage |
| PATCH | `/admin/wallets/withdrawals/{transactionId}/reject` | 🔒 | — | `rejectWalletWithdrawal` | AdminWalletsPage |
| PATCH | `/admin/wallets/withdrawals/batch-approve` | 🔒 | — | `approveWalletWithdrawalsBatch` | AdminWalletsPage |
| PATCH | `/admin/wallets/withdrawals/batch-reject` | 🔒 | — | `rejectWalletWithdrawalsBatch` | AdminWalletsPage |
| GET | `/admin/wallets/withdrawals/pending` | 🔒 | Query: `page?`, `limit?`, `search?`, `sortBy?`, `order?`, `minAmount?`, `maxAmount?`, `createdAfter?`, `createdBefore?` | `getPendingWithdrawalQueue` | AdminWalletsPage |

## Realtime (Socket.IO)

Kết nối tới `VITE_API_URL` với `auth: { token }` (`src/lib/socket.ts`), dùng cho chat.

| Hướng | Sự kiện |
|---|---|
| Client → Server (emit) | `typing`, `stop_typing` |
| Server → Client (on) | `new_message`, `new_message_sent`, `messages_read`, `typing`, `stop_typing`, `online_users`, `presence` |

## API bên thứ ba (gọi trực tiếp từ FE)

| Dịch vụ | URL | Dùng ở |
|---|---|---|
| Danh mục tỉnh/phường VN | `https://provinces.open-api.vn/api/v1`, `/api/v2` | `provinces-api.ts`, `v1-v2-mapping.ts` |
| OpenStreetMap Nominatim | `https://nominatim.openstreetmap.org/search`, `/reverse` | `LocationPickerMap` |
| Supabase | `VITE_SUPABASE_URL` | Google OAuth, lưu file (`src/lib/supabase.ts`) |
