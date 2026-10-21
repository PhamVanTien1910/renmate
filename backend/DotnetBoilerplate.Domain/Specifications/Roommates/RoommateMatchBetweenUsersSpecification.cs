using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Roommates
{
    /// <summary>Match in either direction between two users.</summary>
    public class RoommateMatchBetweenUsersSpecification : Specification<RoommateMatch>
    {
        private readonly Guid _userA;
        private readonly Guid _userB;

        public RoommateMatchBetweenUsersSpecification(Guid userA, Guid userB)
        {
            _userA = userA;
            _userB = userB;
        }

        public override Expression<Func<RoommateMatch, bool>> ToExpression()
        {
            return match => (match.RequesterId == _userA && match.TargetId == _userB)
                          || (match.RequesterId == _userB && match.TargetId == _userA);
        }
    }
}
