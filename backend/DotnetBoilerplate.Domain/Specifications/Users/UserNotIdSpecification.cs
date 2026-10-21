using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Users
{
    public class UserNotIdSpecification : Specification<User>
    {
        private readonly Guid _id;

        public UserNotIdSpecification(Guid id)
        {
            _id = id;
        }

        public override Expression<Func<User, bool>> ToExpression()
        {
            return user => user.Id != _id;
        }
    }
}
