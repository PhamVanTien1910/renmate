using System.Text.Json.Serialization;

namespace DotnetBoilerplate.Application.Dtos
{
    // ==================== Messages ====================

    public class ChatPeerDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string? AvatarUrl { get; set; }
    }

    public class ChatLastMessageDto
    {
        public Guid Id { get; set; }
        public string Content { get; set; } = null!;
        [JsonPropertyName("created_at")]
        public DateTime CreatedAt { get; set; }
        public bool IsFromMe { get; set; }
    }

    public class ConversationItemDto
    {
        public ChatPeerDto Peer { get; set; } = null!;
        public ChatLastMessageDto LastMessage { get; set; } = null!;
        public int UnreadCount { get; set; }
    }

    public class ChatMessageDto
    {
        public Guid Id { get; set; }
        public Guid SenderId { get; set; }
        public Guid ReceiverId { get; set; }
        public string Content { get; set; } = null!;
        [JsonPropertyName("message_type")]
        public string MessageType { get; set; } = "TEXT";
        public string Status { get; set; } = "SENT";
        [JsonPropertyName("created_at")]
        public DateTime CreatedAt { get; set; }
        public bool IsFromMe { get; set; }
        public ChatPeerDto? Sender { get; set; }
    }

    public class ChatThreadDto
    {
        public ChatPeerDto Peer { get; set; } = null!;
        public List<ChatMessageDto> Messages { get; set; } = new();
        public bool HasMore { get; set; }
        // created_at of the oldest returned message; pass as `before` to load older ones.
        public string? NextCursor { get; set; }
    }

    public class SendMessageDto
    {
        public Guid? ReceiverId { get; set; }
        public string? Content { get; set; }
    }

    // ==================== Tenant reviews ====================

    public class CreateTenantReviewDto
    {
        public Guid? RentalPeriodId { get; set; }
        public int? Rating { get; set; }
        public int? PaymentPunctualityRating { get; set; }
        public int? PropertyCareRating { get; set; }
        public int? CommunicationRating { get; set; }
        public string? Comment { get; set; }
    }

    public class TenantReviewReplyDto
    {
        public string? Content { get; set; }
    }

    public class TenantReviewStatusDto
    {
        public string? Notes { get; set; }
    }

    public class TenantReviewUserDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string? AvatarUrl { get; set; }
    }

    public class TenantReviewRentalPeriodDto
    {
        public Guid Id { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public Guid RoomId { get; set; }
        public string? RoomName { get; set; }
    }

    // camelCase fields (used by the UI) plus snake_case aliases from tenant-review.model.ts.
    public class TenantReviewDto
    {
        public Guid Id { get; set; }
        public Guid RentalPeriodId { get; set; }
        public Guid ReviewerId { get; set; }
        public Guid RevieweeId { get; set; }
        public int Rating { get; set; }
        public int? PaymentPunctualityRating { get; set; }
        public int? PropertyCareRating { get; set; }
        public int? CommunicationRating { get; set; }
        public string? Comment { get; set; }
        public string? TenantReply { get; set; }
        // Alias of tenantReply — the shared review card renders the reply under this name.
        public string? LandlordReply => TenantReply;
        public DateTime? RepliedAt { get; set; }
        public string Status { get; set; } = null!;
        public Guid? ReviewedBy { get; set; }
        public string? ModeratorNote { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        public TenantReviewUserDto? Reviewer { get; set; }
        public TenantReviewUserDto? Reviewee { get; set; }
        public TenantReviewRentalPeriodDto? RentalPeriod { get; set; }

        [JsonPropertyName("rental_period_id")]
        public Guid RentalPeriodIdSnake => RentalPeriodId;
        [JsonPropertyName("reviewer_id")]
        public Guid ReviewerIdSnake => ReviewerId;
        [JsonPropertyName("reviewee_id")]
        public Guid RevieweeIdSnake => RevieweeId;
        [JsonPropertyName("payment_punctuality_rating")]
        public int? PaymentPunctualityRatingSnake => PaymentPunctualityRating;
        [JsonPropertyName("property_care_rating")]
        public int? PropertyCareRatingSnake => PropertyCareRating;
        [JsonPropertyName("communication_rating")]
        public int? CommunicationRatingSnake => CommunicationRating;
        [JsonPropertyName("landlord_reply")]
        public string? LandlordReplySnake => TenantReply;
        [JsonPropertyName("replied_at")]
        public DateTime? RepliedAtSnake => RepliedAt;
        [JsonPropertyName("moderator_note")]
        public string? ModeratorNoteSnake => ModeratorNote;
        [JsonPropertyName("created_at")]
        public DateTime CreatedAtSnake => CreatedAt;
        [JsonPropertyName("room_rental_periods")]
        public TenantReviewRentalPeriodDto? RentalPeriodSnake => RentalPeriod;
    }

    public class TenantReviewStatsDto
    {
        public int TotalReviews { get; set; }
        public double AvgRating { get; set; }
        public double AvgPaymentPunctuality { get; set; }
        public double AvgPropertyCare { get; set; }
        public double AvgCommunication { get; set; }
    }

    // { success, message, data, stats } for GET /tenant-reviews/tenant/{tenantId}.
    public class TenantReviewListResponse : ApiResponse<List<TenantReviewDto>>
    {
        public TenantReviewStatsDto Stats { get; set; } = new();
    }

    public class CompletedRentalRoomDto
    {
        public Guid Id { get; set; }
        [JsonPropertyName("room_name")]
        public string RoomName { get; set; } = null!;
    }

    // Row of the landlord's TenantReviewDashboard.
    public class CompletedRentalItemDto
    {
        // Review ID when the tenant was already reviewed, otherwise the rental period ID.
        public Guid Id { get; set; }
        [JsonPropertyName("rental_period_id")]
        public Guid RentalPeriodId { get; set; }
        public TenantReviewUserDto Tenant { get; set; } = null!;
        public CompletedRentalRoomDto Room { get; set; } = null!;
        public DateTime StartDate { get; set; }
        // Contract end date, or now for a period that is still running.
        public DateTime EndDate { get; set; }
        public string RentalStatus { get; set; } = null!;
        public bool HasReview { get; set; }
        public string? ReviewStatus { get; set; }
        public Guid? ReviewId { get; set; }
    }

    // ==================== Roommate search ====================

    public class RoommateSearchUserDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string? AvatarUrl { get; set; }
        public string? Gender { get; set; }
    }

    public class RoommateSearchLifestyleDto
    {
        public bool Smoking { get; set; }
        public bool Drinking { get; set; }
        [JsonPropertyName("pets_allowed")]
        public bool PetsAllowed { get; set; }
        [JsonPropertyName("sleep_schedule")]
        public string? SleepSchedule { get; set; }
        [JsonPropertyName("work_from_home")]
        public bool WorkFromHome { get; set; }
        public string? PersonalityType { get; set; }
        [JsonPropertyName("social_level")]
        public string? SocialLevel { get; set; }
        public string? Cleanliness { get; set; }
        [JsonPropertyName("noise_tolerance")]
        public string? NoiseTolerance { get; set; }
        [JsonPropertyName("guest_frequency")]
        public string? GuestFrequency { get; set; }
        public List<string> Interests { get; set; } = new();
        [JsonPropertyName("deal_breakers")]
        public string? DealBreakers { get; set; }
    }

    public class RoommateSearchPreferenceDto
    {
        [JsonPropertyName("preferred_districts")]
        public List<string> PreferredDistricts { get; set; } = new();
        [JsonPropertyName("room_type")]
        public string? RoomType { get; set; }
        [JsonPropertyName("budget_min")]
        public decimal? BudgetMin { get; set; }
        [JsonPropertyName("budget_max")]
        public decimal? BudgetMax { get; set; }
        public string? PreferredLocation { get; set; }
    }

    public class RoommateSearchResultDto
    {
        public RoommateSearchUserDto User { get; set; } = null!;
        public RoommateSearchLifestyleDto? Lifestyle { get; set; }
        public RoommateSearchPreferenceDto? Preference { get; set; }
        public decimal SimilarityScore { get; set; }
        public string? AiReason { get; set; }
    }

    public class AreaSearcherActivityDto
    {
        public int Views { get; set; }
        public int Favorites { get; set; }
        public int Preorders { get; set; }
        public int TotalScore { get; set; }
    }

    public class AreaSearcherItemDto
    {
        public RoommateSearchUserDto User { get; set; } = null!;
        public RoommateSearchLifestyleDto? Lifestyle { get; set; }
        public RoommateSearchPreferenceDto? Preference { get; set; }
        public decimal MatchScore { get; set; }
        public bool IsSameGender { get; set; }
        public string? MatchStatus { get; set; }
        public AreaSearcherActivityDto ActivityInArea { get; set; } = new();
    }

    // One card on the roommate page (GET /roommate/suggestions).
    public class RoommateSuggestionItemDto
    {
        public RoommateSearchUserDto User { get; set; } = null!;
        public RoommateSearchLifestyleDto? Lifestyle { get; set; }
        public RoommateSearchPreferenceDto? Preference { get; set; }
        public decimal MatchScore { get; set; }
        public bool IsSameGender { get; set; }
        public string? MatchStatus { get; set; }
        public List<string> MatchHighlights { get; set; } = new();
    }

    // { success, message, data, area, totalRoomsInArea } for GET /roommate/top-searchers-by-area.
    public class AreaSearchersResponse : ApiResponse<List<AreaSearcherItemDto>>
    {
        public string Area { get; set; } = "";
        public int TotalRoomsInArea { get; set; }
    }
}
