using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Lifestyles
{
    public class InterestByNameSpecification : Specification<Interest>
    {
        private readonly string _name;

        public InterestByNameSpecification(string name)
        {
            _name = name;
        }

        public override Expression<Func<Interest, bool>> ToExpression()
        {
            return interest => interest.Name == _name;
        }
    }
}
