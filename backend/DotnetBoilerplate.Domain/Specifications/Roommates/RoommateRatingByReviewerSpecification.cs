using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Roommates
{
    public class RoommateRatingByReviewerSpecification : Specification<RoommateRating>
    {
        private readonly Guid _reviewerId;
        private readonly Guid _targetId;
        private readonly Guid _rentalPeriodId;

        public RoommateRatingByReviewerSpecification(Guid reviewerId, Guid targetId, Guid rentalPeriodId)
        {
            _reviewerId = reviewerId;
            _targetId = targetId;
            _rentalPeriodId = rentalPeriodId;
        }

        public override Expression<Func<RoommateRating, bool>> ToExpression()
        {
            return rating => rating.ReviewerId == _reviewerId && rating.TargetId == _targetId && rating.RentalPeriodId == _rentalPeriodId;
        }
    }
}
