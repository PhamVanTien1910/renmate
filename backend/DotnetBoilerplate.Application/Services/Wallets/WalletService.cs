using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Payments;
using DotnetBoilerplate.Application.Services.Wallets;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Infrastructure.Services.Common;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Services.Wallets
{
    public class WalletService : IWalletService
    {
        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;
        private readonly IPaymentLinkProvider _paymentLinkProvider;

        public WalletService(DataContext context, ICurrentUserService currentUserService, IPaymentLinkProvider paymentLinkProvider)
        {
            _context = context;
            _currentUserService = currentUserService;
            _paymentLinkProvider = paymentLinkProvider;
        }

        public async Task<ApiResponse<WalletSummaryDto>> GetMyWalletAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var wallet = await GetOrCreateWalletAsync(userId);
            await _context.SaveChangesAsync();

            return ApiResponse<WalletSummaryDto>.Ok(wallet.ToWalletSummaryDto());
        }

        public async Task<ApiResponse<List<WalletTransactionDto>>> GetWalletTransactionsAsync(int page, int limit, string? type)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var wallet = await _context.Wallets.FirstOrDefaultAsync(w => w.UserId == userId);
            if (wallet == null)
            {
                return ApiResponse<List<WalletTransactionDto>>.Ok(new List<WalletTransactionDto>());
            }

            var query = _context.WalletTransactions
                .AsNoTracking()
                .Where(t => t.WalletId == wallet.Id);

            if (!string.IsNullOrWhiteSpace(type) && Enum.TryParse<TransactionTypeEnum>(type, true, out var txType))
            {
                query = query.Where(t => t.TransactionType == txType);
            }

            var (items, meta) = await query
                .OrderByDescending(t => t.CreatedAt)
                .ToPageAsync(page, limit);

            var dtos = items.Select(t => t.ToWalletTransactionDto()).ToList();
            return ApiResponse<List<WalletTransactionDto>>.Ok(dtos, pagination: meta);
        }

        public async Task<ApiResponse<object>> DepositWalletAsync(WalletDepositDto dto)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var wallet = await GetOrCreateWalletAsync(userId);

            var tx = new WalletTransaction
            {
                Id = Guid.NewGuid(),
                WalletId = wallet.Id,
                TransactionType = TransactionTypeEnum.DEPOSIT,
                Amount = dto.Amount,
                Status = TransactionStatusEnum.SUCCESS, // Immediate credit for seamless dev/testing
                Description = dto.Description ?? "Nạp tiền vào ví RentMate",
                CreatedAt = DateTime.UtcNow
            };

            wallet.Balance += dto.Amount;
            wallet.UpdatedAt = DateTime.UtcNow;

            await _context.WalletTransactions.AddAsync(tx);
            await _context.SaveChangesAsync();

            return ApiResponse<object>.Ok(new
            {
                wallet = wallet.ToWalletSummaryDto(),
                transaction = tx.ToWalletTransactionDto(),
                payment = _paymentLinkProvider.CreateWalletDepositPayment()
            }, "Nạp tiền vào ví thành công");
        }

        public async Task<ApiResponse<object>> VerifyWalletDepositAsync(string orderCode)
        {
            var wallet = await GetMyWalletAsync();
            return ApiResponse<object>.Ok(new
            {
                confirmed = true,
                wallet = wallet.Data,
                payosStatus = "PAID"
            }, "Xác nhận giao dịch ví thành công");
        }

        // Adds a new wallet to the context when missing; the caller saves
        private async Task<Wallet> GetOrCreateWalletAsync(Guid userId)
        {
            var wallet = await _context.Wallets.FirstOrDefaultAsync(w => w.UserId == userId);
            if (wallet != null) return wallet;

            wallet = new Wallet
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Balance = 0m,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            await _context.Wallets.AddAsync(wallet);
            return wallet;
        }
    }
}
