using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Admin
{
    /// <summary>Queue items still being worked on (OPEN or IN_PROGRESS).</summary>
    public class ModerationQueueOpenSpecification : Specification<ModerationQueue>
    {
        public override Expression<Func<ModerationQueue, bool>> ToExpression()
        {
            return q => q.Status == QueueStatusEnum.OPEN || q.Status == QueueStatusEnum.IN_PROGRESS;
        }
    }
}
