using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Entities
{
    public class VipPackage : GuidIdCreated
    {
        public string Name { get; set; } = null!;
        public int DurationDays { get; set; }
        public decimal Price { get; set; }
        public string? Description { get; set; }
        public UserRoleEnum TargetRole { get; set; }
        public bool IsActive { get; set; } = true;

        public virtual ICollection<UserVipPurchase> Purchases { get; set; } = new List<UserVipPurchase>();
    }

    public class UserVipPurchase : GuidIdCreated
    {
        public Guid UserId { get; set; }
        public Guid PackageId { get; set; }
        public decimal PricePaid { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }

        public virtual User User { get; set; } = null!;
        public virtual VipPackage Package { get; set; } = null!;
    }
}
