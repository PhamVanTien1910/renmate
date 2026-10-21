namespace DotnetBoilerplate.Application.Dtos
{
    // =========================================================
    // Room contracts / tenants / wishers (landlord room management)
    // =========================================================

    /// <summary>Body of POST /rooms/{roomId}/contracts.</summary>
    public class CreateRoomContractDto
    {
        public Guid TenantId { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public decimal ActualPrice { get; set; }
        public decimal? Deposit { get; set; }
    }

    public class RoomContractCreatedDto
    {
        public Guid Id { get; set; }
        public Guid RoomId { get; set; }
        public Guid TenantId { get; set; }
        public Guid? PreorderId { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public decimal ActualPrice { get; set; }
        public decimal Deposit { get; set; }
        public string Status { get; set; } = null!;
        public string RoomStatus { get; set; } = null!;
    }

    public class RoomPersonBriefDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string? Phone { get; set; }
        public string? AvatarUrl { get; set; }
    }

    public class RoomTenantItemDto
    {
        public Guid Id { get; set; }
        public Guid TenantId { get; set; }
        public RoomPersonBriefDto? Tenant { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public decimal ActualPrice { get; set; }
        public decimal Deposit { get; set; }
        public string Status { get; set; } = null!;
        public string Type { get; set; } = "rental";
    }

    public class RoomPreorderItemDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public RoomPersonBriefDto? User { get; set; }
        public decimal DepositAmount { get; set; }
        public string PaymentStatus { get; set; } = null!;
        public string Status { get; set; } = null!;
        public string? RefundStatus { get; set; }
        public DateTime CreatedAt { get; set; }
        public string Type { get; set; } = "preorder";
    }

    /// <summary>Data of GET /rooms/{roomId}/tenants.</summary>
    public class RoomTenantsDto
    {
        public List<RoomTenantItemDto> Rentals { get; set; } = new();
        public List<RoomPreorderItemDto> Preorders { get; set; } = new();
    }

    /// <summary>Item of GET /rooms/search-tenants.</summary>
    public class TenantSearchResultDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string? Phone { get; set; }
        public string? AvatarUrl { get; set; }
        public string? Gender { get; set; }
    }

    public class RoomWisherPreorderDto
    {
        public Guid Id { get; set; }
        public string Status { get; set; } = null!;
        public string PaymentStatus { get; set; } = null!;
        public DateTime CreatedAt { get; set; }
        public decimal DepositAmount { get; set; }
    }

    /// <summary>Item of GET /favorites/room/{roomId}/wishers.</summary>
    public class RoomWisherDto
    {
        public Guid UserId { get; set; }
        public Guid RoomId { get; set; }
        public DateTime? FavoritedAt { get; set; }
        public RoomPersonBriefDto? User { get; set; }
        public bool HasPriorityPreorder { get; set; }
        public RoomWisherPreorderDto? Preorder { get; set; }
    }

    // =========================================================
    // Moderation rejection info (GET /rentals/rejection-info)
    // =========================================================

    public class ModerationRejectionInfoDto
    {
        public bool HasRejection { get; set; }
        public string? Reason { get; set; }
        public string? ModeratorName { get; set; }
        public DateTime? RejectedAt { get; set; }
        public string? PreviousStatus { get; set; }
        public string? NewStatus { get; set; }
    }

    // =========================================================
    // Search by image / voice
    // =========================================================

    /// <summary>Multipart fields of POST /search/by-image (bound in the controller).</summary>
    public class ImageSearchRequestDto
    {
        public string? TextHint { get; set; }
        public string? Q { get; set; }
        public string? City { get; set; }
        public string? District { get; set; }
        public string? Address { get; set; }
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public string? RoomType { get; set; }
        public decimal? MinArea { get; set; }
        public decimal? MaxArea { get; set; }
        /// <summary>Comma separated amenity names.</summary>
        public string? Amenities { get; set; }
        public double? Lat { get; set; }
        public double? Lng { get; set; }
    }

    /// <summary>Public room item plus the <c>location</c> object and score the image-search UI reads.</summary>
    public class ImageSearchRoomItemDto : PublicRoomItemDto
    {
        public object Location => new { address = Address, district = District, city = City, latitude = Latitude, longitude = Longitude };
        public double MatchScore { get; set; }
    }

    /// <summary>ApiResponse with the extra top-level <c>searchMode</c> field the search page reads.</summary>
    public class SearchApiResponse<T> : ApiResponse<T>
    {
        public string? SearchMode { get; set; }
    }

    // =========================================================
    // Forgot / reset password
    // =========================================================

    public class ForgotPasswordRequestDto
    {
        public string Email { get; set; } = "";
    }

    public class ResetPasswordRequestDto
    {
        public string Token { get; set; } = "";
        public string NewPassword { get; set; } = "";
        public string ConfirmPassword { get; set; } = "";
    }

    /// <summary>Only returned in Development (no email sender is configured).</summary>
    public class PasswordResetDebugDto
    {
        public string ResetLink { get; set; } = null!;
        public DateTime ExpiresAt { get; set; }
    }
}
