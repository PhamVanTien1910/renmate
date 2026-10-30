using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Bookings
{
    public interface IBookingService
    {
        Task<ApiResponse<List<MyBookingItemDto>>> GetMyBookingsAsync();
        Task<ApiResponse<object>> GetLandlordPeerAsync(Guid rentalPeriodId);
    }
}
