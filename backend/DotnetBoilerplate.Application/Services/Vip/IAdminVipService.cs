using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Vip
{
    /// <summary>Admin management of VIP packages and VIP purchases/refunds (role ADMIN).</summary>
    public interface IAdminVipService
    {
        Task<ApiResponse<List<VipPackageDto>>> GetPackagesAsync(int page, int limit, string? status, string? targetRole, string? search);
        Task<ApiResponse<VipPackageDto>> CreatePackageAsync(CreateVipPackageDto dto);
        Task<ApiResponse<VipPackageDto>> UpdatePackageAsync(Guid packageId, UpdateVipPackageDto dto);
        Task<ApiResponseWithSummary<List<AdminVipPurchaseDto>, AdminVipPurchasesSummaryDto>> GetPurchasesAsync(AdminVipPurchaseQuery query);
        Task<ApiResponse<AdminVipPurchaseDto>> RefundPurchaseAsync(Guid orderId, RefundVipPurchaseDto dto);
    }
}
