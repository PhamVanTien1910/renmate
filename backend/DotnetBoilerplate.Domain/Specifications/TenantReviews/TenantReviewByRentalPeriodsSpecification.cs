using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.TenantReviews
{
    /// <summary>Tenant reviews written for any of the given rental periods.</summary>
    public class TenantReviewByRentalPeriodsSpecification : Specification<TenantReview>
    {
        private readonly List<Guid> _rentalPeriodIds;

        public TenantReviewByRentalPeriodsSpecification(IEnumerable<Guid> rentalPeriodIds)
        {
            _rentalPeriodIds = rentalPeriodIds.Distinct().ToList();
        }

        public override Expression<Func<TenantReview, bool>> ToExpression()
        {
            return review => _rentalPeriodIds.Contains(review.RentalPeriodId);
        }
    }
}
