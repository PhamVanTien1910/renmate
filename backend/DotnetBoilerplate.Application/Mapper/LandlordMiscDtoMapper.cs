using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Application.Mapper
{
    /// <summary>Entity → DTO mappings for room contracts, tenants, wishers and image search.</summary>
    public static class LandlordMiscDtoMapper
    {
        public static RoomPersonBriefDto? ToRoomPersonBriefDto(this User? user)
        {
            if (user == null) return null;
            return new RoomPersonBriefDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Phone = user.Phone,
                AvatarUrl = user.AvatarUrl
            };
        }

        public static RoomTenantItemDto ToRoomTenantItemDto(this RoomRentalPeriod period)
        {
            return new RoomTenantItemDto
            {
                Id = period.Id,
                TenantId = period.UserId,
                Tenant = period.User.ToRoomPersonBriefDto(),
                StartDate = period.StartDate,
                EndDate = period.EndDate,
                ActualPrice = period.ActualPrice,
                Deposit = period.Deposit,
                Status = period.Status.ToString()
            };
        }

        public static RoomPreorderItemDto ToRoomPreorderItemDto(this Preorder preorder)
        {
            return new RoomPreorderItemDto
            {
                Id = preorder.Id,
                UserId = preorder.UserId,
                User = preorder.User.ToRoomPersonBriefDto(),
                DepositAmount = preorder.DepositAmount,
                PaymentStatus = preorder.PaymentStatus.ToString(),
                Status = preorder.Status.ToString(),
                RefundStatus = preorder.RefundStatus.ToString(),
                CreatedAt = preorder.CreatedAt
            };
        }

        public static RoomContractCreatedDto ToRoomContractCreatedDto(this RoomRentalPeriod period, Room room)
        {
            return new RoomContractCreatedDto
            {
                Id = period.Id,
                RoomId = period.RoomId,
                TenantId = period.UserId,
                PreorderId = period.PreorderId,
                StartDate = period.StartDate,
                EndDate = period.EndDate,
                ActualPrice = period.ActualPrice,
                Deposit = period.Deposit,
                Status = period.Status.ToString(),
                RoomStatus = room.Status.ToString()
            };
        }

        public static TenantSearchResultDto ToTenantSearchResultDto(this User user)
        {
            return new TenantSearchResultDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Phone = user.Phone,
                AvatarUrl = user.AvatarUrl,
                Gender = user.Gender
            };
        }

        public static RoomWisherPreorderDto ToRoomWisherPreorderDto(this Preorder preorder)
        {
            return new RoomWisherPreorderDto
            {
                Id = preorder.Id,
                Status = preorder.Status.ToString(),
                PaymentStatus = preorder.PaymentStatus.ToString(),
                CreatedAt = preorder.CreatedAt,
                DepositAmount = preorder.DepositAmount
            };
        }

        public static ImageSearchRoomItemDto ToImageSearchRoomItemDto(this Room room, double matchScore)
        {
            var b = room.ToPublicRoomItemDto();
            return new ImageSearchRoomItemDto
            {
                Id = b.Id,
                RoomName = b.RoomName,
                Title = b.Title,
                Description = b.Description,
                RoomType = b.RoomType,
                Price = b.Price,
                Area = b.Area,
                MaxPeople = b.MaxPeople,
                Status = b.Status,
                Available = b.Available,
                SearchCount = b.SearchCount,
                CreatedAt = b.CreatedAt,
                RentalId = b.RentalId,
                RentalTitle = b.RentalTitle,
                Address = b.Address,
                District = b.District,
                City = b.City,
                Latitude = b.Latitude,
                Longitude = b.Longitude,
                Images = b.Images,
                Amenities = b.Amenities,
                MatchScore = matchScore
            };
        }
    }
}
