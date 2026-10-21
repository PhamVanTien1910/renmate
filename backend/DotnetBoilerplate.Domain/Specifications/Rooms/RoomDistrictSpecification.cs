using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rooms
{
    public class RoomDistrictSpecification : Specification<Room>
    {
        private readonly string _district;

        public RoomDistrictSpecification(string district)
        {
            _district = district.ToLower();
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Rental.Location.District.ToLower().Contains(_district);
        }
    }
}
