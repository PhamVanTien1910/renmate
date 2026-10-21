using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Rooms
{
    /// <summary>Matches title, room name, description or address.</summary>
    public class RoomKeywordSpecification : Specification<Room>
    {
        private readonly string _keyword;

        public RoomKeywordSpecification(string keyword)
        {
            _keyword = keyword.ToLower();
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Title.ToLower().Contains(_keyword)
                        || room.RoomName.ToLower().Contains(_keyword)
                        || (room.Description != null && room.Description.ToLower().Contains(_keyword))
                        || room.Rental.Location.Address.ToLower().Contains(_keyword);
        }
    }
}
