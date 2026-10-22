using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Finance
{
    public interface IAdminFinanceService
    {
        Task<ApiResponse<FinanceSummaryDto>> GetFinanceSummaryAsync(DateTime? from, DateTime? to);
        Task<ApiResponse<PendingOrdersDataDto>> GetPendingPaymentOrdersAsync(PendingOrdersQuery query);
        Task<ApiResponse<object?>> CancelPendingPaymentOrderAsync(string source, Guid itemId, CancelPendingOrderDto dto);
        Task<ApiResponse<ReconciliationDataDto>> GetFinanceReconciliationAsync(DateTime? from, DateTime? to, int page, int limit);
        Task<ApiResponse<ReconciliationRunResultDto>> RunReconciliationAsync(RunReconciliationDto dto);
    }
}
