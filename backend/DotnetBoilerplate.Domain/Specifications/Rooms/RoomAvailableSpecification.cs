using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rooms
{
    public class RoomAvailableSpecification : Specification<Room>
    {
        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Status == RoomStatusEnum.AVAILABLE;
        }
    }
}
