using RentMate.Application.Dtos;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;

namespace RentMate.Application.Mapper
{
    // Entity → DTO mappings shared by the tenant-facing services.
    public static class TenantDtoMapper
    {
        public const string DefaultCity = "Đà Nẵng";

        public static List<string> PrimaryFirstImageUrls(this Room room)
        {
            return room.Images.OrderByDescending(i => i.IsPrimary).Select(i => i.ImageUrl).ToList();
        }

        public static string ToFullAddress(this Location? location, string fallback = DefaultCity)
        {
            return location != null
                ? $"{location.Address}, {location.District}, {location.City}"
                : fallback;
        }

        public static PublicRoomItemDto ToPublicRoomItemDto(this Room r)
        {
            return new PublicRoomItemDto
            {
                Id = r.Id,
                RoomName = r.RoomName,
                Title = r.Title,
                Description = r.Description,
                RoomType = r.RoomType.ToString(),
                Price = r.Price,
                Area = r.SizeM2,
                MaxPeople = r.MaxOccupants,
                Status = r.Status.ToString(),
                Available = r.Status == RoomStatusEnum.AVAILABLE,
                SearchCount = r.SearchCount,
                CreatedAt = r.CreatedAt,
                RentalId = r.RentalId,
                RentalTitle = r.Rental?.Title,
                Address = r.Rental?.Location?.Address,
                District = r.Rental?.Location?.District,
                City = r.Rental?.Location?.City,
                Latitude = r.Rental?.Location?.Latitude,
                Longitude = r.Rental?.Location?.Longitude,
                Images = r.PrimaryFirstImageUrls(),
                Amenities = r.Amenities.Select(ra => ra.Amenity?.Name ?? "").Where(s => !string.IsNullOrEmpty(s)).ToList()
            };
        }

        public static RoomDetailDto ToRoomDetailDto(this Room room)
        {
            var baseDto = room.ToPublicRoomItemDto();
            var feedbacks = room.Feedbacks?.ToList() ?? new List<Feedback>();
            var avgRating = feedbacks.Count > 0 ? Math.Round(feedbacks.Average(f => (double)f.Rating), 1) : 0;
            var totalReviews = feedbacks.Count;
            return new RoomDetailDto
            {
                Id = baseDto.Id,
                RoomName = baseDto.RoomName,
                Title = baseDto.Title,
                Description = baseDto.Description,
                RoomType = baseDto.RoomType,
                Price = baseDto.Price,
                Area = baseDto.Area,
                MaxPeople = baseDto.MaxPeople,
                Status = baseDto.Status,
                Available = baseDto.Available,
                SearchCount = baseDto.SearchCount,
                CreatedAt = baseDto.CreatedAt,
                RentalId = baseDto.RentalId,
                RentalTitle = baseDto.RentalTitle,
                Address = baseDto.Address,
                District = baseDto.District,
                City = baseDto.City,
                Latitude = baseDto.Latitude,
                Longitude = baseDto.Longitude,
                Images = baseDto.Images,
                Amenities = baseDto.Amenities,
                AverageRating = avgRating,
                TotalReviews = totalReviews,
                Landlord = room.Rental.Owner?.ToLandlordBriefDto(),
                AmenityList = room.Amenities.Select(a => a.Amenity.ToAmenityItemDto()).ToList()
            };
        }

        public static AmenityItemDto ToAmenityItemDto(this Amenity a)
        {
            return new AmenityItemDto
            {
                Id = a.Id,
                Name = a.Name,
                Icon = a.Icon
            };
        }

        public static LandlordBriefDto ToLandlordBriefDto(this User user)
        {
            var totalRooms = user.OwnedRentals?.SelectMany(r => r.Rooms).Count() ?? 0;
            var years = Math.Max(1, DateTime.UtcNow.Year - user.CreatedAt.Year);
            return new LandlordBriefDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Phone = user.Phone,
                Email = user.Email,
                AvatarUrl = user.AvatarUrl,
                IsVip = user.IsVip,
                TotalRooms = totalRooms > 0 ? totalRooms : 1,
                ExperienceYears = years,
                AverageRating = 4.9,
                TotalReviews = Math.Max(1, totalRooms * 3)
            };
        }

        public static PublicRentalDto ToPublicRentalDto(this Rental r)
        {
            return new PublicRentalDto
            {
                Id = r.Id,
                Title = r.Title,
                Summary = r.Summary,
                Description = r.Description,
                PropertyType = r.PropertyType.ToString(),
                AvailableRooms = r.Rooms.Any()
                    ? r.Rooms.Count(rm => rm.Status == RoomStatusEnum.AVAILABLE)
                    : r.AvailableRooms,
                Status = r.Status.ToString(),
                Address = r.Location?.Address,
                District = r.Location?.District,
                City = r.Location?.City,
                Latitude = r.Location?.Latitude,
                Longitude = r.Location?.Longitude,
                Images = r.Images.OrderBy(i => i.DisplayOrder).Select(i => i.ImageUrl).ToList(),
                Landlord = r.Owner?.ToLandlordBriefDto(),
                Rooms = r.Rooms.Select(rm => rm.ToPublicRoomItemDto()).ToList(),
                CreatedAt = r.CreatedAt
            };
        }

        public static FeedbackItemDto ToFeedbackItemDto(this Feedback f, string anonymousUserName)
        {
            return new FeedbackItemDto
            {
                Id = f.Id,
                RoomId = f.RoomId,
                UserId = f.UserId,
                UserName = f.User?.FullName ?? anonymousUserName,
                UserAvatar = f.User?.AvatarUrl,
                Rating = f.Rating,
                CleanlinessRating = f.CleanlinessRating,
                LocationRating = f.LocationRating,
                ValueRating = f.ValueRating,
                LandlordRating = f.LandlordRating,
                Status = f.Status.ToString(),
                ModeratorNote = f.ModeratorNote,
                Comment = f.Comment ?? "",
                LandlordReply = f.LandlordReply,
                RepliedAt = f.RepliedAt,
                CreatedAt = f.CreatedAt
            };
        }

        public static WalletSummaryDto ToWalletSummaryDto(this Wallet wallet)
        {
            return new WalletSummaryDto
            {
                Id = wallet.Id,
                UserId = wallet.UserId,
                Balance = wallet.Balance,
                Currency = "VND",
                CreatedAt = wallet.CreatedAt
            };
        }

        public static WalletTransactionDto ToWalletTransactionDto(this WalletTransaction t)
        {
            return new WalletTransactionDto
            {
                Id = t.Id,
                WalletId = t.WalletId,
                Type = t.TransactionType.ToString(),
                Status = t.Status.ToString(),
                Amount = t.Amount,
                Description = t.Description ?? "",
                CreatedAt = t.CreatedAt
            };
        }
    }
}
