using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.TenantReviews
{
    /// <summary>Rental periods of rooms owned by a landlord.</summary>
    public class RentalPeriodByLandlordSpecification : Specification<RoomRentalPeriod>
    {
        private readonly Guid _landlordId;

        public RentalPeriodByLandlordSpecification(Guid landlordId)
        {
            _landlordId = landlordId;
        }

        public override Expression<Func<RoomRentalPeriod, bool>> ToExpression()
        {
            return period => period.Room.Rental.OwnerId == _landlordId;
        }
    }
}
