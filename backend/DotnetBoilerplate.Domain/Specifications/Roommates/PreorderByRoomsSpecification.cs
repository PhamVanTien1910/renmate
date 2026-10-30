using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Roommates
{
    // Preorders on any of the given rooms.
    public class PreorderByRoomsSpecification : Specification<Preorder>
    {
        private readonly List<Guid> _roomIds;

        public PreorderByRoomsSpecification(IEnumerable<Guid> roomIds)
        {
            _roomIds = roomIds.Distinct().ToList();
        }

        public override Expression<Func<Preorder, bool>> ToExpression()
        {
            return preorder => _roomIds.Contains(preorder.RoomId);
        }
    }
}
