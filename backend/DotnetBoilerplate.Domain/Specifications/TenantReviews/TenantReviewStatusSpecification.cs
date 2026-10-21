using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.TenantReviews
{
    /// <summary>Tenant reviews in a given moderation status.</summary>
    public class TenantReviewStatusSpecification : Specification<TenantReview>
    {
        private readonly ReviewStatusEnum _status;

        public TenantReviewStatusSpecification(ReviewStatusEnum status)
        {
            _status = status;
        }

        public override Expression<Func<TenantReview, bool>> ToExpression()
        {
            return review => review.Status == _status;
        }
    }
}
