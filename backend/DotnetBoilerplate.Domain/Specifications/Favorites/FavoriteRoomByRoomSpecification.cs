using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Favorites
{
    public class FavoriteRoomByRoomSpecification : Specification<FavoriteRoom>
    {
        private readonly Guid _roomId;

        public FavoriteRoomByRoomSpecification(Guid roomId)
        {
            _roomId = roomId;
        }

        public override Expression<Func<FavoriteRoom, bool>> ToExpression()
        {
            return favorite => favorite.RoomId == _roomId;
        }
    }
}
