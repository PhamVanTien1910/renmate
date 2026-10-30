using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Feedbacks
{
    public class FeedbackByRoomsSpecification : Specification<Feedback>
    {
        private readonly List<Guid> _roomIds;

        public FeedbackByRoomsSpecification(List<Guid> roomIds)
        {
            _roomIds = roomIds;
        }

        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => _roomIds.Contains(feedback.RoomId);
        }
    }
}
