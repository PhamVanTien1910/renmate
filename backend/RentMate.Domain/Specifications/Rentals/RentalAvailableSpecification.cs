using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Rentals
{
    public class RentalAvailableSpecification : Specification<Rental>
    {
        public override Expression<Func<Rental, bool>> ToExpression()
        {
            return rental => rental.Status == RentalStatusEnum.AVAILABLE;
        }
    }
}
