using RentMate.Application.Services.CurrentUser;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace RentMate.Infrastructure.Migrations.Data
{
    public static class DatabaseSeeder
    {
        public static readonly Guid DemoTenantId = CurrentUserExtensions.DemoTenantId; // 11111111-1111-1111-1111-111111111111
        public static readonly Guid DemoLandlordId = Guid.Parse("22222222-2222-2222-2222-222222222222");
        public static readonly Guid DemoAdminId = Guid.Parse("33333333-3333-3333-3333-333333333333");
        public static readonly Guid DemoRoommate1Id = Guid.Parse("44444444-4444-4444-4444-444444444444");
        public static readonly Guid DemoRoommate2Id = Guid.Parse("55555555-5555-5555-5555-555555555555");
        public static readonly Guid DemoRoommate3Id = Guid.Parse("66666666-6666-6666-6666-666666666666");
        public static readonly Guid DemoModeratorId = Guid.Parse("77777777-7777-7777-7777-777777777777");
        public static readonly Guid DemoLandlord2Id = Guid.Parse("88888888-8888-8888-8888-888888888888");
        public static readonly Guid DemoRoommate4Id = Guid.Parse("99999999-9999-9999-9999-999999999999");
        public static readonly Guid DemoRoommate5Id = Guid.Parse("aaaaaaaa-1111-2222-3333-aaaaaaaaaaaa");
        public static readonly Guid DemoSimpleUserId = Guid.Parse("10101010-1010-1010-1010-101010101010");
        public static readonly Guid DemoSimpleAdminId = Guid.Parse("20202020-2020-2020-2020-202020202020");
        public static readonly Guid DemoSimpleLandlordId = Guid.Parse("30303030-3030-3030-3030-303030303030");

        public static async Task SeedAsync(DataContext context, bool force = false)
        {
            if (!force && await context.Users.AnyAsync())
            {
                await EnsureLandlordWalletTransactionsAsync(context);
                await EnsureVipPackagesAsync(context);
                return;
            }

            // Clear existing seed data to prepare clean Da Nang environment
            await context.Database.ExecuteSqlRawAsync(@"
                TRUNCATE TABLE 
                    users, locations, rentals, rooms, amenities, room_amenities, room_images, 
                    rental_images, rental_documents, favorite_rooms, preorders, room_rental_periods, 
                    feedback, tenant_reviews, wallets, wallet_transactions, notifications, reports, 
                    lifestyle_profiles, user_preferences, user_preference_districts, user_preference_amenities, 
                    interests, user_interests, languages, user_languages, roommate_matches, 
                    roommate_ratings, user_room_interactions, vip_packages, user_vip_purchases,
                    moderation_queue, moderator_logs, user_warnings, blog_posts, blog_categories, blog_tags, blog_post_tags,
                    payment_orders, platform_ledger_entries
                RESTART IDENTITY CASCADE;
            ");

            var passwordHash = BCrypt.Net.BCrypt.HashPassword("Password123@");

            // ==================== 1. USERS (KHU VỰC ĐÀ NẴNG) ====================
            var tenant = new User
            {
                Id = DemoTenantId,
                Email = "duynguyen@gmail.com",
                PasswordHash = passwordHash,
                FullName = "Nguyễn Văn Duy",
                Phone = "0905123456",
                Role = UserRoleEnum.TENANT,
                Status = UserStatusEnum.ACTIVE,
                Gender = "MALE",
                BirthYear = 2001,
                IsVip = true,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var landlord1 = new User
            {
                Id = DemoLandlordId,
                Email = "cuongngocdoan@gmail.com",
                PasswordHash = passwordHash,
                FullName = "Đoàn Ngọc Cường",
                Phone = "0905888999",
                Role = UserRoleEnum.LANDLORD,
                Status = UserStatusEnum.ACTIVE,
                Gender = "MALE",
                BirthYear = 1982,
                IsVip = true,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var landlord2 = new User
            {
                Id = DemoLandlord2Id,
                Email = "bich.ngoc.landlord@danang.vn",
                PasswordHash = passwordHash,
                FullName = "Nguyễn Thị Bích Ngọc",
                Phone = "0905777666",
                Role = UserRoleEnum.LANDLORD,
                Status = UserStatusEnum.ACTIVE,
                Gender = "FEMALE",
                BirthYear = 1986,
                IsVip = true,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var admin = new User
            {
                Id = DemoAdminId,
                Email = "tienpham@gmail.com",
                PasswordHash = passwordHash,
                FullName = "Phạm Văn Tiến",
                Phone = "0905000001",
                Role = UserRoleEnum.ADMIN,
                Status = UserStatusEnum.ACTIVE,
                Gender = "MALE",
                BirthYear = 1990,
                IsVip = true,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var roommate1 = new User
            {
                Id = DemoRoommate1Id,
                Email = "le.thi.mai@danang.vn",
                PasswordHash = passwordHash,
                FullName = "Lê Thị Mai",
                Phone = "0905333444",
                Role = UserRoleEnum.TENANT,
                Status = UserStatusEnum.ACTIVE,
                Gender = "FEMALE",
                BirthYear = 2003,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var roommate2 = new User
            {
                Id = DemoRoommate2Id,
                Email = "hoang.nam.fpt@danang.vn",
                PasswordHash = passwordHash,
                FullName = "Hoàng Nam",
                Phone = "0905555666",
                Role = UserRoleEnum.TENANT,
                Status = UserStatusEnum.ACTIVE,
                Gender = "MALE",
                BirthYear = 2000,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var roommate3 = new User
            {
                Id = DemoRoommate3Id,
                Email = "nhat.huy.dut@danang.vn",
                PasswordHash = passwordHash,
                FullName = "Nguyễn Nhật Huy",
                Phone = "0905777888",
                Role = UserRoleEnum.TENANT,
                Status = UserStatusEnum.ACTIVE,
                Gender = "MALE",
                BirthYear = 2002,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var roommate4 = new User
            {
                Id = DemoRoommate4Id,
                Email = "thu.thao.ufl@danang.vn",
                PasswordHash = passwordHash,
                FullName = "Trần Thu Thảo",
                Phone = "0905222111",
                Role = UserRoleEnum.TENANT,
                Status = UserStatusEnum.ACTIVE,
                Gender = "FEMALE",
                BirthYear = 2004,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var roommate5 = new User
            {
                Id = DemoRoommate5Id,
                Email = "minh.tri.due@danang.vn",
                PasswordHash = passwordHash,
                FullName = "Đặng Minh Trí",
                Phone = "0905666777",
                Role = UserRoleEnum.TENANT,
                Status = UserStatusEnum.ACTIVE,
                Gender = "MALE",
                BirthYear = 1999,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var simpleUser = new User
            {
                Id = DemoSimpleUserId,
                Email = "user@RentMate.vn",
                PasswordHash = passwordHash,
                FullName = "Trần Đình Trọng",
                Phone = "0905111222",
                Role = UserRoleEnum.TENANT,
                Status = UserStatusEnum.ACTIVE,
                Gender = "MALE",
                BirthYear = 2001,
                IsVip = true,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var simpleAdmin = new User
            {
                Id = DemoSimpleAdminId,
                Email = "admin@RentMate.vn",
                PasswordHash = passwordHash,
                FullName = "Nguyễn Hữu Thắng",
                Phone = "0905999888",
                Role = UserRoleEnum.ADMIN,
                Status = UserStatusEnum.ACTIVE,
                Gender = "MALE",
                BirthYear = 1990,
                IsVip = true,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var simpleLandlord = new User
            {
                Id = DemoSimpleLandlordId,
                Email = "landlord@RentMate.vn",
                PasswordHash = passwordHash,
                FullName = "Trần Thị Ánh Tuyết",
                Phone = "0905333777",
                Role = UserRoleEnum.LANDLORD,
                Status = UserStatusEnum.ACTIVE,
                Gender = "FEMALE",
                BirthYear = 1985,
                IsVip = true,
                AvatarUrl = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await context.Users.AddRangeAsync(tenant, landlord1, landlord2, admin, roommate1, roommate2, roommate3, roommate4, roommate5, simpleUser, simpleAdmin, simpleLandlord);

            // ==================== 2. WALLETS & TRANSACTIONS ====================
            var tenantWallet = new Wallet { Id = Guid.NewGuid(), UserId = DemoTenantId, Balance = 8500000m, CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };
            var landlord1Wallet = new Wallet { Id = Guid.NewGuid(), UserId = DemoLandlordId, Balance = 35000000m, CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };
            var landlord2Wallet = new Wallet { Id = Guid.NewGuid(), UserId = DemoLandlord2Id, Balance = 28000000m, CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };
            var roommate2Wallet = new Wallet { Id = Guid.NewGuid(), UserId = DemoRoommate2Id, Balance = 5000000m, CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };

            var simpleUserWallet = new Wallet { Id = Guid.NewGuid(), UserId = DemoSimpleUserId, Balance = 6000000m, CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };
            var simpleAdminWallet = new Wallet { Id = Guid.NewGuid(), UserId = DemoSimpleAdminId, Balance = 100000000m, CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };
            var simpleLandlordWallet = new Wallet { Id = Guid.NewGuid(), UserId = DemoSimpleLandlordId, Balance = 25000000m, CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };
            await context.Wallets.AddRangeAsync(tenantWallet, landlord1Wallet, landlord2Wallet, roommate2Wallet, simpleUserWallet, simpleAdminWallet, simpleLandlordWallet);

            await context.WalletTransactions.AddRangeAsync(
                new WalletTransaction
                {
                    Id = Guid.NewGuid(),
                    WalletId = tenantWallet.Id,
                    TransactionType = TransactionTypeEnum.DEPOSIT,
                    Amount = 10000000m,
                    Status = TransactionStatusEnum.SUCCESS,
                    Description = "Nạp tiền vào ví RentMate qua VNPay",
                    CreatedAt = DateTime.UtcNow.AddDays(-15)
                },
                new WalletTransaction
                {
                    Id = Guid.NewGuid(),
                    WalletId = tenantWallet.Id,
                    TransactionType = TransactionTypeEnum.PAYMENT,
                    Amount = -1500000m,
                    Status = TransactionStatusEnum.SUCCESS,
                    Description = "Thanh toán đặt cọc phòng Studio Penthouse Bạch Đằng",
                    CreatedAt = DateTime.UtcNow.AddDays(-10)
                },
                new WalletTransaction
                {
                    Id = Guid.NewGuid(),
                    WalletId = landlord1Wallet.Id,
                    TransactionType = TransactionTypeEnum.PREORDER,
                    Amount = 1425000m,
                    Status = TransactionStatusEnum.SUCCESS,
                    Description = "Nhận tiền đặt cọc phòng 601 Sông Hàn (đã trừ 5% phí nền tảng)",
                    CreatedAt = DateTime.UtcNow.AddHours(-8)
                },
                new WalletTransaction
                {
                    Id = Guid.NewGuid(),
                    WalletId = landlord1Wallet.Id,
                    TransactionType = TransactionTypeEnum.DEPOSIT,
                    Amount = 5000000m,
                    Status = TransactionStatusEnum.SUCCESS,
                    Description = "Nạp tiền vào ví qua cổng thanh toán VNPay",
                    CreatedAt = DateTime.UtcNow.AddDays(-2)
                },
                new WalletTransaction
                {
                    Id = Guid.NewGuid(),
                    WalletId = landlord1Wallet.Id,
                    TransactionType = TransactionTypeEnum.WITHDRAW,
                    Amount = 2000000m,
                    Status = TransactionStatusEnum.SUCCESS,
                    Description = "Rút tiền về tài khoản ngân hàng",
                    CreatedAt = DateTime.UtcNow.AddDays(-5)
                },
                new WalletTransaction
                {
                    Id = Guid.NewGuid(),
                    WalletId = landlord1Wallet.Id,
                    TransactionType = TransactionTypeEnum.PAYMENT,
                    Amount = 99000m,
                    Status = TransactionStatusEnum.SUCCESS,
                    Description = "Thanh toán phí VIP tháng 10/2026",
                    CreatedAt = DateTime.UtcNow.AddDays(-19)
                },
                new WalletTransaction
                {
                    Id = Guid.NewGuid(),
                    WalletId = landlord1Wallet.Id,
                    TransactionType = TransactionTypeEnum.REFUND,
                    Amount = 3000000m,
                    Status = TransactionStatusEnum.SUCCESS,
                    Description = "Hoàn tiền đặt cọc phòng 302",
                    CreatedAt = DateTime.UtcNow.AddDays(-22)
                },
                new WalletTransaction
                {
                    Id = Guid.NewGuid(),
                    WalletId = landlord1Wallet.Id,
                    TransactionType = TransactionTypeEnum.DEPOSIT,
                    Amount = 45000000m,
                    Status = TransactionStatusEnum.SUCCESS,
                    Description = "Nạp tiền vào ví qua cổng thanh toán VNPay",
                    CreatedAt = DateTime.UtcNow.AddDays(-30)
                },
                new WalletTransaction
                {
                    Id = Guid.NewGuid(),
                    WalletId = landlord1Wallet.Id,
                    TransactionType = TransactionTypeEnum.WITHDRAW,
                    Amount = 13000000m,
                    Status = TransactionStatusEnum.SUCCESS,
                    Description = "Rút tiền về tài khoản ngân hàng",
                    CreatedAt = DateTime.UtcNow.AddDays(-35)
                }
            );

            // ==================== 3. AMENITIES ====================
            var wifi = new Amenity { Id = Guid.NewGuid(), Name = "Wifi tốc độ cao", Icon = "wifi" };
            var ac = new Amenity { Id = Guid.NewGuid(), Name = "Điều hòa Inverter", Icon = "air-vent" };
            var heater = new Amenity { Id = Guid.NewGuid(), Name = "Bình nóng lạnh", Icon = "flame" };
            var washer = new Amenity { Id = Guid.NewGuid(), Name = "Máy giặt chung / riêng", Icon = "washer" };
            var fridge = new Amenity { Id = Guid.NewGuid(), Name = "Tủ lạnh Inverter", Icon = "refrigerator" };
            var parking = new Amenity { Id = Guid.NewGuid(), Name = "Chỗ để xe an ninh tầng trệt", Icon = "bike" };
            var security = new Amenity { Id = Guid.NewGuid(), Name = "Khóa vân tay & Camera 24/7", Icon = "shield-check" };
            var balcony = new Amenity { Id = Guid.NewGuid(), Name = "Ban công view thoáng", Icon = "sun" };
            var kitchen = new Amenity { Id = Guid.NewGuid(), Name = "Bếp nấu ăn riêng biệt", Icon = "utensils" };
            var elevator = new Amenity { Id = Guid.NewGuid(), Name = "Thang máy thẻ từ", Icon = "chevrons-up-down" };
            var freeTime = new Amenity { Id = Guid.NewGuid(), Name = "Giờ giấc tự do 24/24", Icon = "clock" };
            var pet = new Amenity { Id = Guid.NewGuid(), Name = "Cho phép nuôi thú cưng nhỏ", Icon = "dog" };

            await context.Amenities.AddRangeAsync(wifi, ac, heater, washer, fridge, parking, security, balcony, kitchen, elevator, freeTime, pet);

            // ==================== 4. LOCATIONS (CÁC QUẬN TẠI ĐÀ NẴNG) ====================
            var locHaiChau1 = new Location
            {
                Id = Guid.NewGuid(),
                Address = "154 Bạch Đằng, Phường Hải Châu 1",
                District = "Hải Châu",
                City = "Đà Nẵng",
                Latitude = 16.0678,
                Longitude = 108.2241,
                CreatedAt = DateTime.UtcNow
            };

            var locHaiChau2 = new Location
            {
                Id = Guid.NewGuid(),
                Address = "215 Nguyễn Văn Linh, Phường Nam Dương",
                District = "Hải Châu",
                City = "Đà Nẵng",
                Latitude = 16.0610,
                Longitude = 108.2165,
                CreatedAt = DateTime.UtcNow
            };

            var locNguHanhSon1 = new Location
            {
                Id = Guid.NewGuid(),
                Address = "72 Châu Thị Vĩnh Tế, Phường Mỹ An",
                District = "Ngũ Hành Sơn",
                City = "Đà Nẵng",
                Latitude = 16.0504,
                Longitude = 108.2392,
                CreatedAt = DateTime.UtcNow
            };

            var locNguHanhSon2 = new Location
            {
                Id = Guid.NewGuid(),
                Address = "18 Võ Nguyên Giáp, Phường Khuê Mỹ",
                District = "Ngũ Hành Sơn",
                City = "Đà Nẵng",
                Latitude = 16.0350,
                Longitude = 108.2480,
                CreatedAt = DateTime.UtcNow
            };

            var locSonTra1 = new Location
            {
                Id = Guid.NewGuid(),
                Address = "35 Võ Văn Kiệt, Phường An Hải Đông",
                District = "Sơn Trà",
                City = "Đà Nẵng",
                Latitude = 16.0615,
                Longitude = 108.2355,
                CreatedAt = DateTime.UtcNow
            };

            var locSonTra2 = new Location
            {
                Id = Guid.NewGuid(),
                Address = "18 Hà Bổng, Phường Phước Mỹ",
                District = "Sơn Trà",
                City = "Đà Nẵng",
                Latitude = 16.0660,
                Longitude = 108.2435,
                CreatedAt = DateTime.UtcNow
            };

            var locThanhKhe = new Location
            {
                Id = Guid.NewGuid(),
                Address = "85 Dũng Sĩ Thanh Khê, Phường Thanh Khê Tây",
                District = "Thanh Khê",
                City = "Đà Nẵng",
                Latitude = 16.0732,
                Longitude = 108.1725,
                CreatedAt = DateTime.UtcNow
            };

            var locLienChieu = new Location
            {
                Id = Guid.NewGuid(),
                Address = "120 Nguyễn Lương Bằng, Phường Hòa Khánh Bắc",
                District = "Liên Chiểu",
                City = "Đà Nẵng",
                Latitude = 16.0755,
                Longitude = 108.1502,
                CreatedAt = DateTime.UtcNow
            };

            var locCamLe = new Location
            {
                Id = Guid.NewGuid(),
                Address = "68 Cách Mạng Tháng Tám, Phường Khuê Trung",
                District = "Cẩm Lệ",
                City = "Đà Nẵng",
                Latitude = 16.0280,
                Longitude = 108.2090,
                CreatedAt = DateTime.UtcNow
            };

            await context.Locations.AddRangeAsync(
                locHaiChau1, locHaiChau2, locNguHanhSon1, locNguHanhSon2, 
                locSonTra1, locSonTra2, locThanhKhe, locLienChieu, locCamLe
            );

            // ==================== 5. RENTALS (TOÀ NHÀ / KHU TRỌ TẠI ĐÀ NẴNG) ====================
            var rental1 = new Rental
            {
                Id = Guid.NewGuid(),
                OwnerId = DemoLandlordId,
                LocationId = locHaiChau1.Id,
                Title = "Tòa căn hộ cao cấp Sông Hàn Riverside Hải Châu",
                Summary = "Căn hộ dịch vụ cao cấp ngay trung tâm Bạch Đằng, view trực diện Sông Hàn",
                Description = "Tòa nhà 7 tầng thang máy thẻ từ, bảo vệ và camera an ninh 24/7. Tọa lạc ngay cung đường Bạch Đằng sầm uất nhất Đà Nẵng, ngắm trọn Cầu Rồng và pháo hoa quốc tế DIFF.",
                PropertyType = PropertyTypeEnum.apartment,
                AvailableRooms = 4,
                Status = RentalStatusEnum.AVAILABLE,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var rental2 = new Rental
            {
                Id = Guid.NewGuid(),
                OwnerId = DemoLandlord2Id,
                LocationId = locNguHanhSon1.Id,
                Title = "Khu trọ sinh viên & KTX An Thượng Ngũ Hành Sơn",
                Summary = "Cách ĐH Kinh Tế Đà Nẵng 300m, đi bộ 5 phút ra bãi biển Mỹ Khê",
                Description = "Khu trọ sinh viên và người trẻ năng động tại khu phố du lịch An Thượng. Giờ giấc tự do, có gác lửng cao ráo, máy giặt sấy tầng thượng, wifi cáp quang tốc độ cao.",
                PropertyType = PropertyTypeEnum.boarding_house,
                AvailableRooms = 6,
                Status = RentalStatusEnum.AVAILABLE,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var rental3 = new Rental
            {
                Id = Guid.NewGuid(),
                OwnerId = DemoLandlordId,
                LocationId = locSonTra1.Id,
                Title = "Studio Luxury view Cầu Rồng & Biển Sơn Trà",
                Summary = "Căn hộ Studio tiện nghi đón gió biển, trục đường huyết mạch Võ Văn Kiệt",
                Description = "Căn hộ studio full nội thất sang trọng, trang bị smart lock vân tay, bếp từ âm, tủ lạnh inverter, sofa giường êm ái. Rất thích hợp cho chuyên viên, lập trình viên remote.",
                PropertyType = PropertyTypeEnum.studio,
                AvailableRooms = 3,
                Status = RentalStatusEnum.AVAILABLE,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var rental4 = new Rental
            {
                Id = Guid.NewGuid(),
                OwnerId = DemoLandlordId,
                LocationId = locThanhKhe.Id,
                Title = "Khu trọ sinh viên Bách Khoa Thanh Khê",
                Summary = "Phòng trọ khép kín giá rẻ gần ĐH Bách Khoa và CĐ Thương Mại",
                Description = "Nhà nguyên căn 3 tầng chia phòng độc lập, có nhà để xe tầng trệt có camera giám sát. Khu dân trí cao, gần chợ và bến xe buýt.",
                PropertyType = PropertyTypeEnum.boarding_house,
                AvailableRooms = 5,
                Status = RentalStatusEnum.AVAILABLE,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var rental5 = new Rental
            {
                Id = Guid.NewGuid(),
                OwnerId = DemoLandlordId,
                LocationId = locLienChieu.Id,
                Title = "Căn hộ mini Làng Đại Học Liên Chiểu",
                Summary = "Căn hộ mini 1 phòng ngủ khép kín, tiện ích đồng bộ giá ưu đãi cho sinh viên",
                Description = "Tòa nhà căn hộ mini mới xây 100%, trang bị đầy đủ điều hòa, bình nóng lạnh, bàn học rộng rãi. Nằm ngay trục Nguyễn Lương Bằng, thuận tiện học tập ĐH Bách Khoa và ĐH Sư Phạm.",
                PropertyType = PropertyTypeEnum.apartment,
                AvailableRooms = 4,
                Status = RentalStatusEnum.AVAILABLE,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var rental6 = new Rental
            {
                Id = Guid.NewGuid(),
                OwnerId = DemoLandlord2Id,
                LocationId = locSonTra2.Id,
                Title = "Căn hộ Studio Hà Bổng sát biển Mỹ Khê",
                Summary = "Chỉ 200m đi bộ ra bãi tắm Mỹ Khê, không gian thoáng đãng ngập tràn gió biển",
                Description = "Tòa studio 5 tầng mới hoàn thiện, đầy đủ nội thất cao cấp: nệm lò xo, bếp điện từ, máy giặt riêng từng phòng, khóa vân tay và camera an ninh.",
                PropertyType = PropertyTypeEnum.studio,
                AvailableRooms = 3,
                Status = RentalStatusEnum.AVAILABLE,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var rental7 = new Rental
            {
                Id = Guid.NewGuid(),
                OwnerId = DemoLandlord2Id,
                LocationId = locHaiChau2.Id,
                Title = "Tòa nhà căn hộ dịch vụ Nguyễn Văn Linh",
                Summary = "Trung tâm tài chính Đà Nẵng, thuận tiện đi lại sân bay quốc tế và các văn phòng lớn",
                Description = "Căn hộ 1 phòng ngủ và studio hiện đại, dịch vụ dọn phòng hàng tuần, an ninh tuyệt đối, khu vực nhiều tiện ích ăn uống, ngân hàng, rạp chiếu phim.",
                PropertyType = PropertyTypeEnum.apartment,
                AvailableRooms = 4,
                Status = RentalStatusEnum.AVAILABLE,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var rental8 = new Rental
            {
                Id = Guid.NewGuid(),
                OwnerId = DemoLandlord2Id,
                LocationId = locCamLe.Id,
                Title = "Nhà phố nguyên căn sinh thái Cẩm Lệ",
                Summary = "Khu vực yên tĩnh, nhiều cây xanh mát mẻ, gần trường ĐH Ngoại Ngữ Đà Nẵng",
                Description = "Nhà phố 3 tầng gồm nhiều phòng ngủ khép kín thoáng mát, sân vườn rộng để xe thoải mái, giá thuê cực tốt cho sinh viên và nhóm bạn ở ghép.",
                PropertyType = PropertyTypeEnum.house,
                AvailableRooms = 3,
                Status = RentalStatusEnum.AVAILABLE,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await context.Rentals.AddRangeAsync(rental1, rental2, rental3, rental4, rental5, rental6, rental7, rental8);

            // Rental Images
            await context.RentalImages.AddRangeAsync(
                new RentalImage { Id = Guid.NewGuid(), RentalId = rental1.Id, ImageUrl = "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80", DisplayOrder = 0, CreatedAt = DateTime.UtcNow },
                new RentalImage { Id = Guid.NewGuid(), RentalId = rental2.Id, ImageUrl = "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80", DisplayOrder = 0, CreatedAt = DateTime.UtcNow },
                new RentalImage { Id = Guid.NewGuid(), RentalId = rental3.Id, ImageUrl = "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80", DisplayOrder = 0, CreatedAt = DateTime.UtcNow },
                new RentalImage { Id = Guid.NewGuid(), RentalId = rental4.Id, ImageUrl = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80", DisplayOrder = 0, CreatedAt = DateTime.UtcNow },
                new RentalImage { Id = Guid.NewGuid(), RentalId = rental5.Id, ImageUrl = "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80", DisplayOrder = 0, CreatedAt = DateTime.UtcNow },
                new RentalImage { Id = Guid.NewGuid(), RentalId = rental6.Id, ImageUrl = "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80", DisplayOrder = 0, CreatedAt = DateTime.UtcNow },
                new RentalImage { Id = Guid.NewGuid(), RentalId = rental7.Id, ImageUrl = "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=800&q=80", DisplayOrder = 0, CreatedAt = DateTime.UtcNow },
                new RentalImage { Id = Guid.NewGuid(), RentalId = rental8.Id, ImageUrl = "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80", DisplayOrder = 0, CreatedAt = DateTime.UtcNow }
            );

            // ==================== 6. ROOMS (CÁC PHÒNG TRỌ ĐÀ NẴNG) ====================
            var room1 = new Room
            {
                Id = Guid.Parse("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
                RentalId = rental1.Id,
                RoomName = "Studio Penthouse 601 Sông Hàn",
                Title = "Studio cao cấp view trực diện Sông Hàn & Cầu Rồng lung linh",
                Description = "Căn hộ studio 35m2 nội thất chuẩn khách sạn 4 sao, ban công kính lớn ngắm trọn sông Hàn và pháo hoa quốc tế. Đầy đủ bếp từ, máy giặt riêng, smart TV, sofa cao cấp.",
                RoomType = RoomTypeEnum.STUDIO,
                Price = 6500000m,
                SizeM2 = 35m,
                MaxOccupants = 2,
                Status = RoomStatusEnum.AVAILABLE,
                SearchCount = 142,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var room2 = new Room
            {
                Id = Guid.Parse("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"),
                RentalId = rental1.Id,
                RoomName = "Phòng 302 Ban Công Hải Châu",
                Title = "Phòng riêng full đồ trung tâm Hải Châu gần ĐH Ngoại Ngữ",
                Description = "Phòng riêng 24m2 thoáng mát, cửa sổ lớn đón ánh sáng tự nhiên. Giường nệm cao su non 1m6, tủ âm tường, bàn làm việc rộng rãi cho người đi làm.",
                RoomType = RoomTypeEnum.PRIVATE,
                Price = 3800000m,
                SizeM2 = 24m,
                MaxOccupants = 1,
                Status = RoomStatusEnum.AVAILABLE,
                SearchCount = 98,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var room3 = new Room
            {
                Id = Guid.Parse("cccccccc-cccc-cccc-cccc-cccccccccccc"),
                RentalId = rental2.Id,
                RoomName = "Phòng Ghép Nam Châu Thị Vĩnh Tế",
                Title = "Tìm bạn nam sinh viên ghép phòng gần ĐH Kinh Tế Đà Nẵng",
                Description = "Phòng 32m2 có gác lửng kiên cố, cách ĐH Kinh Tế ĐHĐN 300m, đi bộ 5 phút ra biển Mỹ Khê. Hiện đã có 1 bạn nam sinh viên năm 3 hiền lành sạch sẽ, chia đôi chi phí chỉ 1tr5/người/tháng.",
                RoomType = RoomTypeEnum.SHARED,
                Price = 1500000m,
                SizeM2 = 32m,
                MaxOccupants = 2,
                Status = RoomStatusEnum.AVAILABLE,
                SearchCount = 125,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var room4 = new Room
            {
                Id = Guid.Parse("dddddddd-dddd-dddd-dddd-dddddddddddd"),
                RentalId = rental2.Id,
                RoomName = "Phòng Đơn Nữ Mỹ An",
                Title = "Phòng đơn khép kín an ninh cho nữ gần biển Mỹ Khê",
                Description = "Phòng trọ yên tĩnh, giờ giấc tự do không chung chủ, bảo vệ và camera 24/7, khóa vân tay thẻ từ. Thích hợp cho bạn nữ sinh viên hoặc người đi làm thích không gian riêng tư gần biển.",
                RoomType = RoomTypeEnum.PRIVATE,
                Price = 2800000m,
                SizeM2 = 20m,
                MaxOccupants = 1,
                Status = RoomStatusEnum.AVAILABLE,
                SearchCount = 88,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var room5 = new Room
            {
                Id = Guid.Parse("eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee"),
                RentalId = rental3.Id,
                RoomName = "Studio Ocean View 401 Võ Văn Kiệt",
                Title = "Căn hộ Studio tiện nghi đón gió biển Sơn Trà",
                Description = "Tọa lạc trên trục đường lớn Võ Văn Kiệt nối thẳng Cầu Rồng ra bãi tắm Mỹ Khê. Trang bị sofa, tủ lạnh inverter, bếp riêng. Tối ưu cho remote worker / IT nomad làm việc hiệu quả.",
                RoomType = RoomTypeEnum.STUDIO,
                Price = 5200000m,
                SizeM2 = 30m,
                MaxOccupants = 2,
                Status = RoomStatusEnum.AVAILABLE,
                SearchCount = 136,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var room6 = new Room
            {
                Id = Guid.Parse("ffffffff-ffff-ffff-ffff-ffffffffffff"),
                RentalId = rental4.Id,
                RoomName = "Phòng Trọ Thanh Khê 201",
                Title = "Phòng trọ có gác lửng giá rẻ gần ĐH Bách Khoa & ĐH Sư Phạm",
                Description = "Phòng trọ sinh viên sạch sẽ, có gác lửng cao ráo, điện nước đồng hồ riêng tính giá nhà nước. Gần chợ Thanh Khê và trạm xe buýt thuận tiện di chuyển.",
                RoomType = RoomTypeEnum.PRIVATE,
                Price = 2000000m,
                SizeM2 = 22m,
                MaxOccupants = 2,
                Status = RoomStatusEnum.AVAILABLE,
                SearchCount = 74,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var room7 = new Room
            {
                Id = Guid.Parse("12345678-1234-1234-1234-123456789abc"),
                RentalId = rental5.Id,
                RoomName = "Căn Hộ 1PN Làng Đại Học Liên Chiểu",
                Title = "Căn hộ 1 phòng ngủ thoáng mát khu đô thị sinh viên Liên Chiểu",
                Description = "Căn hộ 1 phòng ngủ riêng biệt, phòng khách và bếp liên thông, ban công đón gió mát. Tiện ích đầy đủ máy giặt, điều hòa inverter, wifi cực mạnh.",
                RoomType = RoomTypeEnum.APARTMENT,
                Price = 3500000m,
                SizeM2 = 40m,
                MaxOccupants = 3,
                Status = RoomStatusEnum.AVAILABLE,
                SearchCount = 89,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var room8 = new Room
            {
                Id = Guid.Parse("22223333-4444-5555-6666-777788889999"),
                RentalId = rental6.Id,
                RoomName = "Studio Biển Mỹ Khê 301 Hà Bổng",
                Title = "Studio hiện đại cách bãi tắm Mỹ Khê 200m Sơn Trà",
                Description = "Studio cao cấp hướng biển, đi bộ 3 phút chạm chân vào cát biển Mỹ Khê. Trang bị giường King size, máy giặt sấy riêng, tủ lạnh hai cánh, bếp nấu sang trọng.",
                RoomType = RoomTypeEnum.STUDIO,
                Price = 4800000m,
                SizeM2 = 28m,
                MaxOccupants = 2,
                Status = RoomStatusEnum.AVAILABLE,
                SearchCount = 115,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var room9 = new Room
            {
                Id = Guid.Parse("33334444-5555-6666-7777-88889999aaaa"),
                RentalId = rental7.Id,
                RoomName = "Căn Hộ 1PN Nguyễn Văn Linh Hải Châu",
                Title = "Căn hộ 1PN trung tâm tài chính Nguyễn Văn Linh",
                Description = "Căn hộ 1 phòng ngủ cao cấp ngay trục tài chính sầm uất Nguyễn Văn Linh. Gần các ngân hàng, tòa nhà văn phòng, thích hợp cho chuyên viên và chuyên gia nước ngoài.",
                RoomType = RoomTypeEnum.APARTMENT,
                Price = 6000000m,
                SizeM2 = 45m,
                MaxOccupants = 2,
                Status = RoomStatusEnum.AVAILABLE,
                SearchCount = 104,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var room10 = new Room
            {
                Id = Guid.Parse("44445555-6666-7777-8888-9999aaaabbbb"),
                RentalId = rental8.Id,
                RoomName = "Phòng Khép Kín Cẩm Lệ 202",
                Title = "Phòng trọ yên tĩnh thoáng mát gần ĐH Ngoại Ngữ Cẩm Lệ",
                Description = "Phòng khép kín sạch đẹp trong nhà phố nguyên căn, ban công ngập tràn ánh nắng và cây xanh. Giá cực kỳ ưu đãi cho sinh viên học tập lâu dài.",
                RoomType = RoomTypeEnum.PRIVATE,
                Price = 2400000m,
                SizeM2 = 25m,
                MaxOccupants = 2,
                Status = RoomStatusEnum.AVAILABLE,
                SearchCount = 68,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await context.Rooms.AddRangeAsync(room1, room2, room3, room4, room5, room6, room7, room8, room9, room10);

            // Room Images
            await context.RoomImages.AddRangeAsync(
                new RoomImage { Id = Guid.NewGuid(), RoomId = room1.Id, ImageUrl = "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80", IsPrimary = true, CreatedAt = DateTime.UtcNow },
                new RoomImage { Id = Guid.NewGuid(), RoomId = room1.Id, ImageUrl = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80", IsPrimary = false, CreatedAt = DateTime.UtcNow },
                new RoomImage { Id = Guid.NewGuid(), RoomId = room2.Id, ImageUrl = "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80", IsPrimary = true, CreatedAt = DateTime.UtcNow },
                new RoomImage { Id = Guid.NewGuid(), RoomId = room3.Id, ImageUrl = "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80", IsPrimary = true, CreatedAt = DateTime.UtcNow },
                new RoomImage { Id = Guid.NewGuid(), RoomId = room10.Id, ImageUrl = "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80", IsPrimary = true, CreatedAt = DateTime.UtcNow },
                new RoomImage { Id = Guid.NewGuid(), RoomId = room5.Id, ImageUrl = "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80", IsPrimary = true, CreatedAt = DateTime.UtcNow },
                new RoomImage { Id = Guid.NewGuid(), RoomId = room6.Id, ImageUrl = "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=800&q=80", IsPrimary = true, CreatedAt = DateTime.UtcNow },
                new RoomImage { Id = Guid.NewGuid(), RoomId = room7.Id, ImageUrl = "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80", IsPrimary = true, CreatedAt = DateTime.UtcNow },
                new RoomImage { Id = Guid.NewGuid(), RoomId = room8.Id, ImageUrl = "https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?auto=format&fit=crop&w=800&q=80", IsPrimary = true, CreatedAt = DateTime.UtcNow },
                new RoomImage { Id = Guid.NewGuid(), RoomId = room9.Id, ImageUrl = "https://images.unsplash.com/photo-1502005229762-ee1b2b814674?auto=format&fit=crop&w=800&q=80", IsPrimary = true, CreatedAt = DateTime.UtcNow },
                new RoomImage { Id = Guid.NewGuid(), RoomId = room10.Id, ImageUrl = "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=800&q=80", IsPrimary = true, CreatedAt = DateTime.UtcNow }
            );

            // Room Amenities
            await context.RoomAmenities.AddRangeAsync(
                new RoomAmenity { RoomId = room1.Id, AmenityId = wifi.Id },
                new RoomAmenity { RoomId = room1.Id, AmenityId = ac.Id },
                new RoomAmenity { RoomId = room1.Id, AmenityId = heater.Id },
                new RoomAmenity { RoomId = room1.Id, AmenityId = balcony.Id },
                new RoomAmenity { RoomId = room1.Id, AmenityId = security.Id },
                new RoomAmenity { RoomId = room1.Id, AmenityId = kitchen.Id },
                new RoomAmenity { RoomId = room1.Id, AmenityId = elevator.Id },

                new RoomAmenity { RoomId = room2.Id, AmenityId = wifi.Id },
                new RoomAmenity { RoomId = room2.Id, AmenityId = ac.Id },
                new RoomAmenity { RoomId = room2.Id, AmenityId = heater.Id },
                new RoomAmenity { RoomId = room2.Id, AmenityId = parking.Id },

                new RoomAmenity { RoomId = room3.Id, AmenityId = wifi.Id },
                new RoomAmenity { RoomId = room3.Id, AmenityId = ac.Id },
                new RoomAmenity { RoomId = room3.Id, AmenityId = washer.Id },
                new RoomAmenity { RoomId = room3.Id, AmenityId = parking.Id },
                new RoomAmenity { RoomId = room3.Id, AmenityId = freeTime.Id },

                new RoomAmenity { RoomId = room4.Id, AmenityId = wifi.Id },
                new RoomAmenity { RoomId = room4.Id, AmenityId = ac.Id },
                new RoomAmenity { RoomId = room4.Id, AmenityId = security.Id },
                new RoomAmenity { RoomId = room4.Id, AmenityId = heater.Id },

                new RoomAmenity { RoomId = room5.Id, AmenityId = wifi.Id },
                new RoomAmenity { RoomId = room5.Id, AmenityId = ac.Id },
                new RoomAmenity { RoomId = room5.Id, AmenityId = kitchen.Id },
                new RoomAmenity { RoomId = room5.Id, AmenityId = fridge.Id },
                new RoomAmenity { RoomId = room5.Id, AmenityId = balcony.Id },

                new RoomAmenity { RoomId = room6.Id, AmenityId = wifi.Id },
                new RoomAmenity { RoomId = room6.Id, AmenityId = parking.Id },
                new RoomAmenity { RoomId = room6.Id, AmenityId = heater.Id },
                new RoomAmenity { RoomId = room6.Id, AmenityId = freeTime.Id },

                new RoomAmenity { RoomId = room7.Id, AmenityId = wifi.Id },
                new RoomAmenity { RoomId = room7.Id, AmenityId = ac.Id },
                new RoomAmenity { RoomId = room7.Id, AmenityId = kitchen.Id },
                new RoomAmenity { RoomId = room7.Id, AmenityId = washer.Id },

                new RoomAmenity { RoomId = room8.Id, AmenityId = wifi.Id },
                new RoomAmenity { RoomId = room8.Id, AmenityId = ac.Id },
                new RoomAmenity { RoomId = room8.Id, AmenityId = balcony.Id },
                new RoomAmenity { RoomId = room8.Id, AmenityId = washer.Id },
                new RoomAmenity { RoomId = room8.Id, AmenityId = pet.Id },

                new RoomAmenity { RoomId = room9.Id, AmenityId = wifi.Id },
                new RoomAmenity { RoomId = room9.Id, AmenityId = ac.Id },
                new RoomAmenity { RoomId = room9.Id, AmenityId = kitchen.Id },
                new RoomAmenity { RoomId = room9.Id, AmenityId = elevator.Id },

                new RoomAmenity { RoomId = room10.Id, AmenityId = wifi.Id },
                new RoomAmenity { RoomId = room10.Id, AmenityId = ac.Id },
                new RoomAmenity { RoomId = room10.Id, AmenityId = heater.Id },
                new RoomAmenity { RoomId = room10.Id, AmenityId = parking.Id },
                new RoomAmenity { RoomId = room10.Id, AmenityId = balcony.Id },
                new RoomAmenity { RoomId = room10.Id, AmenityId = security.Id },
                new RoomAmenity { RoomId = room10.Id, AmenityId = washer.Id },
                new RoomAmenity { RoomId = room10.Id, AmenityId = fridge.Id }
            );

            // ==================== 7. FAVORITE ROOM FOR TENANT ====================
            await context.FavoriteRooms.AddRangeAsync(
                new FavoriteRoom { UserId = DemoTenantId, RoomId = room1.Id, CreatedAt = DateTime.UtcNow },
                new FavoriteRoom { UserId = DemoTenantId, RoomId = room5.Id, CreatedAt = DateTime.UtcNow }
            );

            // ==================== 8. LIFESTYLE PROFILES ====================
            var tenantLifestyle = new LifestyleProfile
            {
                Id = Guid.NewGuid(),
                UserId = DemoTenantId,
                Smoking = false,
                Drinking = false,
                PetsAllowed = true,
                WorkFromHome = true,
                SleepSchedule = "EARLY_BIRD",
                Bedtime = "22:30",
                WakeTime = "06:00",
                Cleanliness = "HIGH",
                NoiseTolerance = "LOW",
                CookingFrequency = "DAILY",
                GuestFrequency = "RARELY",
                SocialLevel = "INTROVERT",
                PersonalityType = "INTJ",
                OccupationType = "IT / Lập trình viên Remote tại Đà Nẵng",
                TemperaturePreference = "COOL",
                QuietHoursPreference = "22:00 - 07:00",
                DealBreakers = "Hút thuốc trong phòng, tụ tập ồn ào sau 22h đêm",
                MoveInDate = DateTime.UtcNow.AddDays(5),
                PreferredLeaseMonths = 12,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var roommate1Lifestyle = new LifestyleProfile
            {
                Id = Guid.NewGuid(),
                UserId = DemoRoommate1Id,
                Smoking = false,
                Drinking = false,
                PetsAllowed = false,
                WorkFromHome = false,
                SleepSchedule = "EARLY_BIRD",
                Bedtime = "23:00",
                WakeTime = "06:30",
                Cleanliness = "HIGH",
                NoiseTolerance = "LOW",
                CookingFrequency = "DAILY",
                GuestFrequency = "RARELY",
                SocialLevel = "BALANCED",
                PersonalityType = "ISFJ",
                OccupationType = "Sinh viên ĐH Kinh Tế Đà Nẵng",
                TemperaturePreference = "NORMAL",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var roommate2Lifestyle = new LifestyleProfile
            {
                Id = Guid.NewGuid(),
                UserId = DemoRoommate2Id,
                Smoking = false,
                Drinking = false,
                PetsAllowed = true,
                WorkFromHome = true,
                SleepSchedule = "EARLY_BIRD",
                Bedtime = "23:00",
                WakeTime = "06:30",
                Cleanliness = "HIGH",
                NoiseTolerance = "LOW",
                CookingFrequency = "DAILY",
                GuestFrequency = "RARELY",
                SocialLevel = "BALANCED",
                PersonalityType = "INTP",
                OccupationType = "Kỹ sư phần mềm FPT Complex Đà Nẵng",
                TemperaturePreference = "COOL",
                DealBreakers = "Không dọn dẹp vệ sinh chung, hút thuốc",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var roommate3Lifestyle = new LifestyleProfile
            {
                Id = Guid.NewGuid(),
                UserId = DemoRoommate3Id,
                Smoking = false,
                Drinking = true,
                PetsAllowed = false,
                WorkFromHome = false,
                SleepSchedule = "NIGHT_OWL",
                Bedtime = "01:00",
                WakeTime = "08:00",
                Cleanliness = "MEDIUM",
                NoiseTolerance = "MEDIUM",
                CookingFrequency = "SOMETIMES",
                GuestFrequency = "SOMETIMES",
                SocialLevel = "EXTROVERT",
                PersonalityType = "ENFP",
                OccupationType = "Sinh viên ĐH Bách Khoa Đà Nẵng",
                TemperaturePreference = "NORMAL",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await context.LifestyleProfiles.AddRangeAsync(tenantLifestyle, roommate1Lifestyle, roommate2Lifestyle, roommate3Lifestyle);

            // ==================== 9. TENANT PREFERENCES (ĐÀ NẴNG) ====================
            var tenantPreference = new UserPreference
            {
                Id = Guid.NewGuid(),
                UserId = DemoTenantId,
                BudgetMin = 2000000m,
                BudgetMax = 7000000m,
                PreferredGender = "MALE",
                PreferredRoommateAgeMin = 20,
                PreferredRoommateAgeMax = 30,
                RoomType = RoomTypeEnum.STUDIO,
                MaxDistanceKm = 8m,
                LifestyleMatchWeight = 0.85m,
                PetFriendly = true,
                TransportNearby = true,
                SafetyPriority = 1,
                PreferredLeaseMonths = 6,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var prefRoommate1 = new UserPreference
            {
                Id = Guid.NewGuid(),
                UserId = DemoRoommate1Id,
                BudgetMin = 1500000m,
                BudgetMax = 2500000m,
                PreferredGender = "FEMALE",
                RoomType = RoomTypeEnum.SHARED,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            var prefRoommate2 = new UserPreference
            {
                Id = Guid.NewGuid(),
                UserId = DemoRoommate2Id,
                BudgetMin = 2500000m,
                BudgetMax = 4500000m,
                PreferredGender = "MALE",
                RoomType = RoomTypeEnum.SHARED,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            var prefRoommate3 = new UserPreference
            {
                Id = Guid.NewGuid(),
                UserId = DemoRoommate3Id,
                BudgetMin = 1500000m,
                BudgetMax = 3000000m,
                PreferredGender = "MALE",
                RoomType = RoomTypeEnum.SHARED,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            var prefRoommate4 = new UserPreference
            {
                Id = Guid.NewGuid(),
                UserId = DemoRoommate4Id,
                BudgetMin = 1800000m,
                BudgetMax = 3200000m,
                PreferredGender = "FEMALE",
                RoomType = RoomTypeEnum.SHARED,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            var prefRoommate5 = new UserPreference
            {
                Id = Guid.NewGuid(),
                UserId = DemoRoommate5Id,
                BudgetMin = 3000000m,
                BudgetMax = 5000000m,
                PreferredGender = "MALE",
                RoomType = RoomTypeEnum.SHARED,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await context.UserPreferences.AddRangeAsync(tenantPreference, prefRoommate1, prefRoommate2, prefRoommate3, prefRoommate4, prefRoommate5);

            // Preference Districts (Đà Nẵng)
            await context.UserPreferenceDistricts.AddRangeAsync(
                new UserPreferenceDistrict { Id = Guid.NewGuid(), PreferenceId = tenantPreference.Id, City = "Đà Nẵng", District = "Hải Châu" },
                new UserPreferenceDistrict { Id = Guid.NewGuid(), PreferenceId = tenantPreference.Id, City = "Đà Nẵng", District = "Ngũ Hành Sơn" },
                new UserPreferenceDistrict { Id = Guid.NewGuid(), PreferenceId = tenantPreference.Id, City = "Đà Nẵng", District = "Sơn Trà" },
                new UserPreferenceDistrict { Id = Guid.NewGuid(), PreferenceId = prefRoommate1.Id, City = "Đà Nẵng", District = "Ngũ Hành Sơn" },
                new UserPreferenceDistrict { Id = Guid.NewGuid(), PreferenceId = prefRoommate2.Id, City = "Đà Nẵng", District = "Sơn Trà" },
                new UserPreferenceDistrict { Id = Guid.NewGuid(), PreferenceId = prefRoommate3.Id, City = "Đà Nẵng", District = "Hải Châu" },
                new UserPreferenceDistrict { Id = Guid.NewGuid(), PreferenceId = prefRoommate4.Id, City = "Đà Nẵng", District = "Cẩm Lệ" },
                new UserPreferenceDistrict { Id = Guid.NewGuid(), PreferenceId = prefRoommate5.Id, City = "Đà Nẵng", District = "Hải Châu" }
            );

            // ==================== 10. INTERESTS & LANGUAGES ====================
            var interestTech = new Interest { Id = Guid.NewGuid(), Name = "Công nghệ / Lập trình", Category = "Sở thích" };
            var interestBeach = new Interest { Id = Guid.NewGuid(), Name = "Chạy bộ bãi biển Mỹ Khê", Category = "Thể thao" };
            var interestCoffee = new Interest { Id = Guid.NewGuid(), Name = "Cà phê ngắm Sông Hàn", Category = "Lối sống" };
            var interestBook = new Interest { Id = Guid.NewGuid(), Name = "Đọc sách", Category = "Thói quen" };

            var langVi = new Language { Id = Guid.NewGuid(), Code = "vi", Name = "Tiếng Việt" };
            var langEn = new Language { Id = Guid.NewGuid(), Code = "en", Name = "Tiếng Anh" };

            await context.Interests.AddRangeAsync(interestTech, interestBeach, interestCoffee, interestBook);
            await context.Languages.AddRangeAsync(langVi, langEn);

            await context.UserInterests.AddRangeAsync(
                new UserInterest { UserId = DemoTenantId, InterestId = interestTech.Id },
                new UserInterest { UserId = DemoTenantId, InterestId = interestBeach.Id },
                new UserInterest { UserId = DemoRoommate2Id, InterestId = interestTech.Id },
                new UserInterest { UserId = DemoRoommate2Id, InterestId = interestBeach.Id }
            );

            await context.UserLanguages.AddRangeAsync(
                new UserLanguage { UserId = DemoTenantId, LanguageId = langVi.Id },
                new UserLanguage { UserId = DemoTenantId, LanguageId = langEn.Id }
            );

            // ==================== 11. ROOMMATE MATCHES (GỢI Ý GHÉP PHÒNG ĐÀ NẴNG) ====================
            await context.RoommateMatches.AddRangeAsync(
                new RoommateMatch
                {
                    Id = Guid.NewGuid(),
                    RequesterId = DemoRoommate2Id,
                    TargetId = DemoTenantId,
                    CompatibilityScore = 95.0m,
                    Status = MatchStatusEnum.PENDING,
                    CreatedAt = DateTime.UtcNow.AddDays(-1),
                    UpdatedAt = DateTime.UtcNow.AddDays(-1)
                },
                new RoommateMatch
                {
                    Id = Guid.NewGuid(),
                    RequesterId = DemoRoommate5Id,
                    TargetId = DemoTenantId,
                    CompatibilityScore = 90.0m,
                    Status = MatchStatusEnum.ACCEPTED,
                    CreatedAt = DateTime.UtcNow.AddDays(-3),
                    UpdatedAt = DateTime.UtcNow.AddDays(-2)
                }
            );

            // ==================== 12. RENTAL PERIOD & PREORDER ====================
            var pastPeriod = new RoomRentalPeriod
            {
                Id = Guid.NewGuid(),
                RoomId = room1.Id,
                UserId = DemoTenantId,
                StartDate = DateTime.UtcNow.AddMonths(-2),
                EndDate = DateTime.UtcNow.AddMonths(4),
                ActualPrice = 6500000m,
                Deposit = 6500000m,
                Status = RentalPeriodStatusEnum.ACTIVE,
                CreatedAt = DateTime.UtcNow.AddMonths(-2),
                UpdatedAt = DateTime.UtcNow.AddMonths(-2)
            };

            var pastPeriod2 = new RoomRentalPeriod
            {
                Id = Guid.NewGuid(),
                RoomId = room3.Id,
                UserId = DemoRoommate3Id,
                StartDate = DateTime.UtcNow.AddMonths(-5),
                EndDate = DateTime.UtcNow.AddMonths(-1),
                ActualPrice = 3200000m,
                Deposit = 3200000m,
                Status = RentalPeriodStatusEnum.COMPLETED,
                CreatedAt = DateTime.UtcNow.AddMonths(-5),
                UpdatedAt = DateTime.UtcNow.AddMonths(-1)
            };

            await context.RoomRentalPeriods.AddRangeAsync(pastPeriod, pastPeriod2);

            // Preorders (yêu cầu đặt cọc) cho chủ trọ Đoàn Ngọc Cường
            var preorder1 = new Preorder
            {
                Id = Guid.NewGuid(),
                UserId = DemoRoommate4Id,        // Trần Thu Thảo
                RoomId = room2.Id,               // Phòng 302 Ban Công Hải Châu (rental1 - Đoàn Ngọc Cường)
                DepositAmount = 3800000m,
                Status = PreorderStatusEnum.PENDING,
                PaymentStatus = PreorderPaymentEnum.PAID,
                CommissionRateBps = 500,
                PlatformFeeAmount = 190000m,
                LandlordPayoutAmount = 3610000m,
                CreatedAt = DateTime.UtcNow.AddDays(-3),
                UpdatedAt = DateTime.UtcNow.AddDays(-3)
            };

            var preorder2 = new Preorder
            {
                Id = Guid.NewGuid(),
                UserId = DemoRoommate3Id,        // Nguyễn Nhật Huy
                RoomId = room5.Id,               // Studio Ocean View 401 Võ Văn Kiệt (rental3 - Đoàn Ngọc Cường)
                DepositAmount = 5200000m,
                Status = PreorderStatusEnum.PENDING,
                PaymentStatus = PreorderPaymentEnum.UNPAID,
                CommissionRateBps = 500,
                PlatformFeeAmount = 0m,
                LandlordPayoutAmount = 0m,
                CreatedAt = DateTime.UtcNow.AddDays(-1),
                UpdatedAt = DateTime.UtcNow.AddDays(-1)
            };

            await context.Preorders.AddRangeAsync(preorder1, preorder2);

            // ==================== 13. FEEDBACK ON ROOM 1 ====================
            await context.Feedbacks.AddRangeAsync(
                new Feedback
                {
                    Id = Guid.NewGuid(),
                    RentalPeriodId = null,
                    RoomId = room10.Id,
                    UserId = DemoTenantId,
                    Rating = 5,
                    Comment = "Phòng cực kỳ sạch đẹp và yên tĩnh, mở cửa ban công ngập tràn ánh nắng và cây xanh. Chủ nhà hỗ trợ nhiệt tình chu đáo!",
                    CleanlinessRating = 5,
                    LocationRating = 5,
                    ValueRating = 5,
                    LandlordRating = 5,
                    LandlordReply = "Cảm ơn bạn đã tin tưởng thuê phòng và đánh giá tốt. Chúc bạn công việc và học tập luôn thuận lợi!",
                    RepliedAt = DateTime.UtcNow.AddDays(-6),
                    Status = ReviewStatusEnum.APPROVED,
                    CreatedAt = DateTime.UtcNow.AddDays(-7),
                    UpdatedAt = DateTime.UtcNow.AddDays(-7)
                },
                new Feedback
                {
                    Id = Guid.NewGuid(),
                    RentalPeriodId = null,
                    RoomId = room10.Id,
                    UserId = DemoRoommate1Id,
                    Rating = 5,
                    Comment = "Vị trí thuận tiện đi lại, gần chợ và các trường đại học ở Cẩm Lệ. An ninh khu trọ rất đảm bảo, có camera và khóa vân tay yên tâm.",
                    CleanlinessRating = 5,
                    LocationRating = 5,
                    ValueRating = 5,
                    LandlordRating = 5,
                    Status = ReviewStatusEnum.APPROVED,
                    CreatedAt = DateTime.UtcNow.AddDays(-14),
                    UpdatedAt = DateTime.UtcNow.AddDays(-14)
                },
                new Feedback
                {
                    Id = Guid.NewGuid(),
                    RentalPeriodId = null,
                    RoomId = room10.Id,
                    UserId = DemoRoommate2Id,
                    Rating = 4,
                    Comment = "Giá cả 2.4 triệu hợp lý so với chất lượng dịch vụ ở khu vực Cẩm Lệ. Nước nóng và wifi tốc độ cao dùng rất mượt.",
                    CleanlinessRating = 4,
                    LocationRating = 4,
                    ValueRating = 5,
                    LandlordRating = 4,
                    Status = ReviewStatusEnum.APPROVED,
                    CreatedAt = DateTime.UtcNow.AddDays(-20),
                    UpdatedAt = DateTime.UtcNow.AddDays(-20)
                },
                new Feedback
                {
                    Id = Guid.NewGuid(),
                    RentalPeriodId = pastPeriod.Id,
                    RoomId = room1.Id,
                    UserId = DemoTenantId,
                    Rating = 5,
                    Comment = "Phòng cực kỳ đẹp và yên tĩnh, mở cửa ban công là thấy trọn Sông Hàn và Cầu Rồng. Chủ nhà nhiệt tình hỗ trợ chu đáo!",
                    CleanlinessRating = 5,
                    LocationRating = 5,
                    ValueRating = 5,
                    LandlordRating = 5,
                    Status = ReviewStatusEnum.APPROVED,
                    CreatedAt = DateTime.UtcNow.AddDays(-10),
                    UpdatedAt = DateTime.UtcNow.AddDays(-10)
                },
                new Feedback
                {
                    Id = Guid.NewGuid(),
                    RentalPeriodId = pastPeriod2.Id,
                    RoomId = room3.Id,
                    UserId = DemoRoommate3Id,
                    Rating = 5,
                    Comment = "Khu trọ An Thượng rất gần trường Kinh Tế và biển Mỹ Khê, đi bộ vài phút là có đồ ăn uống tấp nập, bạn cùng phòng rất văn minh.",
                    CleanlinessRating = 5,
                    LocationRating = 5,
                    ValueRating = 5,
                    LandlordRating = 5,
                    Status = ReviewStatusEnum.APPROVED,
                    CreatedAt = DateTime.UtcNow.AddDays(-5),
                    UpdatedAt = DateTime.UtcNow.AddDays(-5)
                }
            );

            // ==================== 14. REPORTS & MODERATION QUEUE ====================
            var report1 = new Report
            {
                Id = Guid.NewGuid(),
                ReporterId = DemoRoommate1Id,
                TargetType = ReportTargetTypeEnum.ROOM,
                TargetId = room6.Id,
                Reason = "Hình ảnh thực tế không hoàn toàn giống mô tả",
                Description = "Cần chủ nhà cập nhật hình ảnh chụp mới nhất của phòng gác lửng để người thuê dễ hình dung.",
                Status = ReportStatusEnum.PENDING,
                CreatedAt = DateTime.UtcNow.AddHours(-12)
            };

            await context.Reports.AddAsync(report1);

            await context.ModerationQueues.AddRangeAsync(
                new ModerationQueue
                {
                    Id = Guid.NewGuid(),
                    TargetType = "REPORT",
                    TargetId = report1.Id,
                    Priority = "NORMAL",
                    Category = "ROOM_CONTENT",
                    Status = QueueStatusEnum.OPEN,
                    CreatedAt = DateTime.UtcNow.AddHours(-12)
                },
                new ModerationQueue
                {
                    Id = Guid.NewGuid(),
                    TargetType = "ROOM",
                    TargetId = room8.Id,
                    Priority = "HIGH",
                    Category = "NEW_LISTING",
                    Status = QueueStatusEnum.OPEN,
                    CreatedAt = DateTime.UtcNow.AddHours(-5)
                }
            );

            // ==================== 15. NOTIFICATIONS ====================
            await context.Notifications.AddRangeAsync(
                new Notification
                {
                    Id = Guid.NewGuid(),
                    UserId = DemoTenantId,
                    Title = "Chào mừng bạn đến với RentMate Đà Nẵng!",
                    Body = "Khám phá phòng trọ view biển, căn hộ ven Sông Hàn và kết nối bạn cùng phòng lý tưởng tại Đà Nẵng ngay hôm nay.",
                    Type = "WELCOME",
                    Status = "UNREAD",
                    CreatedAt = DateTime.UtcNow.AddDays(-2)
                },
                new Notification
                {
                    Id = Guid.NewGuid(),
                    UserId = DemoTenantId,
                    Title = "Lời mời ghép phòng tương thích cao (95%)",
                    Body = "Hoàng Nam vừa gửi lời mời kết nối ghép phòng với bạn tại khu vực Ngũ Hành Sơn.",
                    Type = "ROOMMATE_REQUEST",
                    Status = "UNREAD",
                    CreatedAt = DateTime.UtcNow.AddHours(-3)
                }
            );

            // ==================== 16. VIP PACKAGES & PURCHASES ====================
            var vipDong = new VipPackage { Id = Guid.NewGuid(), Name = "VIP Đồng", TargetRole = UserRoleEnum.TENANT, Price = 49000m, DurationDays = 30, Description = "Huy hiệu thành viên VIP, Ưu tiên hiển thị hồ sơ tìm phòng tại Đà Nẵng", IsActive = true, CreatedAt = DateTime.UtcNow };
            var vipBac = new VipPackage { Id = Guid.NewGuid(), Name = "VIP Bạc", TargetRole = UserRoleEnum.TENANT, Price = 99000m, DurationDays = 60, Description = "Huy hiệu VIP Bạc, Gợi ý bạn cùng phòng thông minh, Thông báo phòng ven biển mới tức thì", IsActive = true, CreatedAt = DateTime.UtcNow };
            var vipVang = new VipPackage { Id = Guid.NewGuid(), Name = "VIP Vàng", TargetRole = UserRoleEnum.LANDLORD, Price = 199000m, DurationDays = 30, Description = "Ghim tin đăng lên đầu trang Đà Nẵng, Tiếp cận gấp 5 lần người thuê phòng", IsActive = true, CreatedAt = DateTime.UtcNow };
            var vipBachKim = new VipPackage { Id = Guid.NewGuid(), Name = "VIP Bạch Kim", TargetRole = UserRoleEnum.LANDLORD, Price = 499000m, DurationDays = 30, Description = "Đăng không giới hạn khu trọ & phòng, Tin đăng hiển thị đầu trang liên tục, Hỗ trợ gắn nhãn nổi bật, Báo cáo chuyên sâu & phân tích xu hướng, Hỗ trợ 24/7, Tư vấn tối ưu doanh thu", IsActive = true, CreatedAt = DateTime.UtcNow };

            await context.VipPackages.AddRangeAsync(vipDong, vipBac, vipVang, vipBachKim);

            await context.UserVipPurchases.AddAsync(new UserVipPurchase
            {
                Id = Guid.NewGuid(),
                UserId = DemoTenantId,
                PackageId = vipBac.Id,
                PricePaid = 99000m,
                StartDate = DateTime.UtcNow.AddDays(-10),
                EndDate = DateTime.UtcNow.AddDays(50),
                CreatedAt = DateTime.UtcNow.AddDays(-10)
            });

            // ==================== 17. BLOG POSTS ====================
            var catCamNang = new BlogCategory { Id = Guid.NewGuid(), Name = "Cẩm nang thuê phòng", Slug = "cam-nang-thue-phong", CreatedAt = DateTime.UtcNow };
            var catOGhep = new BlogCategory { Id = Guid.NewGuid(), Name = "Ở ghép & Roommate", Slug = "o-ghep-roommate", CreatedAt = DateTime.UtcNow };
            var catThiTruong = new BlogCategory { Id = Guid.NewGuid(), Name = "Thị trường phòng trọ", Slug = "thi-truong-phong-tro", CreatedAt = DateTime.UtcNow };
            await context.BlogCategories.AddRangeAsync(catCamNang, catOGhep, catThiTruong);

            var tagDaNang = new BlogTag { Id = Guid.NewGuid(), Name = "Đà Nẵng", Slug = "da-nang" };
            var tagKinhNghiem = new BlogTag { Id = Guid.NewGuid(), Name = "Kinh nghiệm", Slug = "kinh-nghiem" };
            var tagOGhep = new BlogTag { Id = Guid.NewGuid(), Name = "Ở ghép", Slug = "o-ghep" };
            await context.BlogTags.AddRangeAsync(tagDaNang, tagKinhNghiem, tagOGhep);

            var blog1 = new BlogPost
            {
                Id = Guid.NewGuid(),
                Title = "Kinh nghiệm tìm phòng trọ tại Đà Nẵng cho tân sinh viên và người đi làm",
                Slug = "kinh-nghiem-tim-phong-tro-tai-da-nang",
                Excerpt = "Tổng hợp những lưu ý quan trọng khi tìm thuê phòng trọ, kiểm tra hợp đồng và lựa chọn khu vực an ninh tại Đà Nẵng.",
                Content = "Tìm phòng trọ luôn là một trong những bước đầu tiên và quan trọng nhất khi bạn chuẩn bị học tập hoặc làm việc tại Đà Nẵng. Để tránh các rủi ro về tiền cọc, an ninh và môi trường sống, RentMate gợi ý bạn nên xem xét kỹ hợp đồng thuê phòng, vị trí gần các trường đại học hoặc trục đường chính, và kiểm tra cơ sở vật chất trước khi ký kết.",
                CoverImageUrl = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
                Status = BlogPostStatusEnum.PUBLISHED,
                AuthorId = DemoAdminId,
                CategoryId = catCamNang.Id,
                PublishedAt = DateTime.UtcNow.AddDays(-5),
                CreatedAt = DateTime.UtcNow.AddDays(-5),
                UpdatedAt = DateTime.UtcNow.AddDays(-5)
            };
            blog1.PostTags.Add(new BlogPostTag { PostId = blog1.Id, TagId = tagDaNang.Id });
            blog1.PostTags.Add(new BlogPostTag { PostId = blog1.Id, TagId = tagKinhNghiem.Id });

            var blog2 = new BlogPost
            {
                Id = Guid.NewGuid(),
                Title = "Bí quyết chọn bạn cùng phòng (roommate) hòa hợp và gắn bó lâu dài",
                Slug = "bi-quyet-chon-ban-cung-phong-hoa-hop",
                Excerpt = "Làm sao để tìm được roommate vừa ý, đồng điệu về nếp sống, giờ giấc sinh hoạt và thái độ sống văn minh?",
                Content = "Sống cùng phòng là một trải nghiệm tuyệt vời giúp tiết kiệm chi phí sinh hoạt và chia sẻ cuộc sống thường ngày. Hãy thẳng thắn thảo luận về giờ giấc sinh hoạt, thói quen dọn dẹp vệ sinh và việc tiếp khách trước khi quyết định dọn vào ở chung.",
                CoverImageUrl = "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80",
                Status = BlogPostStatusEnum.PUBLISHED,
                AuthorId = DemoAdminId,
                CategoryId = catOGhep.Id,
                PublishedAt = DateTime.UtcNow.AddDays(-3),
                CreatedAt = DateTime.UtcNow.AddDays(-3),
                UpdatedAt = DateTime.UtcNow.AddDays(-3)
            };
            blog2.PostTags.Add(new BlogPostTag { PostId = blog2.Id, TagId = tagOGhep.Id });
            blog2.PostTags.Add(new BlogPostTag { PostId = blog2.Id, TagId = tagKinhNghiem.Id });

            var blog3 = new BlogPost
            {
                Id = Guid.NewGuid(),
                Title = "Top 5 khu vực thuê phòng trọ giá tốt, tiện ích nhất tại Đà Nẵng năm 2026",
                Slug = "top-5-khu-vuc-thue-phong-tro-da-nang-2026",
                Excerpt = "Đánh giá chi tiết các quận Hải Châu, Ngũ Hành Sơn, Sơn Trà, Cẩm Lệ và Liên Chiểu theo mức giá thuê và tiện ích xung quanh.",
                Content = "Đà Nẵng sở hữu nhiều khu vực sống lý tưởng tùy vào nhu cầu của bạn. Quận Hải Châu trung tâm sầm uất, Ngũ Hành Sơn và Sơn Trà gần biển thoáng đãng với nhiều trường đại học như FPT, Sư Phạm Kỹ Thuật, Liên Chiểu giá thuê mềm hơn phù hợp với sinh viên Bách Khoa.",
                CoverImageUrl = "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
                Status = BlogPostStatusEnum.PUBLISHED,
                AuthorId = DemoAdminId,
                CategoryId = catThiTruong.Id,
                PublishedAt = DateTime.UtcNow.AddDays(-1),
                CreatedAt = DateTime.UtcNow.AddDays(-1),
                UpdatedAt = DateTime.UtcNow.AddDays(-1)
            };
            blog3.PostTags.Add(new BlogPostTag { PostId = blog3.Id, TagId = tagDaNang.Id });

            await context.BlogPosts.AddRangeAsync(blog1, blog2, blog3);

            await context.SaveChangesAsync();
        }

        private static async Task EnsureLandlordWalletTransactionsAsync(DataContext context)
        {
            // Clear avatar urls so system renders initials by name
            await context.Database.ExecuteSqlRawAsync("UPDATE users SET avatar_url = NULL WHERE avatar_url IS NOT NULL;");

            var wallet = await context.Wallets.FirstOrDefaultAsync(w => w.UserId == DemoLandlordId);
            if (wallet == null) return;

            var existingCount = await context.WalletTransactions.CountAsync(t => t.WalletId == wallet.Id);
            if (existingCount < 5)
            {
                var oldTxs = await context.WalletTransactions.Where(t => t.WalletId == wallet.Id).ToListAsync();
                context.WalletTransactions.RemoveRange(oldTxs);

                var txs = new List<WalletTransaction>
                {
                    new WalletTransaction
                    {
                        Id = Guid.NewGuid(),
                        WalletId = wallet.Id,
                        TransactionType = TransactionTypeEnum.PREORDER,
                        Amount = 1425000m,
                        Status = TransactionStatusEnum.SUCCESS,
                        Description = "Nhận tiền đặt cọc phòng 601 Sông Hàn (đã trừ 5% phí nền tảng)",
                        CreatedAt = DateTime.SpecifyKind(DateTime.Parse("2026-10-20 12:48:30"), DateTimeKind.Utc)
                    },
                    new WalletTransaction
                    {
                        Id = Guid.NewGuid(),
                        WalletId = wallet.Id,
                        TransactionType = TransactionTypeEnum.DEPOSIT,
                        Amount = 5000000m,
                        Status = TransactionStatusEnum.SUCCESS,
                        Description = "Nạp tiền vào ví qua cổng thanh toán VNPay",
                        CreatedAt = DateTime.SpecifyKind(DateTime.Parse("2026-10-18 15:20:12"), DateTimeKind.Utc)
                    },
                    new WalletTransaction
                    {
                        Id = Guid.NewGuid(),
                        WalletId = wallet.Id,
                        TransactionType = TransactionTypeEnum.WITHDRAW,
                        Amount = 2000000m,
                        Status = TransactionStatusEnum.SUCCESS,
                        Description = "Rút tiền về tài khoản ngân hàng",
                        CreatedAt = DateTime.SpecifyKind(DateTime.Parse("2026-10-15 09:15:45"), DateTimeKind.Utc)
                    },
                    new WalletTransaction
                    {
                        Id = Guid.NewGuid(),
                        WalletId = wallet.Id,
                        TransactionType = TransactionTypeEnum.PAYMENT,
                        Amount = 99000m,
                        Status = TransactionStatusEnum.SUCCESS,
                        Description = "Thanh toán phí VIP tháng 10/2026",
                        CreatedAt = DateTime.SpecifyKind(DateTime.Parse("2026-10-01 08:00:00"), DateTimeKind.Utc)
                    },
                    new WalletTransaction
                    {
                        Id = Guid.NewGuid(),
                        WalletId = wallet.Id,
                        TransactionType = TransactionTypeEnum.REFUND,
                        Amount = 3000000m,
                        Status = TransactionStatusEnum.SUCCESS,
                        Description = "Hoàn tiền đặt cọc phòng 302",
                        CreatedAt = DateTime.SpecifyKind(DateTime.Parse("2026-09-28 14:30:21"), DateTimeKind.Utc)
                    },
                    new WalletTransaction
                    {
                        Id = Guid.NewGuid(),
                        WalletId = wallet.Id,
                        TransactionType = TransactionTypeEnum.DEPOSIT,
                        Amount = 45000000m,
                        Status = TransactionStatusEnum.SUCCESS,
                        Description = "Nạp tiền vào ví qua cổng thanh toán VNPay",
                        CreatedAt = DateTime.SpecifyKind(DateTime.Parse("2026-09-01 09:00:00"), DateTimeKind.Utc)
                    },
                    new WalletTransaction
                    {
                        Id = Guid.NewGuid(),
                        WalletId = wallet.Id,
                        TransactionType = TransactionTypeEnum.WITHDRAW,
                        Amount = 13000000m,
                        Status = TransactionStatusEnum.SUCCESS,
                        Description = "Rút tiền về tài khoản ngân hàng",
                        CreatedAt = DateTime.SpecifyKind(DateTime.Parse("2026-09-10 10:00:00"), DateTimeKind.Utc)
                    }
                };

                wallet.Balance = 35000000m;
                wallet.UpdatedAt = DateTime.UtcNow;
                context.Wallets.Update(wallet);

                await context.WalletTransactions.AddRangeAsync(txs);
                await context.SaveChangesAsync();
            }
        }

        private static async Task EnsureVipPackagesAsync(DataContext context)
        {
            if (!await context.VipPackages.AnyAsync(p => p.Name == "VIP Bạch Kim"))
            {
                var vipBachKim = new VipPackage
                {
                    Id = Guid.NewGuid(),
                    Name = "VIP Bạch Kim",
                    TargetRole = UserRoleEnum.LANDLORD,
                    Price = 499000m,
                    DurationDays = 30,
                    Description = "Đăng không giới hạn khu trọ & phòng, Tin đăng hiển thị đầu trang liên tục, Hỗ trợ gắn nhãn nổi bật, Báo cáo chuyên sâu & phân tích xu hướng, Hỗ trợ 24/7, Tư vấn tối ưu doanh thu",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                };
                await context.VipPackages.AddAsync(vipBachKim);
                await context.SaveChangesAsync();
            }
        }
    }
}
