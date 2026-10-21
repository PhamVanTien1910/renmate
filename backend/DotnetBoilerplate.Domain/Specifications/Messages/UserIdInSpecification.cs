using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Messages
{
    /// <summary>Users whose ID is in the given set.</summary>
    public class UserIdInSpecification : Specification<User>
    {
        private readonly List<Guid> _ids;

        public UserIdInSpecification(IEnumerable<Guid> ids)
        {
            _ids = ids.Distinct().ToList();
        }

        public override Expression<Func<User, bool>> ToExpression()
        {
            return user => _ids.Contains(user.Id);
        }
    }
}
