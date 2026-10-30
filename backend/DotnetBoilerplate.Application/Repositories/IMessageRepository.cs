using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IMessageRepository : IBaseRepository<Message>
    {
        // The newest message of every conversation the user takes part in, newest first.
        Task<List<Message>> GetLatestPerConversationAsync(Guid userId);

        // Unread message count per sender for messages received by the user.
        Task<Dictionary<Guid, int>> CountUnreadBySenderAsync(Guid receiverId);

        // Marks every unread message from sender to receiver as READ; returns the number updated.
        Task<int> MarkAsReadAsync(Guid senderId, Guid receiverId);
    }
}
