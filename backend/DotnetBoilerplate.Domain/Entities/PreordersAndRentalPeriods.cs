using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Entities
{
    public class Preorder : GuidIdTrackable
    {
        public Guid UserId { get; set; }
        public Guid RoomId { get; set; }
        public decimal DepositAmount { get; set; }
        public PreorderStatusEnum Status { get; set; } = PreorderStatusEnum.PENDING;
        public PreorderPaymentEnum PaymentStatus { get; set; } = PreorderPaymentEnum.UNPAID;
        public string? CancelReason { get; set; }
        public PreorderRefundEnum RefundStatus { get; set; } = PreorderRefundEnum.NOT_APPLICABLE;
        public decimal RefundAmount { get; set; } = 0;
        public DateTime? RefundedAt { get; set; }
        public int CommissionRateBps { get; set; } = 500;
        public decimal PlatformFeeAmount { get; set; } = 0;
        public decimal LandlordPayoutAmount { get; set; } = 0;
        public DateTime? PayoutAt { get; set; }

        public virtual User User { get; set; } = null!;
        public virtual Room Room { get; set; } = null!;
        public virtual RoomRentalPeriod? RentalPeriod { get; set; }
    }

    public class RoomRentalPeriod : GuidIdTrackable
    {
        public Guid RoomId { get; set; }
        public Guid UserId { get; set; }
        public Guid? PreorderId { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public decimal ActualPrice { get; set; }
        public decimal Deposit { get; set; } = 0;
        public RentalPeriodStatusEnum Status { get; set; } = RentalPeriodStatusEnum.ACTIVE;

        public virtual Room Room { get; set; } = null!;
        public virtual User User { get; set; } = null!;
        public virtual Preorder? Preorder { get; set; }

        public virtual ICollection<Feedback> Feedbacks { get; set; } = new List<Feedback>();
        public virtual ICollection<TenantReview> TenantReviews { get; set; } = new List<TenantReview>();
        public virtual ICollection<RoommateRating> RoommateRatings { get; set; } = new List<RoommateRating>();
    }
}
