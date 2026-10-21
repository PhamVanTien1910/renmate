using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Admin
{
    public class ModeratorLogCreatedBetweenSpecification : Specification<ModeratorLog>
    {
        private readonly DateTime _from;
        private readonly DateTime _to;
        public ModeratorLogCreatedBetweenSpecification(DateTime from, DateTime to)
        {
            _from = from;
            _to = to;
        }
        public override Expression<Func<ModeratorLog, bool>> ToExpression()
        {
            return log => log.CreatedAt >= _from && log.CreatedAt <= _to;
        }
    }
}
