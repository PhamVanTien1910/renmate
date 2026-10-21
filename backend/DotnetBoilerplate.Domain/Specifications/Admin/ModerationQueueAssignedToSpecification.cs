using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Admin
{
    /// <summary>Queue items assigned to any of the given moderators.</summary>
    public class ModerationQueueAssignedToSpecification : Specification<ModerationQueue>
    {
        private readonly List<Guid> _moderatorIds;
        public ModerationQueueAssignedToSpecification(IEnumerable<Guid> moderatorIds)
        {
            _moderatorIds = moderatorIds.ToList();
        }
        public override Expression<Func<ModerationQueue, bool>> ToExpression()
        {
            return q => q.AssignedTo != null && _moderatorIds.Contains(q.AssignedTo.Value);
        }
    }
}
