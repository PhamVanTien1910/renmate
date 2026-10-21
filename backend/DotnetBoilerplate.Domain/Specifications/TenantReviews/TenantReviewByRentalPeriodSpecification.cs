using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.TenantReviews
{
    /// <summary>Tenant reviews written for a rental period.</summary>
    public class TenantReviewByRentalPeriodSpecification : Specification<TenantReview>
    {
        private readonly Guid _rentalPeriodId;

        public TenantReviewByRentalPeriodSpecification(Guid rentalPeriodId)
        {
            _rentalPeriodId = rentalPeriodId;
        }

        public override Expression<Func<TenantReview, bool>> ToExpression()
        {
            return review => review.RentalPeriodId == _rentalPeriodId;
        }
    }
}
