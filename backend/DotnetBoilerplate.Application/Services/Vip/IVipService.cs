using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Vip
{
    /// <summary>Public VIP catalog and the current user's VIP purchase flow.</summary>
    public interface IVipService
    {
        Task<ApiResponse<List<VipPackageDto>>> GetActivePackagesAsync(string? targetRole);
        Task<ApiResponse<VipStatusDto>> GetMyStatusAsync();
        Task<ApiResponse<VipPurchaseResultDto>> CreatePurchaseAsync(VipPurchaseRequestDto dto);
        Task<ApiResponse<VipVerifyResultDto>> VerifyPurchaseAsync(string orderCode);
    }
}
