using System.Text.Json;
using System.Text.Json.Serialization;

namespace DotnetBoilerplate.Application.Dtos
{
    // ==================== Requests ====================

    /// <summary>Body of PUT /moderator/rooms/{id}/moderate and PUT /rooms/{id}/moderate.</summary>
    public class ModerateRoomPostRequestDto
    {
        public string? Decision { get; set; } = "approved"; // "approved" | "rejected"
        public string? Note { get; set; }
    }

    /// <summary>Body of PATCH|PUT /moderator/rentals/{id}/status.</summary>
    public class ModerateRentalStatusRequestDto
    {
        public string? Status { get; set; }
        public string? Decision { get; set; }
        public string? Note { get; set; }
    }

    /// <summary>Body of PATCH /moderator/reports/{id} and PATCH /reports/{id}.</summary>
    public class HandleReportRequestDto
    {
        public string? Status { get; set; }
        /// <summary>warning | remove_content | restrict_content | suspend_user | dismiss_report</summary>
        public string? ActionTaken { get; set; }
        public string? ModeratorNote { get; set; }
    }

    /// <summary>Body of PATCH /moderator/reviews/{id}.</summary>
    public class ModerateReviewRequestDto
    {
        public string? Status { get; set; }
        public string? ModeratorNote { get; set; }
    }

    /// <summary>Body of PATCH /moderator/queue/{id}/assign.</summary>
    public class AssignQueueItemRequestDto
    {
        public Guid? AssignTo { get; set; }
    }

    /// <summary>Body of PATCH /moderator/users/{id}/status.</summary>
    public class ModeratorUpdateUserStatusRequestDto
    {
        public string? Status { get; set; }
        public string? Reason { get; set; }
    }

    // ==================== Shared ====================

    public class ModerationUserBriefDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? AvatarUrl { get; set; }
    }

    // ==================== Rooms ====================

    public class ModeratorAmenityDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = null!;
    }

    public class ModeratorRoomItemDto
    {
        [JsonPropertyName("room_post_id")] public Guid RoomPostId { get; set; }
        [JsonPropertyName("rental_id")] public Guid RentalId { get; set; }
        [JsonPropertyName("title")] public string Title { get; set; } = null!;
        [JsonPropertyName("description")] public string? Description { get; set; }
        [JsonPropertyName("price")] public decimal Price { get; set; }
        [JsonPropertyName("area")] public decimal Area { get; set; }
        [JsonPropertyName("max_occupants")] public int MaxOccupants { get; set; }
        [JsonPropertyName("status")] public string Status { get; set; } = null!;
        [JsonPropertyName("moderation_status")] public string ModerationStatus { get; set; } = null!;
        [JsonPropertyName("thumbnail_url")] public string? ThumbnailUrl { get; set; }
        [JsonPropertyName("created_at")] public DateTime CreatedAt { get; set; }
        [JsonPropertyName("moderated_at")] public DateTime? ModeratedAt { get; set; }
        [JsonPropertyName("images")] public List<string> Images { get; set; } = new();
        [JsonPropertyName("amenities")] public List<ModeratorAmenityDto> Amenities { get; set; } = new();
    }

    public class ModerateRoomResultDto
    {
        [JsonPropertyName("room_post_id")] public Guid RoomPostId { get; set; }
        [JsonPropertyName("status")] public string Status { get; set; } = null!;
        [JsonPropertyName("decision")] public string Decision { get; set; } = null!;
        [JsonPropertyName("moderated_at")] public DateTime? ModeratedAt { get; set; }
    }

    // ==================== Rentals ====================

    public class ModeratorRentalLocationDto
    {
        public Guid Id { get; set; }
        public string Address { get; set; } = null!;
        public string District { get; set; } = null!;
        public string City { get; set; } = null!;
    }

    public class ModeratorRentalDocumentDto
    {
        public Guid Id { get; set; }
        public string DocumentType { get; set; } = null!;
        public string ImageUrl { get; set; } = null!;
        public string Status { get; set; } = null!;
        public string? Note { get; set; }
    }

    public class ModeratorRentalItemDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string? Description { get; set; }
        public string Status { get; set; } = null!;
        public DateTime CreatedAt { get; set; }
        public DateTime? ModeratedAt { get; set; }
        public ModerationUserBriefDto? Owner { get; set; }
        public ModeratorRentalLocationDto? Location { get; set; }
        public List<string> Images { get; set; } = new();
        public List<ModeratorRentalDocumentDto> Documents { get; set; } = new();
        public int RoomsCount { get; set; }
    }

    public class ModerateRentalResultDto
    {
        [JsonPropertyName("rental_id")] public Guid RentalId { get; set; }
        [JsonPropertyName("status")] public string Status { get; set; } = null!;
    }

    // ==================== Overview / queue check ====================

    public class ModeratorOverviewDto
    {
        [JsonPropertyName("pending_rooms")] public int PendingRooms { get; set; }
        [JsonPropertyName("pending_rentals")] public int PendingRentals { get; set; }
        [JsonPropertyName("pending_reviews")] public int PendingReviews { get; set; }
        [JsonPropertyName("pending_reports")] public int PendingReports { get; set; }
        [JsonPropertyName("total_pending")] public int TotalPending { get; set; }
        public int OpenQueueCount { get; set; }
        public int PendingRentalCount { get; set; }
        public int PendingRoomPostCount { get; set; }
        public int OpenReportCount { get; set; }
        public int FlaggedReviewCount { get; set; }
        public int ResolvedReportCount { get; set; }
        public int ApprovedRentalCount { get; set; }
        public int ApprovedRoomPostCount { get; set; }
        public int ApprovedReviewCount { get; set; }
        public int RejectedReviewCount { get; set; }
    }

    public class QueueLockStatusDto
    {
        public bool HasQueue { get; set; }
        public Guid? QueueId { get; set; }
        public string? Status { get; set; }
        public Guid? AssignedTo { get; set; }
        public string? AssignedToName { get; set; }
    }

    // ==================== Reports ====================

    public class ModeratorReportDto
    {
        public Guid Id { get; set; }
        public Guid ReporterId { get; set; }
        public string TargetType { get; set; } = null!;
        public Guid TargetId { get; set; }
        public string Reason { get; set; } = null!;
        public string? Description { get; set; }
        public string Status { get; set; } = null!;
        public Guid? ReviewedBy { get; set; }
        public string? ModeratorNote { get; set; }
        public DateTime? ReviewedAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        public ModerationUserBriefDto? Reporter { get; set; }
        public ModerationUserBriefDto? TargetUser { get; set; }
        public ModerationUserBriefDto? Moderator { get; set; }
    }

    // ==================== Reviews (Feedback) ====================

    public class ModeratorReviewItemDto
    {
        [JsonPropertyName("id")] public Guid Id { get; set; }
        [JsonPropertyName("review_id")] public Guid ReviewId { get; set; }
        [JsonPropertyName("reviewer_id")] public Guid ReviewerId { get; set; }
        [JsonPropertyName("reviewer_name")] public string? ReviewerName { get; set; }
        [JsonPropertyName("reviewer_email")] public string? ReviewerEmail { get; set; }
        [JsonPropertyName("reviewer_avatar")] public string? ReviewerAvatar { get; set; }
        [JsonPropertyName("target_type")] public string TargetType { get; set; } = "ROOM";
        [JsonPropertyName("target_id")] public Guid TargetId { get; set; }
        [JsonPropertyName("room_name")] public string? RoomName { get; set; }
        [JsonPropertyName("room_address")] public string? RoomAddress { get; set; }
        [JsonPropertyName("room_image_url")] public string? RoomImageUrl { get; set; }
        [JsonPropertyName("rating")] public int Rating { get; set; }
        [JsonPropertyName("content")] public string? Content { get; set; }
        [JsonPropertyName("status")] public string Status { get; set; } = null!;
        [JsonPropertyName("reviewed_by")] public Guid? ReviewedBy { get; set; }
        [JsonPropertyName("reviewed_at")] public DateTime? ReviewedAt { get; set; }
        [JsonPropertyName("moderator_note")] public string? ModeratorNote { get; set; }
        [JsonPropertyName("created_at")] public DateTime CreatedAt { get; set; }
    }

    public class ModeratorReviewRoomDto
    {
        public Guid Id { get; set; }
        public string RoomName { get; set; } = null!;
        public string Address { get; set; } = null!;
        public List<string> Images { get; set; } = new();
    }

    public class ModeratorReviewContractDto
    {
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public decimal ActualPrice { get; set; }
        public int? DaysRented { get; set; }
    }

    public class ModeratorReviewDetailDto
    {
        [JsonPropertyName("id")] public Guid Id { get; set; }
        [JsonPropertyName("status")] public string Status { get; set; } = null!;
        [JsonPropertyName("rating")] public int Rating { get; set; }
        [JsonPropertyName("comment")] public string? Comment { get; set; }
        [JsonPropertyName("cleanlinessRating")] public int? CleanlinessRating { get; set; }
        [JsonPropertyName("locationRating")] public int? LocationRating { get; set; }
        [JsonPropertyName("valueRating")] public int? ValueRating { get; set; }
        [JsonPropertyName("landlordRating")] public int? LandlordRating { get; set; }
        [JsonPropertyName("created_at")] public DateTime CreatedAt { get; set; }
        [JsonPropertyName("reviewed_by")] public Guid? ReviewedBy { get; set; }
        [JsonPropertyName("reviewed_at")] public DateTime? ReviewedAt { get; set; }
        [JsonPropertyName("moderator_note")] public string? ModeratorNote { get; set; }
        [JsonPropertyName("moderator_name")] public string? ModeratorName { get; set; }
        [JsonPropertyName("tenant")] public ModerationUserBriefDto? Tenant { get; set; }
        [JsonPropertyName("room")] public ModeratorReviewRoomDto? Room { get; set; }
        [JsonPropertyName("contract")] public ModeratorReviewContractDto? Contract { get; set; }
    }

    // ==================== Queue ====================

    public class ModerationQueueItemDto
    {
        [JsonPropertyName("id")] public Guid Id { get; set; }
        [JsonPropertyName("target_type")] public string TargetType { get; set; } = null!;
        [JsonPropertyName("target_id")] public Guid TargetId { get; set; }
        [JsonPropertyName("category")] public string Category { get; set; } = null!;
        [JsonPropertyName("priority")] public string Priority { get; set; } = null!;
        [JsonPropertyName("status")] public string Status { get; set; } = null!;
        [JsonPropertyName("created_at")] public DateTime CreatedAt { get; set; }
        [JsonPropertyName("resolved_at")] public DateTime? ResolvedAt { get; set; }
        [JsonPropertyName("due_by")] public DateTime? DueBy { get; set; }
        [JsonPropertyName("assigned_to")] public Guid? AssignedTo { get; set; }
        [JsonPropertyName("assigned_at")] public DateTime? AssignedAt { get; set; }
        [JsonPropertyName("users")] public ModerationUserBriefDto? Users { get; set; }
    }

    // ==================== Logs / activity ====================

    public class ModeratorLogDto
    {
        [JsonPropertyName("id")] public Guid Id { get; set; }
        [JsonPropertyName("moderator_id")] public Guid ModeratorId { get; set; }
        [JsonPropertyName("target_type")] public string TargetType { get; set; } = null!;
        [JsonPropertyName("target_id")] public Guid TargetId { get; set; }
        [JsonPropertyName("action")] public string Action { get; set; } = null!;
        [JsonPropertyName("previous_status")] public string? PreviousStatus { get; set; }
        [JsonPropertyName("new_status")] public string? NewStatus { get; set; }
        [JsonPropertyName("note")] public string? Note { get; set; }
        [JsonPropertyName("metadata")] public JsonElement? Metadata { get; set; }
        [JsonPropertyName("created_at")] public DateTime CreatedAt { get; set; }
        [JsonPropertyName("users")] public ModerationUserBriefDto? Users { get; set; }
    }

    // ==================== KPI ====================

    public class ModerationKpiPeriodDto
    {
        public int Days { get; set; }
        public DateTime Since { get; set; }
    }

    public class ModerationKpiItemDto
    {
        public Guid ModeratorId { get; set; }
        public string ModeratorName { get; set; } = null!;
        public int TotalActions { get; set; }
        public int Approvals { get; set; }
        public int Rejections { get; set; }
        public int ReportHandled { get; set; }
        public int ReviewHandled { get; set; }
        public double AvgPerDay { get; set; }
        public double? ApprovalRate { get; set; }
    }

    public class ModerationKpiTrendDto
    {
        public string Date { get; set; } = null!;
        public int Count { get; set; }
    }

    public class ModerationKpiTotalsDto
    {
        public int TotalActions { get; set; }
        public int TotalApprovals { get; set; }
        public int TotalRejections { get; set; }
        public int TotalReportsHandled { get; set; }
        public int TotalReviewsHandled { get; set; }
    }

    public class ModerationKpiDto
    {
        public ModerationKpiPeriodDto Period { get; set; } = new();
        public List<ModerationKpiItemDto> Moderators { get; set; } = new();
        public List<ModerationKpiTrendDto> Trend { get; set; } = new();
        public Dictionary<string, int> ActionBreakdown { get; set; } = new();
        public ModerationKpiTotalsDto Totals { get; set; } = new();
    }

    // ==================== Users (tenant / landlord) ====================

    public class ModeratorUserItemDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string? Phone { get; set; }
        public string? AvatarUrl { get; set; }
        public string Role { get; set; } = null!;
        public string Status { get; set; } = null!;
        public int WarningCount { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class ModeratorUserWalletDto
    {
        [JsonPropertyName("id")] public Guid Id { get; set; }
        [JsonPropertyName("balance")] public decimal Balance { get; set; }
        [JsonPropertyName("created_at")] public DateTime CreatedAt { get; set; }
    }

    public class ModeratorUserRoomRefDto
    {
        public Guid Id { get; set; }
    }

    public class ModeratorUserRentalDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string Status { get; set; } = null!;
        public DateTime CreatedAt { get; set; }
        public List<ModeratorUserRoomRefDto> Rooms { get; set; } = new();
    }

    public class ModeratorUserPreorderDto
    {
        [JsonPropertyName("id")] public Guid Id { get; set; }
        [JsonPropertyName("status")] public string Status { get; set; } = null!;
        [JsonPropertyName("payment_status")] public string PaymentStatus { get; set; } = null!;
        [JsonPropertyName("deposit_amount")] public decimal? DepositAmount { get; set; }
        [JsonPropertyName("createdAt")] public DateTime CreatedAt { get; set; }
    }

    public class ModeratorUserStatsDto
    {
        public int TotalRentals { get; set; }
        public int TotalFavorites { get; set; }
        public int TotalPreorders { get; set; }
    }

    public class ModeratorUserPreferenceDto
    {
        [JsonPropertyName("budget_min")] public decimal? BudgetMin { get; set; }
        [JsonPropertyName("budget_max")] public decimal? BudgetMax { get; set; }
        [JsonPropertyName("preferredLocation")] public string? PreferredLocation { get; set; }
        [JsonPropertyName("preferred_gender")] public string? PreferredGender { get; set; }
    }

    public class ModeratorUserLifestyleDto
    {
        public string? PersonalityType { get; set; }
    }

    public class ModeratorUserDetailDto : ModeratorUserItemDto
    {
        [JsonPropertyName("updated_at")] public DateTime? UpdatedAt { get; set; }
        public ModeratorUserWalletDto? Wallet { get; set; }
        public List<ModeratorUserRentalDto> Rentals { get; set; } = new();
        public List<ModeratorUserPreorderDto> Preorders { get; set; } = new();
        public ModeratorUserStatsDto Stats { get; set; } = new();
        public ModeratorUserPreferenceDto? Preference { get; set; }
        public ModeratorUserLifestyleDto? LifestyleProfile { get; set; }
    }

    public class ModeratorUserStatusResultDto
    {
        public Guid Id { get; set; }
        public string Status { get; set; } = null!;
        public string? PreviousStatus { get; set; }
    }
}
