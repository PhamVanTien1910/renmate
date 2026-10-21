using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Wallets
{
    /// <summary>Admin wallet overview and withdrawal approval queue (role ADMIN).</summary>
    public interface IAdminWalletService
    {
        Task<ApiResponse<List<AdminWalletItemDto>>> GetWalletsAsync(int page, int limit, string? search, decimal? minBalance, decimal? maxBalance);
        Task<ApiResponse<AdminWalletStatsDto>> GetWalletStatsAsync();
        Task<ApiResponse<AdminWalletTransactionsDto>> GetWalletTransactionsAsync(Guid walletId, int page, int limit, string? type, string? status);
        Task<ApiResponseWithSummary<List<PendingWithdrawalItemDto>, PendingWithdrawalSummaryDto>> GetPendingWithdrawalsAsync(PendingWithdrawalQuery query);
        Task<ApiResponse<AdminWalletTransactionDto>> ApproveWithdrawalAsync(Guid transactionId);
        Task<ApiResponse<AdminWalletTransactionDto>> RejectWithdrawalAsync(Guid transactionId, string? reason);
        Task<ApiResponse<BatchWithdrawalResultDto>> BatchApproveWithdrawalsAsync(BatchWithdrawalDto dto);
        Task<ApiResponse<BatchWithdrawalResultDto>> BatchRejectWithdrawalsAsync(BatchWithdrawalDto dto);
    }
}
