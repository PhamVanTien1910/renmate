using System.Text.Json;
using System.Text.Json.Serialization;

namespace DotnetBoilerplate.Application.Dtos
{
    // ==================== Users ====================

    /// <summary>Row of GET /admin/users (admin-api.ts `User`).</summary>
    public class AdminUserItemDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string? Phone { get; set; }
        public string? AvatarUrl { get; set; }
        public string Role { get; set; } = null!;
        public string Status { get; set; } = null!;
        public bool IsVip { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    /// <summary>GET /admin/users/{id} (admin-api.ts `UserDetail`).</summary>
    public class AdminUserDetailDto : AdminUserItemDto
    {
        [JsonPropertyName("updated_at")]
        public DateTime? UpdatedAt { get; set; }
        public AdminUserWalletDto? Wallet { get; set; }
        public List<AdminUserRentalDto> Rentals { get; set; } = new();
        public AdminUserLifestyleDto? LifestyleProfile { get; set; }
        public AdminUserPreferenceDto? Preference { get; set; }
        public List<AdminUserPreorderDto> Preorders { get; set; } = new();
        public AdminUserStatsDto Stats { get; set; } = new();
    }

    public class AdminUserWalletDto
    {
        public Guid Id { get; set; }
        public decimal Balance { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class AdminUserRentalDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string Status { get; set; } = null!;
        public DateTime CreatedAt { get; set; }
        public List<AdminIdDto> Rooms { get; set; } = new();
    }

    public class AdminIdDto
    {
        public Guid Id { get; set; }
    }

    public class AdminUserLifestyleDto
    {
        public Guid Id { get; set; }
        [JsonPropertyName("occupation_type")]
        public string? OccupationType { get; set; }
        public string? PersonalityType { get; set; }
        [JsonPropertyName("created_at")]
        public DateTime CreatedAt { get; set; }
    }

    public class AdminUserPreferenceDto
    {
        public Guid Id { get; set; }
        [JsonPropertyName("budget_min")]
        public decimal? BudgetMin { get; set; }
        [JsonPropertyName("budget_max")]
        public decimal? BudgetMax { get; set; }
        public string? PreferredLocation { get; set; }
        [JsonPropertyName("room_type")]
        public string? RoomType { get; set; }
    }

    public class AdminUserPreorderDto
    {
        public Guid Id { get; set; }
        public string Status { get; set; } = null!;
        [JsonPropertyName("payment_status")]
        public string PaymentStatus { get; set; } = null!;
        [JsonPropertyName("deposit_amount")]
        public decimal? DepositAmount { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class AdminUserStatsDto
    {
        public int TotalRentals { get; set; }
        public int TotalFavorites { get; set; }
        public int TotalPreorders { get; set; }
    }

    public class AdminUpdateUserRoleDto
    {
        public string? Role { get; set; }
    }

    public class AdminUpdateUserStatusDto
    {
        public string? Status { get; set; }
    }

    public class AdminUserChangeResultDto
    {
        public Guid Id { get; set; }
        public string Role { get; set; } = null!;
        public string Status { get; set; } = null!;
    }

    // ==================== Stats ====================

    /// <summary>GET /admin/stats (admin-api.ts `AdminStats`).</summary>
    public class AdminStatsDto
    {
        public AdminUserStatsBlockDto Users { get; set; } = new();
        public AdminTotalDto Rentals { get; set; } = new();
        public AdminTotalDto Rooms { get; set; } = new();
        public AdminWalletTotalsDto Wallets { get; set; } = new();
        public AdminTotalDto Feedback { get; set; } = new();
        public AdminTotalDto Preorders { get; set; } = new();
    }

    public class AdminUserStatsBlockDto
    {
        public int Total { get; set; }
        public AdminUsersByRoleDto ByRole { get; set; } = new();
        public AdminUsersByStatusDto ByStatus { get; set; } = new();
    }

    public class AdminUsersByRoleDto
    {
        public int Admins { get; set; }
        public int Landlords { get; set; }
        public int Tenants { get; set; }
        public int Moderators { get; set; }
    }

    public class AdminUsersByStatusDto
    {
        public int Active { get; set; }
        public int Banned { get; set; }
    }

    public class AdminTotalDto
    {
        public int Total { get; set; }
    }

    public class AdminWalletTotalsDto
    {
        public int Total { get; set; }
        public decimal TotalBalance { get; set; }
    }

    /// <summary>GET /rentals/stats (admin-api.ts `RentalStats`).</summary>
    public class AdminRentalStatsDto
    {
        public int Total { get; set; }
        public AdminRentalsByStatusDto ByStatus { get; set; } = new();
        public int ThisMonth { get; set; }
    }

    public class AdminRentalsByStatusDto
    {
        public int Available { get; set; }
        public int Unavailable { get; set; }
        public int Hidden { get; set; }
        public int Violate { get; set; }
        public int Pending { get; set; }
        public int Suspend { get; set; }
    }

    // ==================== Moderator KPIs ====================

    /// <summary>GET /admin/moderators/kpis (admin-api.ts `ModeratorKpiData`).</summary>
    public class AdminModeratorKpiDataDto
    {
        public AdminKpiRangeDto Range { get; set; } = new();
        public List<AdminModeratorKpiItemDto> Moderators { get; set; } = new();
    }

    public class AdminKpiRangeDto
    {
        public DateTime From { get; set; }
        public DateTime To { get; set; }
    }

    public class AdminModeratorKpiItemDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string Status { get; set; } = null!;
        public AdminModeratorKpiQueueDto Queue { get; set; } = new();
        /// <summary>Extra: number of ModeratorLog entries the moderator wrote in the range.</summary>
        public int ActionsInRange { get; set; }
    }

    public class AdminModeratorKpiQueueDto
    {
        public int OpenAssigned { get; set; }
        public int ResolvedInRange { get; set; }
        public int EscalatedInRange { get; set; }
        public double? AvgResolutionMs { get; set; }
    }

    // ==================== System settings ====================

    /// <summary>GET/PATCH /admin/settings (admin-api.ts `SystemSettingsData`).</summary>
    public class SystemSettingsDataDto
    {
        public SystemSettingsValuesDto Settings { get; set; } = new();
        public Dictionary<string, SystemSettingMetaDto> Meta { get; set; } = new();
    }

    public class SystemSettingsValuesDto
    {
        [JsonPropertyName(SystemSettingKeys.PreorderDeposit)]
        public PreorderDepositSettingDto PreorderDeposit { get; set; } = new();

        [JsonPropertyName(SystemSettingKeys.PlatformCommission)]
        public PlatformCommissionSettingDto PlatformCommission { get; set; } = new();

        [JsonPropertyName(SystemSettingKeys.HomeBanner)]
        public HomeBannerSettingDto HomeBanner { get; set; } = new();

        [JsonPropertyName(SystemSettingKeys.HomeLayout)]
        public HomeLayoutSettingDto HomeLayout { get; set; } = new();
    }

    public static class SystemSettingKeys
    {
        public const string PreorderDeposit = "preorder.deposit";
        public const string PlatformCommission = "platform.commission";
        public const string HomeBanner = "site.homeBanner";
        public const string HomeLayout = "site.homeLayout";

        public static readonly string[] All = { PreorderDeposit, PlatformCommission, HomeBanner, HomeLayout };
    }

    public class PreorderDepositSettingDto
    {
        public decimal DefaultPercent { get; set; } = 30;
        public decimal MinPercent { get; set; } = 10;
        public decimal MaxPercent { get; set; } = 100;
        public int BaseMonths { get; set; } = 1;
    }

    public class PlatformCommissionSettingDto
    {
        public int PreorderFeeBps { get; set; } = 500;
    }

    public class HomeBannerSettingDto
    {
        public bool Enabled { get; set; } = true;
        public string Title { get; set; } = "Tìm Phòng Trọ & Ở Ghép Thông Minh, Dễ Dàng";
        public string Subtitle { get; set; } = "Khám phá hàng ngàn phòng trọ chất lượng, căn hộ hiện đại và không gian sống lý tưởng dành riêng cho bạn.";
        public string ImageUrl { get; set; } = "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80";
        public string CtaText { get; set; } = "Khám phá ngay";
        public string CtaLink { get; set; } = "/rooms";
    }

    public class HomeLayoutSettingDto
    {
        public List<HomeLayoutSectionDto> Sections { get; set; } = new()
        {
            new() { Key = "hero" },
            new() { Key = "aiFeature" },
            new() { Key = "featuredRooms" },
            new() { Key = "recommendedRooms" },
            new() { Key = "popularAreas" },
            new() { Key = "whyRentMate" }
        };
    }

    public class HomeLayoutSectionDto
    {
        public string Key { get; set; } = null!;
        public bool Enabled { get; set; } = true;
    }

    public class SystemSettingMetaDto
    {
        /// <summary>"db" when stored in system_settings, "default" otherwise.</summary>
        public string Source { get; set; } = "default";
        public DateTime? UpdatedAt { get; set; }
        public Guid? UpdatedBy { get; set; }
    }

    /// <summary>PATCH /admin/settings body: { settings: { "&lt;key&gt;": { ... } } } — partial, only known keys accepted.</summary>
    public class UpdateSystemSettingsDto
    {
        public Dictionary<string, JsonElement>? Settings { get; set; }
    }

    // ==================== Citizen card verifications ====================

    /// <summary>admin-api.ts `CitizenCardVerificationItem`.</summary>
    public class CitizenCardVerificationItemDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public string CitizenCardNumber { get; set; } = null!;
        public string CitizenCardFrontImageUrl { get; set; } = null!;
        public string CitizenCardBackImageUrl { get; set; } = null!;
        public string Status { get; set; } = null!;
        public string? ReviewNote { get; set; }
        public DateTime SubmittedAt { get; set; }
        public DateTime? ReviewedAt { get; set; }
        public Guid? ReviewedBy { get; set; }
        public CitizenCardUserDto? User { get; set; }
    }

    public class CitizenCardUserDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string? Phone { get; set; }
        public string Role { get; set; } = null!;
    }

    public class ReviewCitizenCardDto
    {
        public string? Status { get; set; }
        public string? ReviewNote { get; set; }
    }

    // ==================== Rental status ====================

    public class AdminUpdateRentalStatusDto
    {
        public string? Status { get; set; }
        public string? Reason { get; set; }
    }

    public class AdminRentalStatusResultDto
    {
        [JsonPropertyName("rental_id")]
        public Guid RentalId { get; set; }
        public string Status { get; set; } = null!;
        [JsonPropertyName("previous_status")]
        public string PreviousStatus { get; set; } = null!;
    }
}
