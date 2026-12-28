using RentMate.Application.Dtos;
using RentMate.Application.Exceptions;
using RentMate.Application.Mapper;
using RentMate.Application.Repositories;
using RentMate.Application.Services.CurrentUser;
using RentMate.Application.Utils;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Domain.Specifications;
using RentMate.Domain.Specifications.Finance;
using RentMate.Domain.Specifications.Wallets;
using Microsoft.AspNetCore.Http;
using System.Linq.Expressions;

namespace RentMate.Application.Services.Finance
{
    public class AdminFinanceService : IAdminFinanceService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IPaymentOrderRepository _paymentOrderRepository;
        private readonly IPlatformLedgerEntryRepository _platformLedgerEntryRepository;
        private readonly IPreorderRepository _preorderRepository;
        private readonly IWalletRepository _walletRepository;
        private readonly IWalletTransactionRepository _transactionRepository;
        private readonly ICurrentUserService _currentUserService;

        public AdminFinanceService(
            IUnitOfWork unitOfWork,
            IPaymentOrderRepository paymentOrderRepository,
            IPlatformLedgerEntryRepository platformLedgerEntryRepository,
            IPreorderRepository preorderRepository,
            IWalletRepository walletRepository,
            IWalletTransactionRepository transactionRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _paymentOrderRepository = paymentOrderRepository;
            _platformLedgerEntryRepository = platformLedgerEntryRepository;
            _preorderRepository = preorderRepository;
            _walletRepository = walletRepository;
            _transactionRepository = transactionRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<FinanceSummaryDto>> GetFinanceSummaryAsync(DateTime? from, DateTime? to)
        {
            EnsureAdmin();
            var (start, end) = FinanceTime.ResolveRange(from, to);

            var rangeSpec = new PaymentOrderCreatedRangeSpecification(start, end);
            var aggregates = await _paymentOrderRepository.GetAggregatesAsync(rangeSpec);
            var allPending = await _paymentOrderRepository.GetAggregatesAsync(new PaymentOrderStatusSpecification(TransactionStatusEnum.PENDING));
            var ledgerTotals = await _platformLedgerEntryRepository.GetTotalsAsync(new PlatformLedgerCreatedRangeSpecification(start, end));

            var successStatus = TransactionStatusEnum.SUCCESS.ToString();

            var preorderSuccess = aggregates.Where(a => a.Type == PaymentPurposeEnum.PREORDER_DEPOSIT.ToString() && a.Status == successStatus).ToList();
            var walletTopupSuccess = aggregates.Where(a => a.Type == PaymentPurposeEnum.WALLET_TOPUP.ToString() && a.Status == successStatus).ToList();
            var vipSuccess = aggregates.Where(a => a.Type == PaymentPurposeEnum.VIP_PURCHASE.ToString() && a.Status == successStatus).ToList();

            var pendingCount = allPending.Sum(a => a.Count);
            var pendingAmount = allPending.Sum(a => a.Amount);

            var byStatus = new Dictionary<string, CountAmountDto>();
            foreach (var g in aggregates.GroupBy(a => a.Status))
            {
                byStatus[g.Key] = new CountAmountDto
                {
                    Count = g.Sum(x => x.Count),
                    Amount = g.Sum(x => x.Amount)
                };
            }

            var refundOrders = await _paymentOrderRepository.ToListAsync(
                new PaymentOrderRefundStatusSpecification("SUCCESS").And(rangeSpec));
            var refundCount = refundOrders.Count;
            var refundAmount = refundOrders.Sum(o => o.RefundAmount ?? 0m);

            var dto = new FinanceSummaryDto
            {
                Range = new FinanceRangeDto { From = start, To = end },
                Kpis = new FinanceKpisDto
                {
                    PreorderDeposits = new SuccessCountAmountDto
                    {
                        SuccessCount = preorderSuccess.Sum(x => x.Count),
                        SuccessAmount = preorderSuccess.Sum(x => x.Amount)
                    },
                    WalletTopups = new SuccessCountAmountDto
                    {
                        SuccessCount = walletTopupSuccess.Sum(x => x.Count),
                        SuccessAmount = walletTopupSuccess.Sum(x => x.Amount)
                    },
                    VipPurchases = new SuccessCountAmountDto
                    {
                        SuccessCount = vipSuccess.Sum(x => x.Count),
                        SuccessAmount = vipSuccess.Sum(x => x.Amount)
                    },
                    Refunds = new CompletedCountAmountDto
                    {
                        CompletedCount = refundCount,
                        CompletedAmount = refundAmount
                    },
                    PlatformFees = new LedgerTotalsDto
                    {
                        Entries = ledgerTotals.Count,
                        Amount = ledgerTotals.Amount
                    },
                    PendingPaymentOrders = pendingCount,
                    PendingPaymentAmount = pendingAmount,
                    PaymentOrdersByStatus = byStatus
                }
            };

            return ApiResponse<FinanceSummaryDto>.Ok(dto);
        }

        public async Task<ApiResponse<PendingOrdersDataDto>> GetPendingPaymentOrdersAsync(PendingOrdersQuery query)
        {
            EnsureAdmin();
            var now = DateTime.UtcNow;
            var (page, limit) = PaginationUtil.Normalize(query.Page, query.Limit);

            var purpose = (query.Purpose ?? "ALL").Trim().ToUpperInvariant();
            var search = query.Search?.Trim();
            var createdAfter = FinanceTime.ToUtc(query.CreatedAfter);
            var createdBefore = FinanceTime.ToExclusiveEnd(query.CreatedBefore);

            var allPendingItems = new List<PendingOrderItemDto>();

            // 1. Payment orders
            if (purpose == "ALL" || purpose == "PREORDER_DEPOSIT" || purpose == "WALLET_TOPUP" || purpose == "VIP_PURCHASE")
            {
                Specification<PaymentOrder> spec = new PaymentOrderStatusSpecification(TransactionStatusEnum.PENDING);
                if (purpose != "ALL" && Enum.TryParse<PaymentPurposeEnum>(purpose, true, out var parsedPurpose))
                {
                    spec = spec.And(new PaymentOrderPurposeSpecification(parsedPurpose));
                }
                if (createdAfter != null || createdBefore != null)
                {
                    spec = spec.And(new PaymentOrderCreatedRangeSpecification(createdAfter, createdBefore));
                }
                if (!string.IsNullOrWhiteSpace(search))
                {
                    spec = spec.And(new PaymentOrderSearchSpecification(search));
                }

                var orders = await _paymentOrderRepository.ListWithUserAsync(spec, 500);
                allPendingItems.AddRange(orders.Select(o => o.ToPendingOrderItemDto(now)));
            }

            // 2. Wallet transactions (Withdrawal queue)
            if (purpose == "ALL" || purpose == "WITHDRAWAL")
            {
                Specification<WalletTransaction> txSpec = new WalletTransactionStatusSpecification(TransactionStatusEnum.PENDING)
                    .And(new WalletTransactionTypeSpecification(TransactionTypeEnum.WITHDRAW));

                if (createdAfter != null || createdBefore != null)
                {
                    txSpec = txSpec.And(new WalletTransactionCreatedRangeSpecification(createdAfter, createdBefore));
                }
                if (!string.IsNullOrWhiteSpace(search))
                {
                    txSpec = txSpec.And(new WalletTransactionOwnerSearchSpecification(search));
                }

                var txs = await _transactionRepository.ListWithWalletUserAsync(txSpec, 500);
                allPendingItems.AddRange(txs.Select(t => t.ToPendingOrderItemDto(now)));
            }

            // Summary calculations
            var byPurpose = allPendingItems
                .GroupBy(i => i.Purpose)
                .ToDictionary(g => g.Key, g => new CountAmountDto
                {
                    Count = g.Count(),
                    Amount = g.Sum(x => x.Amount)
                });

            var byAging = allPendingItems
                .GroupBy(i => i.AgingBucket)
                .ToDictionary(g => g.Key, g => g.Count());

            var summary = new PendingOrdersSummaryDto
            {
                Total = allPendingItems.Count,
                TotalAmount = allPendingItems.Sum(i => i.Amount),
                ByPurpose = byPurpose,
                ByAgingBucket = byAging
            };

            // Sorting
            IEnumerable<PendingOrderItemDto> sorted = allPendingItems;
            var isAsc = string.Equals(query.Order, "asc", StringComparison.OrdinalIgnoreCase);
            if (string.Equals(query.SortBy, "amount", StringComparison.OrdinalIgnoreCase))
            {
                sorted = isAsc ? sorted.OrderBy(i => i.Amount) : sorted.OrderByDescending(i => i.Amount);
            }
            else
            {
                sorted = isAsc ? sorted.OrderBy(i => i.CreatedAt) : sorted.OrderByDescending(i => i.CreatedAt);
            }

            var pagedItems = sorted.Skip((page - 1) * limit).Take(limit).ToList();

            var data = new PendingOrdersDataDto
            {
                Filters = new PendingOrdersFiltersDto
                {
                    Purpose = purpose,
                    Search = search,
                    SortBy = query.SortBy ?? "createdAt",
                    Order = query.Order ?? "desc",
                    CreatedAfter = query.CreatedAfter,
                    CreatedBefore = query.CreatedBefore
                },
                Summary = summary,
                Items = pagedItems
            };

            return ApiResponse<PendingOrdersDataDto>.Ok(data, pagination: PaginationUtil.ToMeta(page, limit, allPendingItems.Count));
        }

        public async Task<ApiResponse<object?>> CancelPendingPaymentOrderAsync(string source, Guid itemId, CancelPendingOrderDto dto)
        {
            EnsureAdmin();
            var src = (source ?? "").Trim().ToUpperInvariant();
            var reason = dto?.Reason?.Trim();
            if (string.IsNullOrWhiteSpace(reason))
            {
                reason = "Admin hủy đơn chờ xử lý";
            }

            if (src == "PAYMENT_ORDER")
            {
                var order = await _paymentOrderRepository.GetByIdAsync(itemId)
                    ?? throw new NotFoundExceptions("Không tìm thấy đơn thanh toán");

                if (order.Status != TransactionStatusEnum.PENDING)
                {
                    throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Chỉ có thể hủy đơn hàng đang ở trạng thái PENDING");
                }

                order.Status = TransactionStatusEnum.CANCELLED;
                order.UpdatedAt = DateTime.UtcNow;
                _paymentOrderRepository.Update(order);

                if (order.Purpose == PaymentPurposeEnum.PREORDER_DEPOSIT && order.RefId.HasValue)
                {
                    var preorder = await _preorderRepository.GetByIdAsync(order.RefId.Value);
                    if (preorder != null && preorder.PaymentStatus == PreorderPaymentEnum.UNPAID && preorder.Status == PreorderStatusEnum.PENDING)
                    {
                        preorder.Status = PreorderStatusEnum.CANCELLED;
                        preorder.CancelReason = reason;
                        preorder.UpdatedAt = DateTime.UtcNow;
                        _preorderRepository.Update(preorder);
                    }
                }
            }
            else if (src == "WALLET_TRANSACTION")
            {
                var tx = await _transactionRepository.GetByIdAsync(itemId)
                    ?? throw new NotFoundExceptions("Không tìm thấy giao dịch");

                if (tx.Status != TransactionStatusEnum.PENDING)
                {
                    throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Chỉ có thể hủy giao dịch đang ở trạng thái PENDING");
                }

                tx.Status = TransactionStatusEnum.FAILED;
                tx.Description = string.IsNullOrWhiteSpace(tx.Description) ? reason : $"{tx.Description} (Hủy: {reason})";
                _transactionRepository.Update(tx);

                if (tx.TransactionType == TransactionTypeEnum.WITHDRAW)
                {
                    var wallet = await _walletRepository.GetByIdAsync(tx.WalletId);
                    if (wallet != null)
                    {
                        wallet.Balance += tx.Amount;
                        wallet.UpdatedAt = DateTime.UtcNow;
                        _walletRepository.Update(wallet);
                    }
                }
            }
            else
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, $"Nguồn đơn không hợp lệ: {source}");
            }

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<object?>.Ok(null, "Đã hủy đơn pending thành công");
        }

        public async Task<ApiResponse<ReconciliationDataDto>> GetFinanceReconciliationAsync(DateTime? from, DateTime? to, int page, int limit)
        {
            EnsureAdmin();
            var (start, end) = FinanceTime.ResolveRange(from, to);
            (page, limit) = PaginationUtil.Normalize(page, limit);

            var mismatches = new List<ReconciliationItemDto>();

            // 1. Preorders created in range awaiting payment > 24 hours
            var cutoff = DateTime.UtcNow.AddHours(-24);
            var expiredPreorders = await _preorderRepository.ToListAsync(
                new PreorderCreatedRangeSpecification(start, end)
                    .And(new PreorderAwaitingPaymentSpecification()));

            foreach (var p in expiredPreorders.Where(p => p.CreatedAt < cutoff))
            {
                mismatches.Add(new ReconciliationItemDto
                {
                    Type = "PREORDER_AWAITING_PAYMENT_EXPIRED",
                    Preorder = p.ToReconciliationPreorderDto()
                });
            }

            // 2. Pending payment orders created in range > 24h ago
            var pendingOrders = await _paymentOrderRepository.ToListAsync(
                new PaymentOrderCreatedRangeSpecification(start, end)
                    .And(new PaymentOrderStatusSpecification(TransactionStatusEnum.PENDING)));

            foreach (var o in pendingOrders.Where(o => o.CreatedAt < cutoff))
            {
                mismatches.Add(new ReconciliationItemDto
                {
                    Type = "PAYMENT_ORDER_PENDING_EXPIRED",
                    Order = o.ToReconciliationOrderDto()
                });
            }

            // 3. Paid preorders without recorded platform fee
            var confirmedPreorders = await _preorderRepository.ToListAsync(
                new PreorderCreatedRangeSpecification(start, end)
                    .And(new PreorderConfirmedPaidSpecification()));

            foreach (var p in confirmedPreorders.Where(p => p.PlatformFeeAmount == 0 && p.CommissionRateBps > 0))
            {
                mismatches.Add(new ReconciliationItemDto
                {
                    Type = "PREORDER_PAID_NO_COMMISSION",
                    Preorder = p.ToReconciliationPreorderDto()
                });
            }

            var byType = mismatches.GroupBy(m => m.Type).ToDictionary(g => g.Key, g => g.Count());
            var paged = mismatches.Skip((page - 1) * limit).Take(limit).ToList();

            var data = new ReconciliationDataDto
            {
                Range = new FinanceRangeDto { From = start, To = end },
                Summary = new ReconciliationSummaryDto
                {
                    Total = mismatches.Count,
                    ByType = byType
                },
                Mismatches = paged
            };

            return ApiResponse<ReconciliationDataDto>.Ok(data, pagination: PaginationUtil.ToMeta(page, limit, mismatches.Count));
        }

        public async Task<ApiResponse<ReconciliationRunResultDto>> RunReconciliationAsync(RunReconciliationDto dto)
        {
            EnsureAdmin();
            var batchSize = Math.Clamp(dto?.BatchSize ?? 100, 1, 500);
            var now = DateTime.UtcNow;
            var cutoff = now.AddHours(-24);

            var actions = new Dictionary<string, int>();
            int scanned = 0;
            int fixedCount = 0;
            int skipped = 0;
            int errors = 0;

            // 1. Expire outdated preorders awaiting payment
            try
            {
                var pendingPreorders = await _preorderRepository.ToListAsync(new PreorderAwaitingPaymentSpecification());
                var expiredPreorders = pendingPreorders.Where(p => p.CreatedAt < cutoff).Take(batchSize).ToList();
                scanned += expiredPreorders.Count;

                foreach (var p in expiredPreorders)
                {
                    p.Status = PreorderStatusEnum.EXPIRED;
                    p.CancelReason = "Hết hạn thanh toán (hệ thống đối soát tự động)";
                    p.UpdatedAt = now;
                    _preorderRepository.Update(p);
                    fixedCount++;
                    actions["PREORDER_EXPIRED"] = actions.GetValueOrDefault("PREORDER_EXPIRED") + 1;
                }
            }
            catch
            {
                errors++;
            }

            // 2. Expire outdated pending payment orders
            try
            {
                var remainingBatch = Math.Max(0, batchSize - fixedCount);
                if (remainingBatch > 0)
                {
                    var pendingOrders = await _paymentOrderRepository.ToListAsync(new PaymentOrderStatusSpecification(TransactionStatusEnum.PENDING));
                    var expiredOrders = pendingOrders.Where(o => o.CreatedAt < cutoff).Take(remainingBatch).ToList();
                    scanned += expiredOrders.Count;

                    foreach (var o in expiredOrders)
                    {
                        o.Status = TransactionStatusEnum.CANCELLED;
                        o.UpdatedAt = now;
                        _paymentOrderRepository.Update(o);
                        fixedCount++;
                        actions["PAYMENT_ORDER_EXPIRED"] = actions.GetValueOrDefault("PAYMENT_ORDER_EXPIRED") + 1;
                    }
                }
            }
            catch
            {
                errors++;
            }

            await _unitOfWork.SaveChangesAsync();

            var result = new ReconciliationRunResultDto
            {
                BatchSize = batchSize,
                Summary = new ReconciliationRunSummaryDto
                {
                    Scanned = scanned,
                    Fixed = fixedCount,
                    Skipped = skipped,
                    Errors = errors
                },
                Actions = actions
            };

            return ApiResponse<ReconciliationRunResultDto>.Ok(result, "Chạy đối soát tài chính hoàn tất");
        }

        public async Task<ApiResponse<PlatformLedgerDataDto>> GetPlatformLedgerAsync(
            DateTime? from,
            DateTime? to,
            string? entryType,
            int page,
            int limit)
        {
            EnsureAdmin();
            (page, limit) = PaginationUtil.Normalize(page, limit);

            var fromUtc = FinanceTime.ToUtc(from);
            var toUtc = FinanceTime.ToExclusiveEnd(to);

            Specification<PlatformLedgerEntry> spec = new PlatformLedgerCreatedRangeSpecification(fromUtc, toUtc);
            if (!string.IsNullOrWhiteSpace(entryType) && !entryType.Equals("ALL", StringComparison.OrdinalIgnoreCase))
            {
                spec = spec.And(new PlatformLedgerEntryTypeSpecification(entryType));
            }

            var totals = await _platformLedgerEntryRepository.GetTotalsAsync(spec);
            var entries = await _platformLedgerEntryRepository.ToListAsync(
                spec,
                includes: new List<Expression<Func<PlatformLedgerEntry, object>>> { e => e.Creator! },
                orderBy: q => q.OrderByDescending(e => e.CreatedAt),
                page: page,
                size: limit);

            var preorderIds = entries
                .Where(e => e.RefType == "PREORDER")
                .Select(e => e.RefId)
                .Distinct()
                .ToList();

            var preordersById = new Dictionary<Guid, Preorder>();
            if (preorderIds.Count > 0)
            {
                var preorders = await _preorderRepository.ToListAsync(
                    new PreorderByIdsSpecification(preorderIds),
                    includes: new List<Expression<Func<Preorder, object>>> { p => p.Room });
                preordersById = preorders.ToDictionary(p => p.Id);
            }

            // Aggregate deposit & payout volume across all entries matching the current filter.
            var allPreorderIds = (await _platformLedgerEntryRepository.ToListAsync(spec))
                .Where(e => e.RefType == "PREORDER")
                .Select(e => e.RefId)
                .Distinct()
                .ToList();
            decimal totalDepositVolume = 0m;
            decimal totalLandlordPayout = 0m;
            if (allPreorderIds.Count > 0)
            {
                var allPreorders = await _preorderRepository.ToListAsync(new PreorderByIdsSpecification(allPreorderIds));
                totalDepositVolume = allPreorders.Sum(p => p.DepositAmount);
                totalLandlordPayout = allPreorders.Sum(p => p.LandlordPayoutAmount);
            }

            var items = entries.Select(e =>
            {
                preordersById.TryGetValue(e.RefId, out var preorder);
                return new PlatformLedgerItemDto
                {
                    Id = e.Id,
                    EntryType = e.EntryType,
                    Amount = e.Amount,
                    RefType = e.RefType,
                    RefId = e.RefId,
                    CreatedBy = e.CreatedBy,
                    CreatorName = e.Creator?.FullName,
                    CreatorEmail = e.Creator?.Email,
                    RoomTitle = preorder?.Room?.RoomName ?? preorder?.Room?.Title,
                    DepositAmount = preorder?.DepositAmount,
                    LandlordPayoutAmount = preorder?.LandlordPayoutAmount,
                    CreatedAt = e.CreatedAt
                };
            }).ToList();

            var data = new PlatformLedgerDataDto
            {
                Totals = new LedgerTotalsDto
                {
                    Entries = totals.Count,
                    Amount = totals.Amount
                },
                TotalDepositVolume = totalDepositVolume,
                TotalLandlordPayout = totalLandlordPayout,
                Items = items
            };

            return ApiResponse<PlatformLedgerDataDto>.Ok(data, pagination: PaginationUtil.ToMeta(page, limit, totals.Count));
        }

        private void EnsureAdmin()
        {
            _currentUserService.EnsureRole(UserRoleEnum.ADMIN);
        }
    }
}
