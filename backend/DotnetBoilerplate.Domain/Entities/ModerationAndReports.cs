using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Entities
{
    public class Report : GuidIdCreated
    {
        public Guid ReporterId { get; set; }
        public ReportTargetTypeEnum TargetType { get; set; }
        public Guid TargetId { get; set; }
        public string Reason { get; set; } = null!;
        public string? Description { get; set; }
        public ReportStatusEnum Status { get; set; } = ReportStatusEnum.PENDING;
        public Guid? ReviewedBy { get; set; }
        public string? ModeratorNote { get; set; }
        public DateTime? ReviewedAt { get; set; }

        public virtual User Reporter { get; set; } = null!;
        public virtual User? Reviewer { get; set; }
    }

    public class ModerationQueue : GuidIdCreated
    {
        public string TargetType { get; set; } = null!;
        public Guid TargetId { get; set; }
        public string Priority { get; set; } = "NORMAL";
        public string Category { get; set; } = null!;
        public QueueStatusEnum Status { get; set; } = QueueStatusEnum.OPEN;
        public Guid? AssignedTo { get; set; }
        public DateTime? AssignedAt { get; set; }
        public DateTime? DueBy { get; set; }
        public DateTime? ResolvedAt { get; set; }

        public virtual User? Assignee { get; set; }
    }

    public class ModeratorLog : GuidIdCreated
    {
        public Guid ModeratorId { get; set; }
        public string TargetType { get; set; } = null!;
        public Guid TargetId { get; set; }
        public string Action { get; set; } = null!;
        public string? PreviousStatus { get; set; }
        public string? NewStatus { get; set; }
        public string? Reason { get; set; }
        public string? Metadata { get; set; }

        public virtual User Moderator { get; set; } = null!;
    }

    public class UserWarning : GuidIdCreated
    {
        public Guid UserId { get; set; }
        public Guid IssuedBy { get; set; }
        public string Level { get; set; } = "WARNING";
        public string Reason { get; set; } = null!;
        public DateTime? ExpiresAt { get; set; }
        public bool Acknowledged { get; set; } = false;

        public virtual User User { get; set; } = null!;
        public virtual User Issuer { get; set; } = null!;
    }

    public class DocumentAccessLog
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid DocumentId { get; set; }
        public Guid UserId { get; set; }
        public string Action { get; set; } = null!;
        public string? IpAddress { get; set; }
        public DateTime AccessedAt { get; set; } = DateTime.UtcNow;

        public virtual RentalDocument Document { get; set; } = null!;
        public virtual User User { get; set; } = null!;
    }
}
