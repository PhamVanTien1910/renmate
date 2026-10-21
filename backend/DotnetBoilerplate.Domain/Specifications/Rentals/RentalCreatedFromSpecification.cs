using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rentals
{
    public class RentalCreatedFromSpecification : Specification<Rental>
    {
        private readonly DateTime _from;

        public RentalCreatedFromSpecification(DateTime from)
        {
            _from = from;
        }

        public override Expression<Func<Rental, bool>> ToExpression()
        {
            return rental => rental.CreatedAt >= _from;
        }
    }
}
