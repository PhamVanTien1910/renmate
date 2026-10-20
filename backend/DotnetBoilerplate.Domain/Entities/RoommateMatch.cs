using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Entities
{
    public class RoommateMatch : GuidIdTrackable
    {
        public Guid RequesterId { get; set; }
        public Guid TargetId { get; set; }
        public decimal? CompatibilityScore { get; set; }
        public MatchStatusEnum Status { get; set; } = MatchStatusEnum.PENDING;

        public virtual User Requester { get; set; } = null!;
        public virtual User Target { get; set; } = null!;
    }
}
