using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Moderation
{
    public class ModeratorLogByModeratorSpecification : Specification<ModeratorLog>
    {
        private readonly Guid _moderatorId;

        public ModeratorLogByModeratorSpecification(Guid moderatorId)
        {
            _moderatorId = moderatorId;
        }

        public override Expression<Func<ModeratorLog, bool>> ToExpression()
        {
            return log => log.ModeratorId == _moderatorId;
        }
    }

    public class ModeratorLogTargetTypeSpecification : Specification<ModeratorLog>
    {
        private readonly string _targetType;

        public ModeratorLogTargetTypeSpecification(string targetType)
        {
            _targetType = targetType.ToUpper();
        }

        public override Expression<Func<ModeratorLog, bool>> ToExpression()
        {
            return log => log.TargetType == _targetType;
        }
    }

    public class ModeratorLogNotTargetTypeSpecification : Specification<ModeratorLog>
    {
        private readonly string _targetType;

        public ModeratorLogNotTargetTypeSpecification(string targetType)
        {
            _targetType = targetType.ToUpper();
        }

        public override Expression<Func<ModeratorLog, bool>> ToExpression()
        {
            return log => log.TargetType != _targetType;
        }
    }

    public class ModeratorLogCreatedFromSpecification : Specification<ModeratorLog>
    {
        private readonly DateTime _from;

        public ModeratorLogCreatedFromSpecification(DateTime from)
        {
            _from = from;
        }

        public override Expression<Func<ModeratorLog, bool>> ToExpression()
        {
            return log => log.CreatedAt >= _from;
        }
    }

    public class ModeratorLogCreatedBeforeSpecification : Specification<ModeratorLog>
    {
        private readonly DateTime _before;

        public ModeratorLogCreatedBeforeSpecification(DateTime before)
        {
            _before = before;
        }

        public override Expression<Func<ModeratorLog, bool>> ToExpression()
        {
            return log => log.CreatedAt < _before;
        }
    }
}
