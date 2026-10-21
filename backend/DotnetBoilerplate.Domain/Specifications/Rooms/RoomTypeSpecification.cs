using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rooms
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
