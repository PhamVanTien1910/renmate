using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Favorites
{
    public class FavoriteRoomByUserSpecification : Specification<FavoriteRoom>
    {
        private readonly Guid _userId;

        public FavoriteRoomByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<FavoriteRoom, bool>> ToExpression()
        {
            return favorite => favorite.UserId == _userId;
        }
    }
}
