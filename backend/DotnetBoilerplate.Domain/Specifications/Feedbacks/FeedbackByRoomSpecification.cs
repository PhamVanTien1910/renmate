using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Feedbacks
{
    public class FeedbackByRoomSpecification : Specification<Feedback>
    {
        private readonly Guid _roomId;

        public FeedbackByRoomSpecification(Guid roomId)
        {
            _roomId = roomId;
        }

        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => feedback.RoomId == _roomId;
        }
    }
}
