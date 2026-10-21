using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Admin
{
    public class ModerationQueueResolvedBetweenSpecification : Specification<ModerationQueue>
    {
        private readonly DateTime _from;
        private readonly DateTime _to;
        public ModerationQueueResolvedBetweenSpecification(DateTime from, DateTime to)
        {
            _from = from;
            _to = to;
        }
        public override Expression<Func<ModerationQueue, bool>> ToExpression()
        {
            return q => q.Status == QueueStatusEnum.RESOLVED && q.ResolvedAt != null && q.ResolvedAt >= _from && q.ResolvedAt <= _to;
        }
    }
}
