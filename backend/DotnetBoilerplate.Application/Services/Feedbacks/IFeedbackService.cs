using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Feedbacks
{
    /// <summary>Tenant side of room feedback. Landlord replies live in ILandlordService.</summary>
    public interface IFeedbackService
    {
        Task<ApiResponse<object>> CreateFeedbackAsync(FeedbackCreateDto dto);
        Task<ApiResponse<FeedbackItemDto>> GetFeedbackByRentalPeriodAsync(Guid rentalPeriodId);
        Task<ApiResponse<List<FeedbackItemDto>>> GetRoomFeedbackAsync(Guid roomId, int page, int limit);
    }
}
