using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Favorites
{
    public class FavoriteRoomByUserAndRoomSpecification : Specification<FavoriteRoom>
    {
        private readonly Guid _userId;
        private readonly Guid _roomId;

        public FavoriteRoomByUserAndRoomSpecification(Guid userId, Guid roomId)
        {
            _userId = userId;
            _roomId = roomId;
        }

        public override Expression<Func<FavoriteRoom, bool>> ToExpression()
        {
            return favorite => favorite.UserId == _userId && favorite.RoomId == _roomId;
        }
    }
}
