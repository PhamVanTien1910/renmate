using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.TenantReviews
{
    /// <summary>Tenant reviews received by a tenant.</summary>
    public class TenantReviewByRevieweeSpecification : Specification<TenantReview>
    {
        private readonly Guid _revieweeId;

        public TenantReviewByRevieweeSpecification(Guid revieweeId)
        {
            _revieweeId = revieweeId;
        }

        public override Expression<Func<TenantReview, bool>> ToExpression()
        {
            return review => review.RevieweeId == _revieweeId;
        }
    }
}
