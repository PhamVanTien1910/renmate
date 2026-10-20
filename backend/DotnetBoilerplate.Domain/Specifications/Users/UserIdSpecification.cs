using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Users
{
    public class UserIdSpecification : Specification<User>
    {
        private readonly Guid _id;

        public UserIdSpecification(Guid id)
        {
            _id = id;
        }

        public UserIdSpecification(string id)
        {
            if (Guid.TryParse(id, out var parsed))
            {
                _id = parsed;
            }
        }

        public UserIdSpecification(int id)
        {
            // For backward compatibility: convert int to a predictable guid
            _id = new Guid(id, 0, 0, new byte[8]);
        }

        public override Expression<Func<User, bool>> ToExpression()
        {
            return user => user.Id == _id;
        }
    }
}
