using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Moderation
{
    public class ModeratorLogByTargetSpecification : Specification<ModeratorLog>
    {
        private readonly string _targetType;
        private readonly Guid _targetId;

        public ModeratorLogByTargetSpecification(string targetType, Guid targetId)
        {
            _targetType = targetType;
            _targetId = targetId;
        }

        public override Expression<Func<ModeratorLog, bool>> ToExpression()
        {
            return log => log.TargetType == _targetType && log.TargetId == _targetId;
        }
    }
}
