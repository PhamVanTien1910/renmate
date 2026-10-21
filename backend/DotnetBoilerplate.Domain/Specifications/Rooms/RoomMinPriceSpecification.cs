using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rooms
{
    public class RoomMinPriceSpecification : Specification<Room>
    {
        private readonly decimal _minPrice;

        public RoomMinPriceSpecification(decimal minPrice)
        {
            _minPrice = minPrice;
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Price >= _minPrice;
        }
    }
}
