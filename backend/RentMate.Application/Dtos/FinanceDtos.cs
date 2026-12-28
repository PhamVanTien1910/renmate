using System.Text.Json.Serialization;

namespace RentMate.Application.Dtos
{
    // ApiResponse with an extra top-level "summary" block (read by admin list pages).
    public class ApiResponseWithSummary<T, TSummary> : ApiResponse<T>
    {
        public TSummary? Summary { get; set; }

        public static ApiResponseWithSummary<T, TSummary> Create(T data, TSummary summary, PaginationMeta? pagination = null, string message = "Thành công")
        {
            return new ApiResponseWithSummary<T, TSummary>
            {
                Success = true,
                Message = message,
                Data = data,
                Summary = summary,
                Pagination = pagination
            };
        }
    }

    // ==================== Repository aggregates ====================

    // Grouped count/sum row (Type = transaction type or payment purpose).
    public class FinanceAggregateRow
    {
        public string Type { get; set; } = "";
        public string Status { get; set; } = "";
        public int Count { get; set; }
        public decimal Amount { get; set; }
    }

    public class WalletBalanceStats
    {
        public int TotalWallets { get; set; }
        public decimal TotalBalance { get; set; }
        public decimal AvgBalance { get; set; }
        public decimal MaxBalance { get; set; }
    }

    public class CountAmountDto
    {
        public int Count { get; set; }
        public decimal Amount { get; set; }
    }

    // ==================== Wallet (user) ====================

    public class WalletWithdrawDto
    {
        public decimal Amount { get; set; }
        public string? Description { get; set; }
    }

    // ==================== Wallet (admin) ====================

    public class RejectWithdrawalDto
    {
        public string? Reason { get; set; }
    }

    public class BatchWithdrawalDto
    {
        public List<Guid>? TransactionIds { get; set; }
        // Alias of TransactionIds.
        public List<Guid>? Ids { get; set; }
        public string? Reason { get; set; }

        public List<Guid> AllIds() => (TransactionIds ?? new List<Guid>()).Concat(Ids ?? new List<Guid>()).Distinct().ToList();
    }

    public class PendingWithdrawalQuery
    {
        public int Page { get; set; } = 1;
        public int Limit { get; set; } = 20;
        public string? Search { get; set; }
        public string? SortBy { get; set; }
        public string? Order { get; set; }
        public decimal? MinAmount { get; set; }
        public decimal? MaxAmount { get; set; }
        public DateTime? CreatedAfter { get; set; }
        public DateTime? CreatedBefore { get; set; }
    }

    public class AdminWalletUserDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = "";
        public string Email { get; set; } = "";
        public string? Phone { get; set; }
        public string? AvatarUrl { get; set; }
        public string Role { get; set; } = "";
        public string Status { get; set; } = "";
    }

    public class AdminWalletItemDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public string Balance { get; set; } = "0";
        public DateTime CreatedAt { get; set; }
        public AdminWalletUserDto? User { get; set; }
    }

    public class AdminWalletRefDto
    {
        public Guid Id { get; set; }
        public string Balance { get; set; } = "0";
        public AdminWalletUserDto? User { get; set; }
    }

    public class TransactionTypeStatDto
    {
        public string Type { get; set; } = "";
        public int Count { get; set; }
        public decimal TotalAmount { get; set; }
    }

    public class TransactionStatusStatDto
    {
        public string Status { get; set; } = "";
        public int Count { get; set; }
    }

    public class AdminWalletStatsDto
    {
        public int TotalWallets { get; set; }
        public decimal TotalBalance { get; set; }
        public decimal AvgBalance { get; set; }
        public decimal MaxBalance { get; set; }
        public int PendingWithdrawRequests { get; set; }
        public List<TransactionTypeStatDto> TransactionsByType { get; set; } = new();
        public List<TransactionStatusStatDto> TransactionsByStatus { get; set; } = new();
    }

    public class AdminWalletTransactionDto
    {
        public Guid Id { get; set; }
        public Guid WalletId { get; set; }
        [JsonPropertyName("transaction_type")]
        public string TransactionType { get; set; } = "";
        public string Status { get; set; } = "";
        public string Amount { get; set; } = "0";
        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
        public string? PayosOrderCode { get; set; }
        public DateTime? PaidAt { get; set; }
        public string? RefType { get; set; }
        public Guid? RefId { get; set; }
    }

    public class AdminWalletTransactionsDto
    {
        public AdminWalletRefDto Wallet { get; set; } = null!;
        public List<AdminWalletTransactionDto> Transactions { get; set; } = new();
    }

    public class PendingWithdrawalItemDto
    {
        public Guid Id { get; set; }
        public Guid WalletId { get; set; }
        public string Amount { get; set; } = "0";
        public string Status { get; set; } = "PENDING";
        [JsonPropertyName("transaction_type")]
        public string TransactionType { get; set; } = "WITHDRAW";
        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
        public double WaitingHours { get; set; }
        public string Priority { get; set; } = "NORMAL";
        public bool IsOverdue { get; set; }
        public AdminWalletRefDto Wallet { get; set; } = null!;
        public AdminWalletUserDto? User { get; set; }
    }

    public class PendingWithdrawalSummaryDto
    {
        public int PendingCount { get; set; }
        public decimal PendingAmount { get; set; }
        public double AvgWaitingHours { get; set; }
        public int OverdueCount { get; set; }
        public int SlaHours { get; set; }
        public decimal PriorityAmountThreshold { get; set; }
    }

    public class BatchWithdrawalActionItemDto
    {
        public Guid TransactionId { get; set; }
        public Guid? WalletId { get; set; }
        public string? Amount { get; set; }
    }

    public class BatchWithdrawalFailureDto
    {
        public Guid TransactionId { get; set; }
        public string Message { get; set; } = "";
    }

    public class BatchWithdrawalResultDto
    {
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public List<BatchWithdrawalActionItemDto>? Approved { get; set; }
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public List<BatchWithdrawalActionItemDto>? Rejected { get; set; }
        public List<BatchWithdrawalFailureDto> Failed { get; set; } = new();
    }

    // ==================== VIP ====================

    public class VipPackageDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = "";
        public string? Description { get; set; }
        public int DurationDays { get; set; }
        public decimal Price { get; set; }
        public string TargetRole { get; set; } = "";
        public bool IsActive { get; set; }
        public DateTime? CreatedAt { get; set; }
    }

    public class CreateVipPackageDto
    {
        public string? Name { get; set; }
        public int DurationDays { get; set; }
        public decimal Price { get; set; }
        public string? Description { get; set; }
        public string? TargetRole { get; set; }
        public bool? IsActive { get; set; }
    }

    public class UpdateVipPackageDto
    {
        public string? Name { get; set; }
        public int? DurationDays { get; set; }
        public decimal? Price { get; set; }
        public string? Description { get; set; }
        public string? TargetRole { get; set; }
        public bool? IsActive { get; set; }
    }

    public class VipPurchaseRequestDto
    {
        public Guid PackageId { get; set; }
    }

    public class VipPurchaseResultDto
    {
        public Guid OrderId { get; set; }
        public string OrderCode { get; set; } = "";
        public decimal Amount { get; set; }
        public VipPackageDto Package { get; set; } = null!;
        public PaymentLinkDataDto Payment { get; set; } = null!;
    }

    public class VipVerifyResultDto
    {
        public bool Confirmed { get; set; }
        public bool AlreadyConfirmed { get; set; }
        public bool Activated { get; set; }
        public string OrderCode { get; set; } = "";
        public string Status { get; set; } = "";
        public DateTime? VipExpiresAt { get; set; }
        public string PayosStatus { get; set; } = "PENDING";
    }

    public class VipPurchaseHistoryDto
    {
        public Guid Id { get; set; }
        public string PackageName { get; set; } = "";
        public int DurationDays { get; set; }
        public string? TargetRole { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public decimal PricePaid { get; set; }
        public DateTime? CreatedAt { get; set; }
    }

    public class VipStatusDto
    {
        public bool IsVip { get; set; }
        public DateTime? VipExpiresAt { get; set; }
        public int DaysRemaining { get; set; }
        public List<VipPurchaseHistoryDto> Purchases { get; set; } = new();
    }

    public class RefundVipPurchaseDto
    {
        public string? ReasonCode { get; set; }
        public string? Reason { get; set; }
        public decimal? Amount { get; set; }
        public bool? RevokeVip { get; set; }
    }

    public class VipRefundInfoDto
    {
        public string Status { get; set; } = "NOT_REQUESTED";
        public decimal? Amount { get; set; }
        public string? Reason { get; set; }
        public DateTime? RequestedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        public Guid? RequestedBy { get; set; }
        public string? RefundTxnRef { get; set; }
        public string? RefundTransactionNo { get; set; }
    }

    public class AdminVipUserDto
    {
        public Guid Id { get; set; }
        public string FullName { get; set; } = "";
        public string Email { get; set; } = "";
        public string? Phone { get; set; }
        public string Role { get; set; } = "";
        public bool IsVip { get; set; }
        public DateTime? VipExpiresAt { get; set; }
    }

    public class AdminVipPurchaseDto
    {
        public Guid Id { get; set; }
        public string OrderCode { get; set; } = "";
        public Guid UserId { get; set; }
        public decimal Amount { get; set; }
        public string Status { get; set; } = "";
        public string Purpose { get; set; } = "VIP_PURCHASE";
        public Guid? PackageId { get; set; }
        public VipPackageDto? Package { get; set; }
        public VipRefundInfoDto Refund { get; set; } = new();
        public DateTime? CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public AdminVipUserDto? User { get; set; }
    }

    public class AdminVipPurchasesSummaryDto
    {
        public decimal RevenueSuccessAmount { get; set; }
        public int RefundSuccessCount { get; set; }
        public int ActiveVipUsers { get; set; }
    }

    public class AdminVipPurchaseQuery
    {
        public int Page { get; set; } = 1;
        public int Limit { get; set; } = 20;
        public string? Status { get; set; }
        public string? RefundStatus { get; set; }
        public Guid? UserId { get; set; }
        public Guid? PackageId { get; set; }
        public string? Search { get; set; }
        public DateTime? CreatedFrom { get; set; }
        public DateTime? CreatedTo { get; set; }
    }

    // ==================== Finance ====================

    public class FinanceRangeDto
    {
        public DateTime From { get; set; }
        public DateTime To { get; set; }
    }

    public class SuccessCountAmountDto
    {
        public int SuccessCount { get; set; }
        public decimal SuccessAmount { get; set; }
    }

    public class CompletedCountAmountDto
    {
        public int CompletedCount { get; set; }
        public decimal CompletedAmount { get; set; }
    }

    public class LedgerTotalsDto
    {
        public int Entries { get; set; }
        public decimal Amount { get; set; }
    }

    public class FinanceKpisDto
    {
        public SuccessCountAmountDto PreorderDeposits { get; set; } = new();
        public SuccessCountAmountDto WalletTopups { get; set; } = new();
        public SuccessCountAmountDto VipPurchases { get; set; } = new();
        public CompletedCountAmountDto Refunds { get; set; } = new();
        public LedgerTotalsDto PlatformFees { get; set; } = new();
        public int PendingPaymentOrders { get; set; }
        public decimal PendingPaymentAmount { get; set; }
        public Dictionary<string, CountAmountDto> PaymentOrdersByStatus { get; set; } = new();
    }

    public class FinanceSummaryDto
    {
        public FinanceRangeDto Range { get; set; } = new();
        public FinanceKpisDto Kpis { get; set; } = new();
    }

    public class PendingOrdersQuery
    {
        public int Page { get; set; } = 1;
        public int Limit { get; set; } = 20;
        public string? Purpose { get; set; }
        public string? Search { get; set; }
        public string? SortBy { get; set; }
        public string? Order { get; set; }
        public DateTime? CreatedAfter { get; set; }
        public DateTime? CreatedBefore { get; set; }
    }

    public class PendingOrderUserDto
    {
        public Guid? Id { get; set; }
        public string? FullName { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
    }

    public class PendingOrderItemDto
    {
        public Guid Id { get; set; }
        // PAYMENT_ORDER | WALLET_TRANSACTION
        public string Source { get; set; } = "";
        // PREORDER_DEPOSIT | WALLET_TOPUP | VIP_PURCHASE | WITHDRAWAL
        public string Purpose { get; set; } = "";
        public string Status { get; set; } = "PENDING";
        public decimal Amount { get; set; }
        public DateTime? CreatedAt { get; set; }
        public double WaitingHours { get; set; }
        public string AgingBucket { get; set; } = "LT_30M";
        public string? OrderCode { get; set; }
        public string? RefType { get; set; }
        public Guid? RefId { get; set; }
        public Guid? WalletId { get; set; }
        public string? Description { get; set; }
        public PendingOrderUserDto User { get; set; } = new();
    }

    public class PendingOrdersFiltersDto
    {
        public string Purpose { get; set; } = "ALL";
        public string? Search { get; set; }
        public string SortBy { get; set; } = "createdAt";
        public string Order { get; set; } = "desc";
        public DateTime? CreatedAfter { get; set; }
        public DateTime? CreatedBefore { get; set; }
    }

    public class PendingOrdersSummaryDto
    {
        public int Total { get; set; }
        public decimal TotalAmount { get; set; }
        public Dictionary<string, CountAmountDto> ByPurpose { get; set; } = new();
        public Dictionary<string, int> ByAgingBucket { get; set; } = new();
    }

    public class PendingOrdersDataDto
    {
        public PendingOrdersFiltersDto Filters { get; set; } = new();
        public PendingOrdersSummaryDto Summary { get; set; } = new();
        public List<PendingOrderItemDto> Items { get; set; } = new();
    }

    public class CancelPendingOrderDto
    {
        public string? Reason { get; set; }
    }

    public class ReconciliationOrderDto
    {
        public Guid Id { get; set; }
        [JsonPropertyName("vnp_txn_ref")]
        public string OrderCode { get; set; } = "";
        public string Amount { get; set; } = "0";
        public string Status { get; set; } = "";
        public string Purpose { get; set; } = "";
        [JsonPropertyName("ref_type")]
        public string? RefType { get; set; }
        [JsonPropertyName("ref_id")]
        public Guid? RefId { get; set; }
        [JsonPropertyName("created_at")]
        public DateTime CreatedAt { get; set; }
        [JsonPropertyName("updated_at")]
        public DateTime UpdatedAt { get; set; }
    }

    public class ReconciliationPreorderDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public Guid RoomId { get; set; }
        public string Status { get; set; } = "";
        [JsonPropertyName("payment_status")]
        public string PaymentStatus { get; set; } = "";
        [JsonPropertyName("refund_status")]
        public string RefundStatus { get; set; } = "";
        [JsonPropertyName("deposit_amount")]
        public string? DepositAmount { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class ReconciliationItemDto
    {
        public string Type { get; set; } = "";
        public ReconciliationOrderDto? Order { get; set; }
        public ReconciliationPreorderDto? Preorder { get; set; }
    }

    public class ReconciliationSummaryDto
    {
        public int Total { get; set; }
        public Dictionary<string, int> ByType { get; set; } = new();
    }

    public class ReconciliationDataDto
    {
        public FinanceRangeDto Range { get; set; } = new();
        public ReconciliationSummaryDto Summary { get; set; } = new();
        public List<ReconciliationItemDto> Mismatches { get; set; } = new();
    }

    public class RunReconciliationDto
    {
        public int? BatchSize { get; set; }
    }

    public class ReconciliationRunSummaryDto
    {
        public int Scanned { get; set; }
        public int Fixed { get; set; }
        public int Skipped { get; set; }
        public int Errors { get; set; }
    }

    public class ReconciliationRunResultDto
    {
        public int BatchSize { get; set; }
        public ReconciliationRunSummaryDto Summary { get; set; } = new();
        // Fixed count per action (e.g. PREORDER_EXPIRED, PAYMENT_ORDER_EXPIRED, PREORDER_FEE_RECORDED).
        public Dictionary<string, int> Actions { get; set; } = new();
    }

    public class PlatformLedgerItemDto
    {
        public Guid Id { get; set; }
        public string EntryType { get; set; } = "";
        public decimal Amount { get; set; }
        public string RefType { get; set; } = "";
        public Guid RefId { get; set; }
        public Guid? CreatedBy { get; set; }
        public string? CreatorName { get; set; }
        public string? CreatorEmail { get; set; }
        public string? RoomTitle { get; set; }
        public decimal? DepositAmount { get; set; }
        public decimal? LandlordPayoutAmount { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class PlatformLedgerDataDto
    {
        public LedgerTotalsDto Totals { get; set; } = new();
        public decimal TotalDepositVolume { get; set; }
        public decimal TotalLandlordPayout { get; set; }
        public List<PlatformLedgerItemDto> Items { get; set; } = new();
    }
}
