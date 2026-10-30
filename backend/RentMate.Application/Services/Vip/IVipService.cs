using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Vip
{
    // Public VIP catalog and the current user's VIP purchase flow.
    public interface IVipService
    {
        Task<ApiResponse<List<VipPackageDto>>> GetActivePackagesAsync(string? targetRole);
        Task<ApiResponse<VipStatusDto>> GetMyStatusAsync();
        Task<ApiResponse<VipPurchaseResultDto>> CreatePurchaseAsync(VipPurchaseRequestDto dto);
        Task<ApiResponse<VipVerifyResultDto>> VerifyPurchaseAsync(string orderCode);
    }
}
