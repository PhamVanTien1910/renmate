using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Wallets
{
    public interface IWalletService
    {
        Task<ApiResponse<WalletSummaryDto>> GetMyWalletAsync();
        Task<ApiResponse<List<WalletTransactionDto>>> GetWalletTransactionsAsync(int page, int limit, string? type);
        Task<ApiResponse<object>> DepositWalletAsync(WalletDepositDto dto);
        Task<ApiResponse<object>> WithdrawWalletAsync(WalletWithdrawDto dto);
        Task<ApiResponse<object>> VerifyWalletDepositAsync(string orderCode);
    }
}
