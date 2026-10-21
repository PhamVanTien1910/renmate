using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Finance;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Wallets;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Wallets
{
    public class AdminWalletService : IAdminWalletService
    {
        /// <summary>Withdrawals waiting longer than this are flagged overdue.</summary>
        public const int WithdrawalSlaHours = 12;
        /// <summary>Withdrawals at or above this amount get HIGH priority.</summary>
        public const decimal PriorityAmountThreshold = 3_000_000m;
        private const int MaxBatchSize = 100;

        private readonly IUnitOfWork _unitOfWork;
        private readonly IWalletRepository _walletRepository;
        private readonly IWalletTransactionRepository _transactionRepository;
        private readonly ICurrentUserService _currentUserService;

        public AdminWalletService(
            IUnitOfWork unitOfWork,
            IWalletRepository walletRepository,
            IWalletTransactionRepository transactionRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _walletRepository = walletRepository;
            _transactionRepository = transactionRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<AdminWalletItemDto>>> GetWalletsAsync(int page, int limit, string? search, decimal? minBalance, decimal? maxBalance)
        {
            EnsureAdmin();
            (page, limit) = PaginationUtil.Normalize(page, limit);

            Specification<Wallet> spec = new WalletBalanceRangeSpecification(minBalance, maxBalance);
            if (!string.IsNullOrWhiteSpace(search))
            {
                spec = spec.And(new WalletOwnerSearchSpecification(search));
            }

            var result = await _walletRepository.GetPagedWithUserAsync(spec, page, limit);
            var dtos = result.Data!.Select(w => w.ToAdminWalletItemDto()).ToList();
            return ApiResponse<List<AdminWalletItemDto>>.Ok(dtos, pagination: PaginationUtil.ToMeta(page, limit, result.Total));
        }

        public async Task<ApiResponse<AdminWalletStatsDto>> GetWalletStatsAsync()
        {
            EnsureAdmin();
            var balanceStats = await _walletRepository.GetBalanceStatsAsync();
            var aggregates = await _transactionRepository.GetAggregatesAsync();
            var pendingWithdrawals = await _transactionRepository.CountAsync(PendingWithdrawalSpec());

            var stats = new AdminWalletStatsDto
            {
                TotalWallets = balanceStats.TotalWallets,
                TotalBalance = balanceStats.TotalBalance,
                AvgBalance = Math.Round(balanceStats.AvgBalance, 2),
                MaxBalance = balanceStats.MaxBalance,
                PendingWithdrawRequests = pendingWithdrawals,
                TransactionsByType = aggregates
                    .GroupBy(a => a.Type)
                    .Select(g => new TransactionTypeStatDto { Type = g.Key, Count = g.Sum(a => a.Count), TotalAmount = g.Sum(a => a.Amount) })
                    .OrderBy(s => s.Type)
                    .ToList(),
                TransactionsByStatus = aggregates
                    .GroupBy(a => a.Status)
                    .Select(g => new TransactionStatusStatDto { Status = g.Key, Count = g.Sum(a => a.Count) })
                    .OrderBy(s => s.Status)
                    .ToList()
            };
            return ApiResponse<AdminWalletStatsDto>.Ok(stats);
        }

        public async Task<ApiResponse<AdminWalletTransactionsDto>> GetWalletTransactionsAsync(Guid walletId, int page, int limit, string? type, string? status)
        {
            EnsureAdmin();
            var wallet = await _walletRepository.GetWithUserAsync(walletId)
                ?? throw new NotFoundExceptions("Không tìm thấy ví");

            (page, limit) = PaginationUtil.Normalize(page, limit);
            Specification<WalletTransaction> spec = new WalletTransactionByWalletSpecification(walletId);
            if (Enum.TryParse<TransactionTypeEnum>(type, true, out var txType))
            {
                spec = spec.And(new WalletTransactionTypeSpecification(txType));
            }
            if (Enum.TryParse<TransactionStatusEnum>(status, true, out var txStatus))
            {
                spec = spec.And(new WalletTransactionStatusSpecification(txStatus));
            }

            var total = await _transactionRepository.CountAsync(spec);
            var items = await _transactionRepository.ToListAsync(
                spec,
                orderBy: q => q.OrderByDescending(t => t.CreatedAt),
                page: page,
                size: limit);

            var data = new AdminWalletTransactionsDto
            {
                Wallet = wallet.ToAdminWalletRefDto(),
                Transactions = items.Select(t => t.ToAdminWalletTransactionDto()).ToList()
            };
            return ApiResponse<AdminWalletTransactionsDto>.Ok(data, pagination: PaginationUtil.ToMeta(page, limit, total));
        }

        public async Task<ApiResponseWithSummary<List<PendingWithdrawalItemDto>, PendingWithdrawalSummaryDto>> GetPendingWithdrawalsAsync(PendingWithdrawalQuery query)
        {
            EnsureAdmin();
            var (page, limit) = PaginationUtil.Normalize(query.Page, query.Limit);
            var now = DateTime.UtcNow;

            var spec = PendingWithdrawalSpec()
                .And(new WalletTransactionAmountRangeSpecification(query.MinAmount, query.MaxAmount))
                .And(new WalletTransactionCreatedRangeSpecification(FinanceTime.ToUtc(query.CreatedAfter), FinanceTime.ToUtc(query.CreatedBefore)));
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                spec = spec.And(new WalletTransactionOwnerSearchSpecification(query.Search));
            }

            var ascending = string.Equals(query.Order, "asc", StringComparison.OrdinalIgnoreCase);
            Func<IQueryable<WalletTransaction>, IOrderedQueryable<WalletTransaction>> orderBy =
                string.Equals(query.SortBy, "amount", StringComparison.OrdinalIgnoreCase)
                    ? (ascending ? q => q.OrderBy(t => t.Amount).ThenBy(t => t.CreatedAt) : q => q.OrderByDescending(t => t.Amount).ThenBy(t => t.CreatedAt))
                    : (ascending ? q => q.OrderBy(t => t.CreatedAt) : q => q.OrderByDescending(t => t.CreatedAt));

            var result = await _transactionRepository.GetPagedWithWalletUserAsync(spec, orderBy, page, limit);
            var items = result.Data!
                .Select(t => t.ToPendingWithdrawalItemDto(now, WithdrawalSlaHours, PriorityAmountThreshold))
                .ToList();

            // Summary covers the whole pending queue, independent of the list filters
            var allPending = await _transactionRepository.ToListAsync(PendingWithdrawalSpec());
            var waits = allPending.Select(t => FinanceDtoMapper.WaitingHours(t.CreatedAt, now)).ToList();
            var summary = new PendingWithdrawalSummaryDto
            {
                PendingCount = allPending.Count,
                PendingAmount = allPending.Sum(t => t.Amount),
                AvgWaitingHours = waits.Count == 0 ? 0 : Math.Round(waits.Average(), 1),
                OverdueCount = waits.Count(h => h >= WithdrawalSlaHours),
                SlaHours = WithdrawalSlaHours,
                PriorityAmountThreshold = PriorityAmountThreshold
            };

            return ApiResponseWithSummary<List<PendingWithdrawalItemDto>, PendingWithdrawalSummaryDto>.Create(
                items, summary, PaginationUtil.ToMeta(page, limit, result.Total));
        }

        public async Task<ApiResponse<AdminWalletTransactionDto>> ApproveWithdrawalAsync(Guid transactionId)
        {
            EnsureAdmin();
            var tx = await ApproveCoreAsync(transactionId);
            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<AdminWalletTransactionDto>.Ok(tx.ToAdminWalletTransactionDto(), "Đã duyệt yêu cầu rút tiền");
        }

        public async Task<ApiResponse<AdminWalletTransactionDto>> RejectWithdrawalAsync(Guid transactionId, string? reason)
        {
            EnsureAdmin();
            var tx = await RejectCoreAsync(transactionId, reason);
            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<AdminWalletTransactionDto>.Ok(tx.ToAdminWalletTransactionDto(), "Đã từ chối yêu cầu rút tiền và hoàn tiền vào ví");
        }

        public async Task<ApiResponse<BatchWithdrawalResultDto>> BatchApproveWithdrawalsAsync(BatchWithdrawalDto dto)
        {
            EnsureAdmin();
            var ids = ValidateBatch(dto);
            var result = new BatchWithdrawalResultDto { Approved = new List<BatchWithdrawalActionItemDto>() };

            foreach (var id in ids)
            {
                try
                {
                    var tx = await ApproveCoreAsync(id);
                    result.Approved.Add(tx.ToBatchActionItemDto());
                }
                catch (CustomExceptions ex)
                {
                    result.Failed.Add(new BatchWithdrawalFailureDto { TransactionId = id, Message = ex.Message });
                }
            }

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<BatchWithdrawalResultDto>.Ok(result,
                $"Đã duyệt {result.Approved.Count}/{ids.Count} yêu cầu rút tiền");
        }

        public async Task<ApiResponse<BatchWithdrawalResultDto>> BatchRejectWithdrawalsAsync(BatchWithdrawalDto dto)
        {
            EnsureAdmin();
            var ids = ValidateBatch(dto);
            var result = new BatchWithdrawalResultDto { Rejected = new List<BatchWithdrawalActionItemDto>() };

            foreach (var id in ids)
            {
                try
                {
                    var tx = await RejectCoreAsync(id, dto.Reason);
                    result.Rejected.Add(tx.ToBatchActionItemDto());
                }
                catch (CustomExceptions ex)
                {
                    result.Failed.Add(new BatchWithdrawalFailureDto { TransactionId = id, Message = ex.Message });
                }
            }

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<BatchWithdrawalResultDto>.Ok(result,
                $"Đã từ chối {result.Rejected.Count}/{ids.Count} yêu cầu rút tiền");
        }

        // The amount was already held when the user requested the withdrawal; approving just settles it
        private async Task<WalletTransaction> ApproveCoreAsync(Guid transactionId)
        {
            var tx = await LoadPendingWithdrawalAsync(transactionId);
            tx.Status = TransactionStatusEnum.SUCCESS;
            return tx;
        }

        // Rejecting returns the held amount to the wallet
        private async Task<WalletTransaction> RejectCoreAsync(Guid transactionId, string? reason)
        {
            var tx = await LoadPendingWithdrawalAsync(transactionId);
            var wallet = await _walletRepository.GetByIdAsync(tx.WalletId)
                ?? throw new NotFoundExceptions("Không tìm thấy ví của giao dịch");

            wallet.Balance += tx.Amount;
            wallet.UpdatedAt = DateTime.UtcNow;
            tx.Status = TransactionStatusEnum.FAILED;
            tx.Description = AppendNote(tx.Description, "Từ chối", reason);
            return tx;
        }

        // Tracked load: changes are saved by the caller
        private async Task<WalletTransaction> LoadPendingWithdrawalAsync(Guid transactionId)
        {
            var tx = await _transactionRepository.GetByIdAsync(transactionId)
                ?? throw new NotFoundExceptions("Không tìm thấy giao dịch rút tiền");
            if (tx.TransactionType != TransactionTypeEnum.WITHDRAW)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Giao dịch không phải yêu cầu rút tiền");
            }
            if (tx.Status != TransactionStatusEnum.PENDING)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, $"Yêu cầu rút tiền đã được xử lý ({tx.Status})");
            }
            return tx;
        }

        private static List<Guid> ValidateBatch(BatchWithdrawalDto dto)
        {
            var ids = dto.AllIds();
            if (ids.Count == 0)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Vui lòng chọn ít nhất một yêu cầu rút tiền");
            }
            if (ids.Count > MaxBatchSize)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, $"Chỉ xử lý tối đa {MaxBatchSize} yêu cầu mỗi lần");
            }
            return ids;
        }

        internal static string AppendNote(string? description, string label, string? note)
        {
            var text = string.IsNullOrWhiteSpace(note) ? label : $"{label}: {note.Trim()}";
            var result = string.IsNullOrWhiteSpace(description) ? text : $"{description} | {text}";
            return result;
        }

        private static Specification<WalletTransaction> PendingWithdrawalSpec()
        {
            return new WalletTransactionTypeSpecification(TransactionTypeEnum.WITHDRAW)
                .And(new WalletTransactionStatusSpecification(TransactionStatusEnum.PENDING));
        }

        private void EnsureAdmin()
        {
            _currentUserService.EnsureRole(UserRoleEnum.ADMIN);
        }
    }
}
