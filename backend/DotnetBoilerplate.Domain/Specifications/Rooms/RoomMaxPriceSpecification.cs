using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rooms
{
    public class RoomMaxPriceSpecification : Specification<Room>
    {
        private readonly decimal _maxPrice;

        public RoomMaxPriceSpecification(decimal maxPrice)
        {
            _maxPrice = maxPrice;
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Price <= _maxPrice;
        }
    }
}
