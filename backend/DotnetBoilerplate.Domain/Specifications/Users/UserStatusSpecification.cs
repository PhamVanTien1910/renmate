using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Users
{
    public class UserStatusSpecification : Specification<User>
    {
        private readonly UserStatusEnum _status;

        public UserStatusSpecification(UserStatusEnum status)
        {
            _status = status;
        }

        public override Expression<Func<User, bool>> ToExpression()
        {
            return user => user.Status == _status;
        }
    }
}
