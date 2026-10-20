using DotnetBoilerplate.Domain.Common;

namespace DotnetBoilerplate.Domain.Entities
{
    public class RefreshToken : GuidIdCreated
    {
        public Guid UserId { get; set; }
        public string TokenHash { get; set; } = null!;
        public bool IsRevoked { get; set; } = false;
        public DateTime ExpiresAt { get; set; }
        public string? UserAgent { get; set; }
        public string? IpAddress { get; set; }
        public DateTime? LastUsedAt { get; set; }

        public virtual User User { get; set; } = null!;
    }
}
