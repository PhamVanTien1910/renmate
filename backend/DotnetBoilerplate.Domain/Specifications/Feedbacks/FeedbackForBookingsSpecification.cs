using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Feedbacks
{
    /// <summary>Feedback tied to any of the given rental periods or rooms.</summary>
    public class FeedbackForBookingsSpecification : Specification<Feedback>
    {
        private readonly List<Guid> _rentalPeriodIds;
        private readonly List<Guid> _roomIds;

        public FeedbackForBookingsSpecification(List<Guid> rentalPeriodIds, List<Guid> roomIds)
        {
            _rentalPeriodIds = rentalPeriodIds;
            _roomIds = roomIds;
        }

        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => (feedback.RentalPeriodId.HasValue && _rentalPeriodIds.Contains(feedback.RentalPeriodId.Value))
                           || _roomIds.Contains(feedback.RoomId);
        }
    }
}
