using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Preorders
{
    public class PreorderByRoomSpecification : Specification<Preorder>
    {
        private readonly Guid _roomId;

        public PreorderByRoomSpecification(Guid roomId)
        {
            _roomId = roomId;
        }

        public override Expression<Func<Preorder, bool>> ToExpression()
        {
            return preorder => preorder.RoomId == _roomId;
        }
    }
}
