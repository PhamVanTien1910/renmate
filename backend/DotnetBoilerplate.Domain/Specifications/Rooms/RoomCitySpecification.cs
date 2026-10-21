using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rooms
{
    public class RoomCitySpecification : Specification<Room>
    {
        private readonly string _city;

        public RoomCitySpecification(string city)
        {
            _city = city.ToLower();
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Rental.Location.City.ToLower().Contains(_city);
        }
    }
}
