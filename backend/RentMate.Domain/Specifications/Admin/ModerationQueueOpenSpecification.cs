using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Admin
{
    // Queue items still being worked on (OPEN or IN_PROGRESS).
    public class ModerationQueueOpenSpecification : Specification<ModerationQueue>
    {
        public override Expression<Func<ModerationQueue, bool>> ToExpression()
        {
            return q => q.Status == QueueStatusEnum.OPEN || q.Status == QueueStatusEnum.IN_PROGRESS;
        }
    }
}
