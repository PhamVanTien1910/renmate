using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Entities
{
    public class Wallet : GuidIdTrackable
    {
        public Guid UserId { get; set; }
        public decimal Balance { get; set; } = 0;

        public virtual User User { get; set; } = null!;
        public virtual ICollection<WalletTransaction> Transactions { get; set; } = new List<WalletTransaction>();
    }

    public class WalletTransaction : GuidIdCreated
    {
        public Guid WalletId { get; set; }
        public TransactionTypeEnum TransactionType { get; set; }
        public decimal Amount { get; set; }
        public TransactionStatusEnum Status { get; set; } = TransactionStatusEnum.PENDING;
        public string? Description { get; set; }
        public string? RefType { get; set; }
        public Guid? RefId { get; set; }
        public Guid? RefundForTxnId { get; set; }

        public virtual Wallet Wallet { get; set; } = null!;
        public virtual WalletTransaction? RefundForTxn { get; set; }
        public virtual ICollection<WalletTransaction> ChildRefundTxns { get; set; } = new List<WalletTransaction>();
    }

    public class PaymentOrder : GuidIdTrackable
    {
        public Guid UserId { get; set; }
        public string OrderCode { get; set; } = null!;
        public decimal Amount { get; set; }
        public PaymentPurposeEnum Purpose { get; set; }
        public TransactionStatusEnum Status { get; set; } = TransactionStatusEnum.PENDING;
        public string? RefType { get; set; }
        public Guid? RefId { get; set; }
        public string? TransactionNo { get; set; }
        public string? BankCode { get; set; }
        public DateTime? PaidAt { get; set; }
        public string? RawIpnPayload { get; set; }
        public string RefundStatus { get; set; } = "NOT_REQUESTED";
        public decimal? RefundAmount { get; set; }
        public string? RefundReason { get; set; }
        public Guid? RefundRequestedBy { get; set; }

        public virtual User User { get; set; } = null!;
        public virtual User? RefundRequester { get; set; }
    }

    public class PlatformLedgerEntry : GuidIdCreated
    {
        public string EntryType { get; set; } = null!;
        public decimal Amount { get; set; }
        public string RefType { get; set; } = null!;
        public Guid RefId { get; set; }
        public Guid? CreatedBy { get; set; }

        public virtual User? Creator { get; set; }
    }
}
