using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Vip
{
    public class VipPackageActiveSpecification : Specification<VipPackage>
    {
        private readonly bool _isActive;

        public VipPackageActiveSpecification(bool isActive = true)
        {
            _isActive = isActive;
        }

        public override Expression<Func<VipPackage, bool>> ToExpression()
        {
            return p => p.IsActive == _isActive;
        }
    }

    public class VipPackageTargetRoleSpecification : Specification<VipPackage>
    {
        private readonly UserRoleEnum _role;

        public VipPackageTargetRoleSpecification(UserRoleEnum role)
        {
            _role = role;
        }

        public override Expression<Func<VipPackage, bool>> ToExpression()
        {
            return p => p.TargetRole == _role;
        }
    }

    public class VipPackageSearchSpecification : Specification<VipPackage>
    {
        private readonly string _keyword;

        public VipPackageSearchSpecification(string keyword)
        {
            _keyword = keyword.Trim().ToLower();
        }

        public override Expression<Func<VipPackage, bool>> ToExpression()
        {
            return p => p.Name.ToLower().Contains(_keyword)
                || (p.Description != null && p.Description.ToLower().Contains(_keyword));
        }
    }

    public class VipPackageByIdsSpecification : Specification<VipPackage>
    {
        private readonly List<Guid> _ids;

        public VipPackageByIdsSpecification(IEnumerable<Guid> ids)
        {
            _ids = ids.Distinct().ToList();
        }

        public override Expression<Func<VipPackage, bool>> ToExpression()
        {
            return p => _ids.Contains(p.Id);
        }
    }

    public class UserVipPurchaseByUserSpecification : Specification<UserVipPurchase>
    {
        private readonly Guid _userId;

        public UserVipPurchaseByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<UserVipPurchase, bool>> ToExpression()
        {
            return p => p.UserId == _userId;
        }
    }

    /// <summary>Users with an unexpired VIP flag.</summary>
    public class UserActiveVipSpecification : Specification<User>
    {
        private readonly DateTime _now;

        public UserActiveVipSpecification(DateTime now)
        {
            _now = now;
        }

        public override Expression<Func<User, bool>> ToExpression()
        {
            return u => u.IsVip && (u.VipExpiresAt == null || u.VipExpiresAt > _now);
        }
    }
}
