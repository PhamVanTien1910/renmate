using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Roommates
{
    public class RoommateMatchInvolvingUserSpecification : Specification<RoommateMatch>
    {
        private readonly Guid _userId;

        public RoommateMatchInvolvingUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<RoommateMatch, bool>> ToExpression()
        {
            return match => match.RequesterId == _userId || match.TargetId == _userId;
        }
    }
}
