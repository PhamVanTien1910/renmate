using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Rooms
{
    public class RoomTypeSpecification : Specification<Room>
    {
        private readonly RoomTypeEnum _roomType;

        public RoomTypeSpecification(RoomTypeEnum roomType)
        {
            _roomType = roomType;
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.RoomType == _roomType;
        }
    }
}
