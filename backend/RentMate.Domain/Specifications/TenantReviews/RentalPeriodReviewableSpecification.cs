using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.TenantReviews
{
    // Rental periods a landlord may review the tenant for (anything not cancelled).
    public class RentalPeriodReviewableSpecification : Specification<RoomRentalPeriod>
    {
        public override Expression<Func<RoomRentalPeriod, bool>> ToExpression()
        {
            return period => period.Status != RentalPeriodStatusEnum.CANCELLED;
        }
    }
}
