using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Roommates
{
    // Favorites on any of the given rooms.
    public class FavoriteRoomByRoomsSpecification : Specification<FavoriteRoom>
    {
        private readonly List<Guid> _roomIds;

        public FavoriteRoomByRoomsSpecification(IEnumerable<Guid> roomIds)
        {
            _roomIds = roomIds.Distinct().ToList();
        }

        public override Expression<Func<FavoriteRoom, bool>> ToExpression()
        {
            return favorite => _roomIds.Contains(favorite.RoomId);
        }
    }
}
