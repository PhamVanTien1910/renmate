using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Preferences
{
    public class UserPreferenceDistrictByPreferenceSpecification : Specification<UserPreferenceDistrict>
    {
        private readonly Guid _preferenceId;

        public UserPreferenceDistrictByPreferenceSpecification(Guid preferenceId)
        {
            _preferenceId = preferenceId;
        }

        public override Expression<Func<UserPreferenceDistrict, bool>> ToExpression()
        {
            return district => district.PreferenceId == _preferenceId;
        }
    }
}
