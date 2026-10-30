using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Moderation
{
    public class ModeratorLogActionSpecification : Specification<ModeratorLog>
    {
        private readonly string _action;

        public ModeratorLogActionSpecification(string action)
        {
            _action = action;
        }

        public override Expression<Func<ModeratorLog, bool>> ToExpression()
        {
            return log => log.Action == _action;
        }
    }
}
