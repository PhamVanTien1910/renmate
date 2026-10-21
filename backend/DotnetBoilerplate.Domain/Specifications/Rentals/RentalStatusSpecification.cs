using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rentals
{
    public class RentalStatusSpecification : Specification<Rental>
    {
        private readonly RentalStatusEnum _status;

        public RentalStatusSpecification(RentalStatusEnum status)
        {
            _status = status;
        }

        public override Expression<Func<Rental, bool>> ToExpression()
        {
            return rental => rental.Status == _status;
        }
    }
}
