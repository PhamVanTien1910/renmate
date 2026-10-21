using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Moderation
{
    /// <summary>Matches every row; used as the seed when composing optional filters.</summary>
    public class MatchAllSpecification<T> : Specification<T>
    {
        public override Expression<Func<T, bool>> ToExpression()
        {
            return _ => true;
        }
    }

    public class QueueStatusSpecification : Specification<ModerationQueue>
    {
        private readonly QueueStatusEnum _status;

        public QueueStatusSpecification(QueueStatusEnum status)
        {
            _status = status;
        }

        public override Expression<Func<ModerationQueue, bool>> ToExpression()
        {
            return item => item.Status == _status;
        }
    }

    /// <summary>Queue items still waiting to be handled (OPEN or IN_PROGRESS).</summary>
    public class QueueActiveSpecification : Specification<ModerationQueue>
    {
        public override Expression<Func<ModerationQueue, bool>> ToExpression()
        {
            return item => item.Status == QueueStatusEnum.OPEN || item.Status == QueueStatusEnum.IN_PROGRESS;
        }
    }

    public class QueuePrioritySpecification : Specification<ModerationQueue>
    {
        private readonly string _priority;

        public QueuePrioritySpecification(string priority)
        {
            _priority = priority.ToUpper();
        }

        public override Expression<Func<ModerationQueue, bool>> ToExpression()
        {
            return item => item.Priority == _priority;
        }
    }

    public class QueueCategorySpecification : Specification<ModerationQueue>
    {
        private readonly string _category;

        public QueueCategorySpecification(string category)
        {
            _category = category.ToUpper();
        }

        public override Expression<Func<ModerationQueue, bool>> ToExpression()
        {
            return item => item.Category == _category;
        }
    }

    public class QueueAssignedToSpecification : Specification<ModerationQueue>
    {
        private readonly Guid _moderatorId;

        public QueueAssignedToSpecification(Guid moderatorId)
        {
            _moderatorId = moderatorId;
        }

        public override Expression<Func<ModerationQueue, bool>> ToExpression()
        {
            return item => item.AssignedTo == _moderatorId;
        }
    }

    public class QueueByTargetSpecification : Specification<ModerationQueue>
    {
        private readonly string _targetType;
        private readonly Guid _targetId;

        public QueueByTargetSpecification(string targetType, Guid targetId)
        {
            _targetType = targetType.ToUpper();
            _targetId = targetId;
        }

        public override Expression<Func<ModerationQueue, bool>> ToExpression()
        {
            return item => item.TargetType == _targetType && item.TargetId == _targetId;
        }
    }
}
