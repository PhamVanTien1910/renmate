using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Rentals
{
    public class RentalCitySpecification : Specification<Rental>
    {
        private readonly string _city;

        public RentalCitySpecification(string city)
        {
            _city = city.ToLower();
        }

        public override Expression<Func<Rental, bool>> ToExpression()
        {
            return rental => rental.Location.City.ToLower().Contains(_city);
        }
    }
}
