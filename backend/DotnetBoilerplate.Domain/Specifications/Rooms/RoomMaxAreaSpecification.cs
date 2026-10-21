using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rooms
{
    public class RoomMaxAreaSpecification : Specification<Room>
    {
        private readonly decimal _maxArea;

        public RoomMaxAreaSpecification(decimal maxArea)
        {
            _maxArea = maxArea;
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.SizeM2 != null && room.SizeM2 <= _maxArea;
        }
    }
}
