using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Roommates
{
    /// <summary>Rooms whose rental location (district, city or address) contains the area text.</summary>
    public class RoomInAreaSpecification : Specification<Room>
    {
        private readonly string _area;

        public RoomInAreaSpecification(string area)
        {
            _area = area.Trim().ToLower();
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Rental.Location.District.ToLower().Contains(_area)
                       || room.Rental.Location.City.ToLower().Contains(_area)
                       || room.Rental.Location.Address.ToLower().Contains(_area);
        }
    }
}
