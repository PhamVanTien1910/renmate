using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Preorders
{
    /// <summary>Tenant side of the preorder (deposit) flow. Landlord side lives in ILandlordService.</summary>
    public interface ITenantPreorderService
    {
        Task<ApiResponse<PreorderResultDto>> CreatePreorderDepositAsync(CreatePreorderDepositDto dto);
        Task<ApiResponse<object>> VerifyPreorderPaymentAsync(string? orderCode, Guid? preorderId);
        Task<ApiResponse<PreorderResultDto>> ResumePreorderPaymentAsync(Guid preorderId);
        Task<ApiResponse<object>> CancelPreorderAsync(Guid preorderId, string? reason);
        Task<ApiResponse<List<MyPreorderItemDto>>> GetMyPreordersAsync(int page, int limit, string? status, string? paymentStatus);
    }
}
