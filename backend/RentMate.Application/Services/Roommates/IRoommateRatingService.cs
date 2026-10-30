using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Roommates
{
    public interface IRoommateRatingService
    {
        Task<ApiResponse<object>> CreateRoommateRatingAsync(RoommateRatingDto dto);
        Task<ApiResponse<object>> CheckRoommateRatingAsync(Guid targetId, Guid rentalPeriodId);
    }
}
