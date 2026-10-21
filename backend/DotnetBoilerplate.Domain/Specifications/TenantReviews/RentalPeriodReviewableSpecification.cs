using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.TenantReviews
{
    /// <summary>Rental periods a landlord may review the tenant for (anything not cancelled).</summary>
    public class RentalPeriodReviewableSpecification : Specification<RoomRentalPeriod>
    {
        public override Expression<Func<RoomRentalPeriod, bool>> ToExpression()
        {
            return period => period.Status != RentalPeriodStatusEnum.CANCELLED;
        }
    }
}
