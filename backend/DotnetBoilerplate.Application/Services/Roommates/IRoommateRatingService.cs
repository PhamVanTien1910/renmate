using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    public interface IRoommateRatingService
    {
        Task<ApiResponse<object>> CreateRoommateRatingAsync(RoommateRatingDto dto);
        Task<ApiResponse<object>> CheckRoommateRatingAsync(Guid targetId, Guid rentalPeriodId);
    }
}
