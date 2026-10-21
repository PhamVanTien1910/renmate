using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Roommates
{
    /// <summary>Interests of any of the given users.</summary>
    public class UserInterestByUsersSpecification : Specification<UserInterest>
    {
        private readonly List<Guid> _userIds;

        public UserInterestByUsersSpecification(IEnumerable<Guid> userIds)
        {
            _userIds = userIds.Distinct().ToList();
        }

        public override Expression<Func<UserInterest, bool>> ToExpression()
        {
            return userInterest => _userIds.Contains(userInterest.UserId);
        }
    }
}
