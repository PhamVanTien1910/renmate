using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Preferences
{
    public class UserPreferenceByUserSpecification : Specification<UserPreference>
    {
        private readonly Guid _userId;

        public UserPreferenceByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<UserPreference, bool>> ToExpression()
        {
            return preference => preference.UserId == _userId;
        }
    }
}
