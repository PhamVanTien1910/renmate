using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Lifestyles
{
    public class UserInterestByUserSpecification : Specification<UserInterest>
    {
        private readonly Guid _userId;

        public UserInterestByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<UserInterest, bool>> ToExpression()
        {
            return userInterest => userInterest.UserId == _userId;
        }
    }
}
