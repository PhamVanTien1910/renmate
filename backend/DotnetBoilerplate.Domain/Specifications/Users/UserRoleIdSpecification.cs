using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Users
{
    public class UserRoleIdSpecification : Specification<User>
    {
        private readonly UserRoleEnum _targetRole;

        public UserRoleIdSpecification(UserRoleEnum role)
        {
            _targetRole = role;
        }

        public UserRoleIdSpecification(RoleEnums roleEnums)
        {
            _targetRole = roleEnums == RoleEnums.Admin ? UserRoleEnum.ADMIN : UserRoleEnum.TENANT;
        }

        public override Expression<Func<User, bool>> ToExpression()
        {
            return user => user.Role == _targetRole;
        }
    }
}
