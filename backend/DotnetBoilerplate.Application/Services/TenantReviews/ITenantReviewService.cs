using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.TenantReviews
{
    /// <summary>Landlord → tenant reviews: creation, tenant reply and moderation.</summary>
    public interface ITenantReviewService
    {
        Task<ApiResponse<TenantReviewDto>> CreateReviewAsync(CreateTenantReviewDto dto);
        Task<ApiResponse<TenantReviewDto?>> GetByRentalPeriodAsync(Guid rentalPeriodId);
        Task<ApiResponse<List<CompletedRentalItemDto>>> GetCompletedRentalsAsync();
        Task<TenantReviewListResponse> GetReviewsForTenantAsync(Guid tenantId);
        Task<ApiResponse<TenantReviewDto>> ReplyAsync(Guid reviewId, TenantReviewReplyDto dto);
        Task<ApiResponse<List<TenantReviewDto>>> GetPendingAsync(int page, int limit);
        Task<ApiResponse<TenantReviewDto>> UpdateStatusAsync(Guid reviewId, string action, TenantReviewStatusDto? dto);
    }
}
