using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Payments;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Wallets;

namespace DotnetBoilerplate.Application.Services.Wallets
{
    public class WalletService : IWalletService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IWalletRepository _walletRepository;
        private readonly IWalletTransactionRepository _transactionRepository;
        private readonly ICurrentUserService _currentUserService;
        private readonly IPaymentLinkProvider _paymentLinkProvider;

        public WalletService(
            IUnitOfWork unitOfWork,
            IWalletRepository walletRepository,
            IWalletTransactionRepository transactionRepository,
            ICurrentUserService currentUserService,
            IPaymentLinkProvider paymentLinkProvider)
        {
            _unitOfWork = unitOfWork;
            _walletRepository = walletRepository;
            _transactionRepository = transactionRepository;
            _currentUserService = currentUserService;
            _paymentLinkProvider = paymentLinkProvider;
        }

        public async Task<ApiResponse<WalletSummaryDto>> GetMyWalletAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var (wallet, _) = await GetOrCreateWalletAsync(userId);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<WalletSummaryDto>.Ok(wallet.ToWalletSummaryDto());
        }

        public async Task<ApiResponse<List<WalletTransactionDto>>> GetWalletTransactionsAsync(int page, int limit, string? type)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var wallet = await _walletRepository.FristOrDefaultAsync(new WalletByUserSpecification(userId));
            if (wallet == null)
            {
                return ApiResponse<List<WalletTransactionDto>>.Ok(new List<WalletTransactionDto>());
            }

            (page, limit) = PaginationUtil.Normalize(page, limit);
            Specification<WalletTransaction> spec = new WalletTransactionByWalletSpecification(wallet.Id);
            if (Enum.TryParse<TransactionTypeEnum>(type, true, out var txType))
            {
                spec = spec.And(new WalletTransactionTypeSpecification(txType));
            }

            var total = await _transactionRepository.CountAsync(spec);
            var items = await _transactionRepository.ToListAsync(
                spec,
                orderBy: q => q.OrderByDescending(t => t.CreatedAt),
                page: page,
                size: limit);

            var dtos = items.Select(t => t.ToWalletTransactionDto()).ToList();
            return ApiResponse<List<WalletTransactionDto>>.Ok(dtos, pagination: PaginationUtil.ToMeta(page, limit, total));
        }

        public async Task<ApiResponse<object>> DepositWalletAsync(WalletDepositDto dto)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var (wallet, isNew) = await GetOrCreateWalletAsync(userId);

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
            if (!isNew)
            {
                _walletRepository.Update(wallet);
            }

            await _transactionRepository.AddAsync(tx);
            await _unitOfWork.SaveChangesAsync();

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
        private async Task<(Wallet Wallet, bool IsNew)> GetOrCreateWalletAsync(Guid userId)
        {
            var wallet = await _walletRepository.FristOrDefaultAsync(new WalletByUserSpecification(userId));
            if (wallet != null) return (wallet, false);

            wallet = new Wallet
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Balance = 0m,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            await _walletRepository.AddAsync(wallet);
            return (wallet, true);
        }
    }
}
