using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace RentMate.Application.Dtos
{
    public class ApiResponse<T>
    {
        public bool Success { get; set; } = true;
        public string Message { get; set; } = "Thành công";
        public T? Data { get; set; }
        public PaginationMeta? Pagination { get; set; }

        public static ApiResponse<T> Ok(T data, string message = "Thành công", PaginationMeta? pagination = null)
        {
            return new ApiResponse<T>
            {
                Success = true,
                Message = message,
                Data = data,
                Pagination = pagination
            };
        }

        public static ApiResponse<T> Fail(string message)
        {
            return new ApiResponse<T>
            {
                Success = false,
                Message = message,
                Data = default
            };
        }
    }

    public class PaginationMeta
    {
        public int Page { get; set; }
        public int Limit { get; set; }
        public int Total { get; set; }
        public int Pages { get; set; }
        public int TotalPages => Pages;
    }

    // Room DTOs
    public class PublicRoomItemDto
    {
        public Guid Id { get; set; }
        [JsonPropertyName("room_post_id")]
        public Guid RoomPostId => Id;

        public string? RoomName { get; set; }
        public string Title { get; set; } = null!;
        public string? Description { get; set; }
        public string RoomType { get; set; } = null!;
        public decimal Price { get; set; }
        public decimal? Area { get; set; }
        public decimal? SizeM2 => Area;
        public int MaxPeople { get; set; }
        [JsonPropertyName("max_occupants")]
        public int MaxOccupants => MaxPeople;

        public string Status { get; set; } = null!;
        public bool Available { get; set; }
        public int SearchCount { get; set; }
        public DateTime CreatedAt { get; set; }

        public Guid RentalId { get; set; }
        [JsonPropertyName("rental_id")]
        public Guid RentalIdSnake => RentalId;
        public string? RentalTitle { get; set; }
        public string? Address { get; set; }
        public string? District { get; set; }
        public string? City { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }

        public List<string> Images { get; set; } = new();
        public List<string> Amenities { get; set; } = new();

        public virtual object? Rental => new
        {
            id = RentalId,
            title = RentalTitle,
            location = new { address = Address, district = District, city = City, latitude = Latitude, longitude = Longitude }
        };
    }

    public class RoomDetailDto : PublicRoomItemDto
    {
        public double AverageRating { get; set; }
        public int TotalReviews { get; set; }
        public LandlordBriefDto? Landlord { get; set; }
        public List<AmenityItemDto> AmenityList { get; set; } = new();

        public override object? Rental => new
        {
            id = RentalId,
            title = RentalTitle,
            location = new { address = Address, district = District, city = City, latitude = Latitude, longitude = Longitude },
            owner = Landlord != null ? new
            {
                id = Landlord.Id,
                fullName = Landlord.FullName,
                phone = Landlord.Phone,
                avatarUrl = Landlord.AvatarUrl,
                isVip = Landlord.IsVip,
                totalRooms = Landlord.TotalRooms,
                experienceYears = Landlord.ExperienceYears,
                averageRating = Landlord.AverageRating,
                totalReviews = Landlord.TotalReviews
            } : null
        };
    }

    public class LandlordBriefDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string? Phone { get; set; }
        public string? Email { get; set; }
        public string? AvatarUrl { get; set; }
        public bool IsVip { get; set; }
        public int TotalRooms { get; set; }
        public int ExperienceYears { get; set; }
        public double AverageRating { get; set; }
        public int TotalReviews { get; set; }
    }

    public class AmenityItemDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = null!;
        public string? Icon { get; set; }
    }

    public class RoomTypeOptionDto
    {
        public string Value { get; set; } = null!;
        public string Label { get; set; } = null!;
    }

    public class RoomFilterDto
    {
        public int Page { get; set; } = 1;
        public int Limit { get; set; } = 10;
        public string? RoomType { get; set; }
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public string? Sort { get; set; } // newest, price_asc, price_desc, recommended
        public string? Search { get; set; }
        public string? Q { get; set; }
        public string? Keyword => !string.IsNullOrWhiteSpace(Search) ? Search : Q;
        public string? District { get; set; }
        public string? City { get; set; }
    }

    // Rental DTOs
    public class PublicRentalDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string? Summary { get; set; }
        public string? Description { get; set; }
        public string PropertyType { get; set; } = null!;
        public int AvailableRooms { get; set; }
        public string Status { get; set; } = null!;
        public string? Address { get; set; }
        public string? District { get; set; }
        public string? City { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public List<string> Images { get; set; } = new();
        public LandlordBriefDto? Landlord { get; set; }
        public object? Owner => Landlord != null ? new { id = Landlord.Id, fullName = Landlord.FullName, phone = Landlord.Phone, email = Landlord.Email, avatarUrl = Landlord.AvatarUrl } : null;
        public object? Location => new { address = Address, district = District, city = City, latitude = Latitude, longitude = Longitude };
        public List<PublicRoomItemDto> Rooms { get; set; } = new();
        public DateTime CreatedAt { get; set; }
    }

    public class RentalFilterDto
    {
        public int Page { get; set; } = 1;
        public int Limit { get; set; } = 10;
        public string? District { get; set; }
        public string? City { get; set; }
        public string? Sort { get; set; }
        public string? Search { get; set; }
    }

    // Favorites
    public class FavoriteItemDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string? RoomName { get; set; }
        public decimal Price { get; set; }
        public decimal? Area { get; set; }
        public string Address { get; set; } = "";
        public List<string> Images { get; set; } = new();
        public LocationBriefDto? Location { get; set; }
        public string Status { get; set; } = "AVAILABLE";
        public bool Available { get; set; } = true;
    }

    public class LocationBriefDto
    {
        public string? District { get; set; }
        public string? City { get; set; }
    }

    public class InteractionDto
    {
        public Guid RoomId { get; set; }
        public string InteractionType { get; set; } = "view"; // view, favorite, contact_landlord, share
    }

    // Lifestyle & Preferences
    public class LifestyleProfileDto
    {
        public Guid? Id { get; set; }
        public bool Smoking { get; set; }
        public bool Drinking { get; set; }
        public bool Pets_allowed { get; set; }
        public string? Sleep_schedule { get; set; }
        public string? PersonalityType { get; set; }
        public string? Cleanliness { get; set; }
        public string? Noise_tolerance { get; set; }
        public string? Guest_frequency { get; set; }
        public string? Cooking_frequency { get; set; }
        public bool Work_from_home { get; set; }
        public string? Wake_time { get; set; }
        public string? Bedtime { get; set; }
        public string? Social_level { get; set; }
        public string? Occupation_type { get; set; }
        public List<string> Interests { get; set; } = new();
        public List<string> Languages { get; set; } = new();
        public int? Preferred_lease_months { get; set; }
        public string? Move_in_date { get; set; }
        public string? Temperature_preference { get; set; }
        public string? Quiet_hours_preference { get; set; }
        public string? Deal_breakers { get; set; }
    }

    public class UserPreferenceDto
    {
        public Guid? Id { get; set; }
        public decimal? Budget_min { get; set; }
        public decimal? Budget_max { get; set; }
        public string? PreferredLocation { get; set; }
        public List<string> Preferred_districts { get; set; } = new();
        public string? Room_type { get; set; }
        public List<string> Preferred_amenities { get; set; } = new();
        public List<string> Must_have_amenities { get; set; } = new();
        public int? Preferred_lease_months { get; set; }
        public string? Move_in_date_min { get; set; }
        public string? Move_in_date_max { get; set; }
        public decimal? Max_distance_km { get; set; }
        public bool? Transport_nearby { get; set; }
        public bool? Pet_friendly { get; set; }
        public string? Preferred_gender { get; set; }
        public int? Preferred_roommate_age_min { get; set; }
        public int? Preferred_roommate_age_max { get; set; }
        public decimal? Lifestyle_match_weight { get; set; }
        public int? Safety_priority { get; set; }
    }

    // Roommate Matching
    public class RoommateSuggestionDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string? AvatarUrl { get; set; }
        public string? Gender { get; set; }
        public int? Age { get; set; }
        public string? Occupation { get; set; }
        public decimal CompatibilityScore { get; set; }
        public decimal MatchScore => CompatibilityScore;
        public decimal CfScore => CompatibilityScore;
        public decimal ExperienceScore => 90m;
        public decimal? WouldLiveAgainRate => 95m;
        public bool IsSameGender => true;
        public string? MatchStatus => null;
        public object User => new { id = Id, fullName = FullName, avatarUrl = AvatarUrl, gender = Gender };
        public List<string> MatchHighlights { get; set; } = new();
        public LifestyleProfileDto? Lifestyle { get; set; }
        public UserPreferenceDto? Preference { get; set; }
    }

    public class RoommateMatchDto
    {
        public Guid Id { get; set; }
        public Guid RequesterId { get; set; }
        public Guid TargetId { get; set; }
        public decimal CompatibilityScore { get; set; }
        public string Status { get; set; } = "PENDING";
        public DateTime CreatedAt { get; set; }
        public RoommateBriefDto OtherUser { get; set; } = null!;
        public bool IsIncoming { get; set; }
        public bool IsRequester => !IsIncoming;
    }

    public class RoommateBriefDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string? AvatarUrl { get; set; }
        public string? Gender { get; set; }
        public int? BirthYear { get; set; }
        public string? Phone { get; set; }
        public string? Email { get; set; }
    }

    public class UpdateMatchStatusDto
    {
        public string Status { get; set; } = "ACCEPTED"; // ACCEPTED or REJECTED
    }

    public class RoommateRatingDto
    {
        public Guid TargetId { get; set; }
        public Guid RentalPeriodId { get; set; }
        public int OverallRating { get; set; }
        public string? Comment { get; set; }
    }

    // Preorders & Bookings
    public class CreatePreorderDepositDto
    {
        public Guid RoomId { get; set; }
        public int? DepositMonths { get; set; } = 1;
        public decimal? DepositPercent { get; set; }
        public decimal? DepositAmount { get; set; }
        public string? BuyerName { get; set; }
        public string? BuyerEmail { get; set; }
        public string? BuyerPhone { get; set; }
        public string? PaymentMethod { get; set; } = "VNPAY";
        public string? ReturnUrl { get; set; }
    }

    public class PreorderResultDto
    {
        public Guid PreorderId { get; set; }
        public Guid RoomId { get; set; }
        public decimal DepositAmount { get; set; }
        public PaymentLinkDataDto Payment { get; set; } = null!;
    }

    public class PaymentLinkDataDto
    {
        public string Provider { get; set; } = "PAYOS";
        public string OrderCode { get; set; } = null!;
        public string? CheckoutUrl { get; set; }
        public string? QrCode { get; set; }
        public string? PaymentLinkId { get; set; }
        public string Status { get; set; } = "PENDING";
    }

    public class MyPreorderItemDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public Guid RoomId { get; set; }
        public string Status { get; set; } = "PENDING";
        public string PaymentStatus { get; set; } = "UNPAID";
        public decimal DepositAmount { get; set; }
        public string RefundStatus { get; set; } = "NOT_APPLICABLE";
        public string? CancelReason { get; set; }
        public DateTime CreatedAt { get; set; }
        public RoomBriefDto? Room { get; set; }
        public RentalBriefDto? Rental { get; set; }
    }

    public class RoomBriefDto
    {
        public Guid Id { get; set; }
        public string? Room_name { get; set; }
        public decimal Price { get; set; }
    }

    public class RentalBriefDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
    }

    public class ActiveRoomItemDto
    {
        public Guid Id => RoomId;
        public Guid RoomId { get; set; }
        public Guid RentalPeriodId { get; set; }
        public string RoomName { get; set; } = null!;
        public string PropertyName { get; set; } = null!;
        public string RentalTitle => PropertyName;
        public decimal? Price { get; set; }
        public string Address { get; set; } = null!;
        public string? Image { get; set; }
        public List<string> Images { get; set; } = new();
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
    }

    public class MyBookingItemDto
    {
        public Guid Id { get; set; }
        public Guid RentalPeriodId => Id;
        public Guid RoomId { get; set; }
        public Guid? LandlordId { get; set; }
        public string? LandlordName { get; set; }
        public string? RoomName { get; set; }
        public string? PropertyName => RentalTitle;
        public string? RentalTitle { get; set; }
        public string? Address { get; set; }
        public string? District { get; set; }
        public string? City { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public decimal ActualPrice { get; set; }
        public decimal Deposit { get; set; }
        public string Status { get; set; } = "ACTIVE";
        public List<string> Images { get; set; } = new();
        public string PropertyImage => Images.FirstOrDefault() ?? "";
        public bool HasReview { get; set; }
        public short? UserRating { get; set; }
        public Guid? FeedbackId { get; set; }
        public string? FeedbackStatus { get; set; }
        public string? ModeratorNote { get; set; }
        public bool CanReview { get; set; } = true;
        public bool CanReviewDisabled { get; set; } = false;
        public List<RoommateBriefDto> Roommates { get; set; } = new();
    }

    // Feedback
    public class FeedbackCreateDto
    {
        public string? RentalPeriodId { get; set; }
        public string? RoomId { get; set; }
        public short Rating { get; set; }
        public string Comment { get; set; } = null!;
        public short? CleanlinessRating { get; set; }
        public short? LocationRating { get; set; }
        public short? ValueRating { get; set; }
        public short? LandlordRating { get; set; }
    }

    public class FeedbackItemDto
    {
        public Guid Id { get; set; }
        public Guid RoomId { get; set; }
        public Guid UserId { get; set; }
        public string UserName { get; set; } = null!;
        public string? UserAvatar { get; set; }
        public short Rating { get; set; }
        public short? CleanlinessRating { get; set; }
        public short? LocationRating { get; set; }
        public short? ValueRating { get; set; }
        public short? LandlordRating { get; set; }
        public string Comment { get; set; } = null!;
        public string? LandlordReply { get; set; }
        public DateTime? RepliedAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public string Status { get; set; } = "APPROVED";
        public string? ModeratorNote { get; set; }
    }

    // Wallet
    public class WalletSummaryDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public decimal Balance { get; set; }
        public string Currency { get; set; } = "VND";
        public decimal TotalDeposited { get; set; }
        public decimal TotalWithdrawn { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class WalletTransactionDto
    {
        public Guid Id { get; set; }
        public Guid WalletId { get; set; }
        public string Type { get; set; } = "DEPOSIT";
        public string Status { get; set; } = "SUCCESS";
        public decimal Amount { get; set; }
        public string Description { get; set; } = "";
        public DateTime CreatedAt { get; set; }
    }

    public class WalletDepositDto
    {
        public decimal Amount { get; set; }
        public string? Description { get; set; }
    }

    // Notification
    public class NotificationItemDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string? Body { get; set; }
        public string Type { get; set; } = "GENERAL";
        public string Status { get; set; } = "UNREAD";
        public bool IsRead => Status == "READ";
        public DateTime CreatedAt { get; set; }
    }

    // Report
    public class CreateReportDto
    {
        public string TargetType { get; set; } = "ROOM"; // USER, ROOM, BOOKING, REVIEW
        public Guid TargetId { get; set; }
        public string Reason { get; set; } = null!;
        public string? Description { get; set; }
    }
}
