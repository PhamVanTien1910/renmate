using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Lifestyles
{
    public class UserLanguageByUserSpecification : Specification<UserLanguage>
    {
        private readonly Guid _userId;

        public UserLanguageByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<UserLanguage, bool>> ToExpression()
        {
            return userLanguage => userLanguage.UserId == _userId;
        }
    }
}
