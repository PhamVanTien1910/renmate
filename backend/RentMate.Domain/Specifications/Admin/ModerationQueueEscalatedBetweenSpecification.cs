using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Admin
{
    // Escalated items whose assignment (or creation) falls in the range — the entity has no escalatedAt column.
    public class ModerationQueueEscalatedBetweenSpecification : Specification<ModerationQueue>
    {
        private readonly DateTime _from;
        private readonly DateTime _to;
        public ModerationQueueEscalatedBetweenSpecification(DateTime from, DateTime to)
        {
            _from = from;
            _to = to;
        }
        public override Expression<Func<ModerationQueue, bool>> ToExpression()
        {
            return q => q.Status == QueueStatusEnum.ESCALATED
                     && (q.AssignedAt ?? q.CreatedAt) >= _from
                     && (q.AssignedAt ?? q.CreatedAt) <= _to;
        }
    }
}
