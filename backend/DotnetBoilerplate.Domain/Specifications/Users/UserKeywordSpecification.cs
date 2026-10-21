using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Users
{
    /// <summary>Matches full name, email or phone.</summary>
    public class UserKeywordSpecification : Specification<User>
    {
        private readonly string _keyword;

        public UserKeywordSpecification(string keyword)
        {
            _keyword = keyword.ToLower();
        }

        public override Expression<Func<User, bool>> ToExpression()
        {
            return user => user.FullName.ToLower().Contains(_keyword)
                        || user.Email.ToLower().Contains(_keyword)
                        || (user.Phone != null && user.Phone.Contains(_keyword));
        }
    }
}
