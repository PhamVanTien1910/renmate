using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rooms
{
    public class RoomInRentalsSpecification : Specification<Room>
    {
        private readonly List<Guid> _rentalIds;

        public RoomInRentalsSpecification(List<Guid> rentalIds)
        {
            _rentalIds = rentalIds;
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => _rentalIds.Contains(room.RentalId);
        }
    }
}
