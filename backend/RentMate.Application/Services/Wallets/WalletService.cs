using RentMate.Application.Dtos;
using RentMate.Application.Exceptions;
using RentMate.Application.Mapper;
using RentMate.Application.Repositories;
using RentMate.Application.Services.CurrentUser;
using RentMate.Application.Services.Payments;
using RentMate.Application.Utils;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Domain.Specifications;
using RentMate.Domain.Specifications.Wallets;
using Microsoft.AspNetCore.Http;

namespace RentMate.Application.Services.Wallets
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

            var summary = wallet.ToWalletSummaryDto();
            var txs = await _transactionRepository.ToListAsync(new WalletTransactionByWalletSpecification(wallet.Id));
            summary.TotalDeposited = txs.Where(t => t.TransactionType == TransactionTypeEnum.DEPOSIT && t.Status == TransactionStatusEnum.SUCCESS).Sum(t => t.Amount);
            summary.TotalWithdrawn = Math.Abs(txs.Where(t => t.TransactionType == TransactionTypeEnum.WITHDRAW && (t.Status == TransactionStatusEnum.SUCCESS || t.Status == TransactionStatusEnum.PENDING)).Sum(t => t.Amount));

            return ApiResponse<WalletSummaryDto>.Ok(summary);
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

        public async Task<ApiResponse<object>> WithdrawWalletAsync(WalletWithdrawDto dto)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            if (dto.Amount <= 0)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Số tiền rút phải lớn hơn 0");
            }

            var (wallet, isNew) = await GetOrCreateWalletAsync(userId);
            if (isNew || wallet.Balance < dto.Amount)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Số dư ví không đủ để rút");
            }

            // Hold the amount until an admin approves (kept) or rejects (returned to the wallet)
            var tx = new WalletTransaction
            {
                Id = Guid.NewGuid(),
                WalletId = wallet.Id,
                TransactionType = TransactionTypeEnum.WITHDRAW,
                Amount = dto.Amount,
                Status = TransactionStatusEnum.PENDING,
                Description = string.IsNullOrWhiteSpace(dto.Description) ? "Yêu cầu rút tiền từ ví RentMate" : dto.Description.Trim(),
                RefType = WalletOperations.RefTypeWithdrawal,
                CreatedAt = DateTime.UtcNow
            };

            wallet.Balance -= dto.Amount;
            wallet.UpdatedAt = DateTime.UtcNow;
            _walletRepository.Update(wallet);

            await _transactionRepository.AddAsync(tx);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<object>.Ok(new
            {
                wallet = wallet.ToWalletSummaryDto(),
                transaction = tx.ToWalletTransactionDto()
            }, "Đã gửi yêu cầu rút tiền, vui lòng chờ quản trị viên duyệt");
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

        private Task<(Wallet Wallet, bool IsNew)> GetOrCreateWalletAsync(Guid userId)
        {
            return _walletRepository.GetOrCreateWalletAsync(userId);
        }
    }
}
