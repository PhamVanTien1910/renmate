using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Feedbacks
{
    public class FeedbackByRentalPeriodSpecification : Specification<Feedback>
    {
        private readonly Guid _rentalPeriodId;

        public FeedbackByRentalPeriodSpecification(Guid rentalPeriodId)
        {
            _rentalPeriodId = rentalPeriodId;
        }

        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => feedback.RentalPeriodId == _rentalPeriodId;
        }
    }
}
