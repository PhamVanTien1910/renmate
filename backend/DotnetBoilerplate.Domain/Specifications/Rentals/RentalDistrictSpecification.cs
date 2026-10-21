using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rentals
{
    public class RentalDistrictSpecification : Specification<Rental>
    {
        private readonly string _district;

        public RentalDistrictSpecification(string district)
        {
            _district = district.ToLower();
        }

        public override Expression<Func<Rental, bool>> ToExpression()
        {
            return rental => rental.Location.District.ToLower().Contains(_district);
        }
    }
}
