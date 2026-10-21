using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rooms
{
    public class RoomAddressSpecification : Specification<Room>
    {
        private readonly string _address;

        public RoomAddressSpecification(string address)
        {
            _address = address.ToLower();
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Rental.Location.Address.ToLower().Contains(_address);
        }
    }
}
