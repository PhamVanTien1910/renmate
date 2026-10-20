using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Entities
{
    public class Feedback : GuidIdTrackable
    {
        public Guid? RentalPeriodId { get; set; }
        public Guid UserId { get; set; }
        public Guid RoomId { get; set; }
        public short Rating { get; set; }
        public short? CleanlinessRating { get; set; }
        public short? LocationRating { get; set; }
        public short? ValueRating { get; set; }
        public short? LandlordRating { get; set; }
        public string? Comment { get; set; }
        public string? LandlordReply { get; set; }
        public DateTime? RepliedAt { get; set; }
        public ReviewStatusEnum Status { get; set; } = ReviewStatusEnum.PENDING;
        public Guid? ReviewedBy { get; set; }
        public string? ModeratorNote { get; set; }

        public virtual RoomRentalPeriod? RentalPeriod { get; set; }
        public virtual User User { get; set; } = null!;
        public virtual Room Room { get; set; } = null!;
        public virtual User? Reviewer { get; set; }
    }

    public class TenantReview : GuidIdTrackable
    {
        public Guid RentalPeriodId { get; set; }
        public Guid ReviewerId { get; set; }
        public Guid RevieweeId { get; set; }
        public short Rating { get; set; }
        public short? PaymentPunctualityRating { get; set; }
        public short? PropertyCareRating { get; set; }
        public short? CommunicationRating { get; set; }
        public string? Comment { get; set; }
        public string? TenantReply { get; set; }
        public DateTime? RepliedAt { get; set; }
        public ReviewStatusEnum Status { get; set; } = ReviewStatusEnum.PENDING;
        public Guid? ReviewedBy { get; set; }
        public string? ModeratorNote { get; set; }

        public virtual RoomRentalPeriod RentalPeriod { get; set; } = null!;
        public virtual User Reviewer { get; set; } = null!;
        public virtual User Reviewee { get; set; } = null!;
        public virtual User? Moderator { get; set; }
    }

    public class RoommateRating : GuidIdCreated
    {
        public Guid RentalPeriodId { get; set; }
        public Guid ReviewerId { get; set; }
        public Guid TargetId { get; set; }
        public short OverallRating { get; set; }
        public string? Comment { get; set; }

        public virtual RoomRentalPeriod RentalPeriod { get; set; } = null!;
        public virtual User Reviewer { get; set; } = null!;
        public virtual User Target { get; set; } = null!;
    }
}
