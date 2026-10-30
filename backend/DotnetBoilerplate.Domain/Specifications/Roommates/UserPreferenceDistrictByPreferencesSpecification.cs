using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Roommates
{
    // Preferred districts of any of the given preferences.
    public class UserPreferenceDistrictByPreferencesSpecification : Specification<UserPreferenceDistrict>
    {
        private readonly List<Guid> _preferenceIds;

        public UserPreferenceDistrictByPreferencesSpecification(IEnumerable<Guid> preferenceIds)
        {
            _preferenceIds = preferenceIds.Distinct().ToList();
        }

        public override Expression<Func<UserPreferenceDistrict, bool>> ToExpression()
        {
            return district => _preferenceIds.Contains(district.PreferenceId);
        }
    }
}
