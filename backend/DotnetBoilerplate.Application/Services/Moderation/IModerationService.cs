using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Moderation
{
    public interface IModerationService
    {
        // Room posts
        Task<ApiResponse<List<ModeratorRoomItemDto>>> GetRoomsForModerationAsync(string? status);
        Task<ApiResponse<ModerateRoomResultDto>> ModerateRoomPostAsync(Guid roomId, ModerateRoomPostRequestDto dto);
        /// <summary>PUT /rooms/{id}/moderate – same action, returns the room in ManagedRoomPostItem shape.</summary>
        Task<ApiResponse<ModeratorRoomItemDto>> ModerateRoomAsync(Guid roomId, ModerateRoomPostRequestDto dto);

        // Rentals
        Task<ApiResponse<List<ModeratorRentalItemDto>>> GetRentalsForModerationAsync();
        Task<ApiResponse<ModerateRentalResultDto>> ModerateRentalStatusAsync(Guid rentalId, ModerateRentalStatusRequestDto dto);

        // Overview
        Task<ApiResponse<ModeratorOverviewDto>> GetOverviewAsync();

        // Reports
        Task<ApiResponse<List<ModeratorReportDto>>> GetReportsAsync(string? status, string? targetType, int page, int limit);
        Task<ApiResponse<ModeratorReportDto>> HandleReportAsync(Guid reportId, HandleReportRequestDto dto);

        // Reviews (feedback)
        Task<ApiResponse<List<ModeratorReviewItemDto>>> GetReviewsAsync(string? status, Guid? roomId, Guid? tenantId, DateTime? dateFrom, DateTime? dateTo, int page, int limit);
        Task<ApiResponse<ModeratorReviewDetailDto>> GetReviewDetailAsync(Guid reviewId);
        Task<ApiResponse<ModeratorReviewItemDto>> ModerateReviewAsync(Guid reviewId, ModerateReviewRequestDto dto);

        // Queue
        Task<ApiResponse<List<ModerationQueueItemDto>>> GetQueueAsync(string? status, string? priority, string? category, Guid? assignedTo, string? sortBy, int page, int limit);
        Task<ApiResponse<List<ModeratorLogDto>>> GetQueueActivityAsync(string? action, Guid? moderatorId, DateTime? dateFrom, DateTime? dateTo, int page, int limit);
        Task<ApiResponse<ModerationQueueItemDto>> AssignQueueItemAsync(Guid queueItemId, AssignQueueItemRequestDto? dto);
        Task<ApiResponse<ModerationQueueItemDto>> ReleaseQueueItemAsync(Guid queueItemId);
        Task<ApiResponse<QueueLockStatusDto>> CheckQueueAsync(string? targetType, string? targetId);

        // Logs / KPI / moderators
        Task<ApiResponse<List<ModeratorLogDto>>> GetLogsAsync(string? targetType, string? action, Guid? moderatorId, int page, int limit);
        Task<ApiResponse<ModerationKpiDto>> GetKpiAsync(int days);
        Task<ApiResponse<List<ModerationUserBriefDto>>> GetModeratorsAsync();

        // Users (tenant / landlord)
        Task<ApiResponse<List<ModeratorUserItemDto>>> GetUsersAsync(string? role, string? status, string? search, int page, int limit);
        Task<ApiResponse<ModeratorUserDetailDto>> GetUserDetailAsync(Guid userId);
        Task<ApiResponse<ModeratorUserStatusResultDto>> UpdateUserStatusAsync(Guid userId, ModeratorUpdateUserStatusRequestDto dto);
    }
}
