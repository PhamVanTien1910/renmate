using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Rooms
{
    public class RoomMinAreaSpecification : Specification<Room>
    {
        private readonly decimal _minArea;

        public RoomMinAreaSpecification(decimal minArea)
        {
            _minArea = minArea;
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.SizeM2 != null && room.SizeM2 >= _minArea;
        }
    }
}
