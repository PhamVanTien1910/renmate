using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Landlord
{
    public interface ILandlordService
    {
        // Rentals
        Task<ApiResponse<LandlordRentalDetailDto>> CreateRentalAsync(CreateRentalDto dto, List<string>? fileUrls = null, List<string>? documentTypes = null);
        Task<ApiResponse<List<LandlordRentalItemDto>>> GetMyRentalsAsync(int page = 1, int limit = 10, string? status = null);
        Task<ApiResponse<LandlordRentalDetailDto>> GetRentalDetailAsync(Guid rentalId);
        Task<ApiResponse<LandlordRentalDetailDto>> UpdateRentalAsync(Guid rentalId, UpdateRentalDto dto);
        Task<ApiResponse<bool>> DeleteRentalAsync(Guid rentalId);
        Task<ApiResponse<LandlordRentalDocumentsContainerDto>> GetLandlordRentalDocumentsAsync(Guid rentalId);
        Task<ApiResponse<LandlordDashboardStatsDto>> GetLandlordDashboardStatsAsync(string? month = null, string? startMonth = null, string? endMonth = null);
        Task<ApiResponse<LandlordPerformanceMetricsDto>> GetLandlordPerformanceMetricsAsync(string? month = null, string? startMonth = null, string? endMonth = null);
        Task<ApiResponse<List<TopSearchedRoomDto>>> GetTopSearchedRoomsAsync(int limit = 5);

        // Rooms
        Task<ApiResponse<LandlordRoomPostItemDto>> CreateRoomPostAsync(CreateRoomPostDto dto);
        Task<ApiResponse<List<LandlordRoomPostItemDto>>> GetRoomsByRentalAsync(Guid rentalId, bool includeAllStatuses = true);
        Task<ApiResponse<LandlordRoomPostItemDto>> GetRoomPostDetailAsync(Guid roomId);
        Task<ApiResponse<LandlordRoomPostItemDto>> UpdateRoomPostAsync(Guid roomId, UpdateRoomPostDto dto);
        Task<ApiResponse<bool>> DeleteRoomPostAsync(Guid roomId);

        // Preorders / Requests
        Task<ApiResponse<List<LandlordRentalRequestDto>>> GetLandlordRequestsAsync(string? status = null, string? search = null, int page = 1, int limit = 20);
        Task<ApiResponse<bool>> ConfirmPreorderAsync(Guid preorderId);
        Task<ApiResponse<bool>> RejectPreorderAsync(Guid preorderId, string? reason = null);

        // Feedback / Reviews
        Task<ApiResponse<object>> GetLandlordReviewsAsync(int page = 1, int limit = 10, string? status = null, string? sortBy = null);
        Task<ApiResponse<bool>> ReplyReviewAsync(Guid feedbackId, string content);
        Task<ApiResponse<bool>> DeleteReviewAsync(Guid feedbackId);
    }
}
