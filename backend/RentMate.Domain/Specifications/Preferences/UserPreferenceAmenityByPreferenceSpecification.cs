using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Preferences
{
    public class UserPreferenceAmenityByPreferenceSpecification : Specification<UserPreferenceAmenity>
    {
        private readonly Guid _preferenceId;

        public UserPreferenceAmenityByPreferenceSpecification(Guid preferenceId)
        {
            _preferenceId = preferenceId;
        }

        public override Expression<Func<UserPreferenceAmenity, bool>> ToExpression()
        {
            return amenity => amenity.PreferenceId == _preferenceId;
        }
    }
}
