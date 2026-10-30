using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Roommates
{
    // Interactions on any of the given rooms.
    public class UserRoomInteractionByRoomsSpecification : Specification<UserRoomInteraction>
    {
        private readonly List<Guid> _roomIds;

        public UserRoomInteractionByRoomsSpecification(IEnumerable<Guid> roomIds)
        {
            _roomIds = roomIds.Distinct().ToList();
        }

        public override Expression<Func<UserRoomInteraction, bool>> ToExpression()
        {
            return interaction => _roomIds.Contains(interaction.RoomId);
        }
    }
}
