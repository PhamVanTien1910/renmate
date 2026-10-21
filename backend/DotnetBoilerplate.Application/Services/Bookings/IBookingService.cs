using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Bookings
{
    public interface IBookingService
    {
        Task<ApiResponse<List<MyBookingItemDto>>> GetMyBookingsAsync();
        Task<ApiResponse<object>> GetLandlordPeerAsync(Guid rentalPeriodId);
    }
}
