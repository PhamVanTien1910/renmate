using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Entities
{
    public class CitizenCardVerification
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid UserId { get; set; }
        public string CitizenCardNumber { get; set; } = null!;
        public string FrontImageUrl { get; set; } = null!;
        public string BackImageUrl { get; set; } = null!;
        public CitizenCardStatusEnum Status { get; set; } = CitizenCardStatusEnum.PENDING;
        public string? ReviewNote { get; set; }
        public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;
        public DateTime? ReviewedAt { get; set; }
        public Guid? ReviewedBy { get; set; }

        public virtual User User { get; set; } = null!;
        public virtual User? Reviewer { get; set; }
    }
}
