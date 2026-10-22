using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace DotnetBoilerplate.Application.Dtos
{
    // ==========================================
    // RENTAL DTOS
    // ==========================================

    public class CreateRentalDto
    {
        public string Title { get; set; } = string.Empty;
        public string? Summary { get; set; }
        public string? Description { get; set; }
        public string City { get; set; } = string.Empty;
        public string District { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public string? PropertyType { get; set; }
        public int? AvailableRooms { get; set; }
        public List<string>? Images { get; set; }
    }

    public class UpdateRentalDto
    {
        public string? Title { get; set; }
        public string? Summary { get; set; }
        public string? Description { get; set; }
        public string? City { get; set; }
        public string? District { get; set; }
        public string? Address { get; set; }
        public string? PropertyType { get; set; }
        public int? AvailableRooms { get; set; }
        public string? Status { get; set; }
        public List<string>? Images { get; set; }
    }

    public class LandlordRentalItemDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string Status { get; set; } = "AVAILABLE";
        public DateTime CreatedAt { get; set; }
        public LandlordRentalOwnerDto? Owner { get; set; }
        public LandlordRentalLocationDto? Location { get; set; }
        public List<string> Images { get; set; } = new();
        public int ImageCount { get; set; }
        public int AvailableRooms { get; set; }
    }

    public class LandlordRentalOwnerDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string? AvatarUrl { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
    }

    public class LandlordRentalLocationDto
    {
        public Guid Id { get; set; }
        public string Address { get; set; } = string.Empty;
        public string? District { get; set; }
        public string? City { get; set; }
    }

    public class LandlordRentalDetailDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string Status { get; set; } = "AVAILABLE";
        public DateTime CreatedAt { get; set; }
        public LandlordRentalOwnerDto? Owner { get; set; }
        public LandlordRentalLocationDto? Location { get; set; }
        public List<object> Rooms { get; set; } = new();
        public List<string> Images { get; set; } = new();
    }

    public class LandlordRentalDocumentsContainerDto
    {
        public Guid Id { get; set; }
        public List<LandlordRentalDocumentItemDto> Documents { get; set; } = new();
    }

    public class LandlordRentalDocumentItemDto
    {
        public Guid Id { get; set; }
        public string DocumentType { get; set; } = string.Empty;
        public string Status { get; set; } = "PENDING";
        public string? SignedUrl { get; set; }
        public string? ImageUrl { get; set; }
        public DateTime UploadedAt { get; set; }
    }

    // ==========================================
    // ROOM DTOS
    // ==========================================

    public class CreateRoomPostDto
    {
        [JsonPropertyName("rental_id")]
        public string? RentalIdString { get; set; }
        public Guid? RentalId { get; set; }

        public string Title { get; set; } = string.Empty;
        public string? RoomName { get; set; }
        public string? Description { get; set; }
        public decimal Price { get; set; }

        [JsonPropertyName("area")]
        public decimal? Area { get; set; }
        public decimal? SizeM2 { get; set; }

        [JsonPropertyName("max_occupants")]
        public int? MaxOccupantsSnake { get; set; }
        public int? MaxOccupants { get; set; }

        public string? Status { get; set; }

        [JsonPropertyName("thumbnail_url")]
        public string? ThumbnailUrl { get; set; }

        public List<string>? Images { get; set; }
        public List<string>? AmenityIds { get; set; }
    }

    public class UpdateRoomPostDto
    {
        public string? Title { get; set; }
        public string? RoomName { get; set; }
        public string? Description { get; set; }
        public decimal? Price { get; set; }

        [JsonPropertyName("area")]
        public decimal? Area { get; set; }
        public decimal? SizeM2 { get; set; }

        [JsonPropertyName("max_occupants")]
        public int? MaxOccupantsSnake { get; set; }
        public int? MaxOccupants { get; set; }

        public string? Status { get; set; }

        [JsonPropertyName("thumbnail_url")]
        public string? ThumbnailUrl { get; set; }

        public List<string>? Images { get; set; }
        public List<string>? AmenityIds { get; set; }
    }

    public class LandlordRoomPostItemDto
    {
        [JsonPropertyName("room_post_id")]
        public Guid RoomPostId { get; set; }

        public Guid Id => RoomPostId;

        [JsonPropertyName("rental_id")]
        public Guid RentalId { get; set; }

        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal Price { get; set; }
        public decimal Area { get; set; }
        public decimal SizeM2 => Area;

        [JsonPropertyName("max_occupants")]
        public int MaxOccupants { get; set; }

        public string Status { get; set; } = "AVAILABLE";

        [JsonPropertyName("thumbnail_url")]
        public string? ThumbnailUrl { get; set; }

        public List<string> Images { get; set; } = new();
        public List<RoomAmenityBriefDto> Amenities { get; set; } = new();

        [JsonPropertyName("created_at")]
        public DateTime CreatedAt { get; set; }
    }

    public class RoomAmenityBriefDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Icon { get; set; }
    }

    // ==========================================
    // PREORDERS / REQUESTS DTOS
    // ==========================================

    public class LandlordRentalRequestDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public Guid RoomId { get; set; }
        public string SourceType { get; set; } = "PREORDER";
        public string Status { get; set; } = "PENDING";
        public string PaymentStatus { get; set; } = "UNPAID";
        public decimal DepositAmount { get; set; }
        public DateTime CreatedAt { get; set; }

        public LandlordRequestUserDto User { get; set; } = new();
        public LandlordRequestRoomDto Room { get; set; } = new();
        public LandlordRequestRentalDto Rental { get; set; } = new();
    }

    public class LandlordRequestUserDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public string? AvatarUrl { get; set; }
    }

    public class LandlordRequestRoomDto
    {
        public Guid Id { get; set; }
        [JsonPropertyName("room_name")]
        public string? RoomName { get; set; }
        public decimal Price { get; set; }
    }

    public class LandlordRequestRentalDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
    }

    // ==========================================
    // REVIEWS DTOS
    // ==========================================

    public class LandlordReviewItemDto
    {
        public Guid Id { get; set; }
        public double RatingOverall { get; set; }
        public double? CleanlinessRating { get; set; }
        public double? LocationRating { get; set; }
        public double? ValueRating { get; set; }
        public double? LandlordRating { get; set; }
        public string Comment { get; set; } = string.Empty;
        public LandlordReviewerDto Reviewer { get; set; } = new();
        public LandlordReviewRoomDto? Room { get; set; }
        public string Status { get; set; } = "APPROVED";
        public DateTime CreatedAt { get; set; }
        public string? LandlordReply { get; set; }
        public DateTime? RepliedAt { get; set; }
    }

    public class LandlordReviewerDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string? AvatarUrl { get; set; }
    }

    public class LandlordReviewRoomDto
    {
        public Guid Id { get; set; }
        [JsonPropertyName("room_name")]
        public string RoomName { get; set; } = string.Empty;
    }

    public class ReplyFeedbackDto
    {
        public string Content { get; set; } = string.Empty;
    }

    // ==========================================
    // DASHBOARD & STATS DTOS
    // ==========================================

    public class LandlordDashboardStatsDto
    {
        public int TotalProperties { get; set; }
        public int TotalRooms { get; set; }
        public int OccupiedRooms { get; set; }
        public int AvailableRooms { get; set; }
        public decimal TotalRevenueMonth { get; set; }
        public int PendingRequests { get; set; }

        public RentalStatsGroup Rentals { get; set; } = new();
        public RoomStatsGroup Rooms { get; set; } = new();
        public WalletStatsGroup Wallet { get; set; } = new();
        public FeedbackStatsGroup Feedback { get; set; } = new();
        public PreorderStatsGroup Preorders { get; set; } = new();
    }

    public class RentalStatsGroup
    {
        public int Total { get; set; }
        public RentalByStatus ByStatus { get; set; } = new();
    }

    public class RentalByStatus
    {
        public int AVAILABLE { get; set; }
        public int UNAVAILABLE { get; set; }
        public int HIDDEN { get; set; }
        public int PENDING { get; set; }
        public int SUSPEND { get; set; }
        public int VIOLATE { get; set; }
    }

    public class RoomStatsGroup
    {
        public int Total { get; set; }
        public RoomByStatus ByStatus { get; set; } = new();
    }

    public class RoomByStatus
    {
        public int PENDING { get; set; }
        public int AVAILABLE { get; set; }
        public int RENTED { get; set; }
        public int MAINTENANCE { get; set; }
        public int NEARLY_AVAILABLE { get; set; }
    }

    public class WalletStatsGroup
    {
        public decimal Balance { get; set; }
    }

    public class FeedbackStatsGroup
    {
        public int Total { get; set; }
        public double AverageRating { get; set; } = 5.0;
    }

    public class PreorderStatsGroup
    {
        public int Total { get; set; }
        public PreorderByStatus ByStatus { get; set; } = new();
    }

    public class PreorderByStatus
    {
        public int PENDING { get; set; }
        public int CONFIRMED { get; set; }
        public int CANCELLED { get; set; }
        public int EXPIRED { get; set; }
    }

    public class LandlordPerformanceMetricsDto
    {
        public double OccupancyRate { get; set; }
        public double ResponseRate { get; set; } = 98.0;
        public double AverageRating { get; set; } = 5.0;
        public int TotalReviews { get; set; }
        public double CancellationRate { get; set; } = 0.0;
        public double ConversionRate { get; set; } = 85.0;
        public PerformanceRevenue Revenue { get; set; } = new();
        public PerformanceBookingStats BookingStats { get; set; } = new();
    }

    public class PerformanceRevenue
    {
        public decimal ThisMonth { get; set; }
        public decimal Total { get; set; }
    }

    public class PerformanceBookingStats
    {
        public int Active { get; set; }
        public int Cancelled { get; set; }
        public int Total { get; set; }
    }

    public class TopSearchedRoomDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public int SearchCount { get; set; }
        public string? Image { get; set; }
        public string RentalTitle { get; set; } = string.Empty;
        public LandlordRentalLocationDto Location { get; set; } = new();
    }
}
