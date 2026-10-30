using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Rooms
{
    public class RoomAvailableSpecification : Specification<Room>
    {
        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Status == RoomStatusEnum.AVAILABLE;
        }
    }
}
