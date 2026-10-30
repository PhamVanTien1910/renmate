using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Rentals
{
    // Public (tenant-facing) rental browsing.
    public interface IRentalQueryService
    {
        Task<ApiResponse<List<PublicRentalDto>>> GetRentalsAsync(RentalFilterDto filter);
        Task<ApiResponse<PublicRentalDto>> GetRentalByIdAsync(Guid rentalId);
        Task<ApiResponse<LandlordBriefDto>> GetLandlordProfileAsync(Guid userId);
    }
}
