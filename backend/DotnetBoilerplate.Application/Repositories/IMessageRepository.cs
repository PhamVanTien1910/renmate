using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IMessageRepository : IBaseRepository<Message>
    {
        /// <summary>The newest message of every conversation the user takes part in, newest first.</summary>
        Task<List<Message>> GetLatestPerConversationAsync(Guid userId);

        /// <summary>Unread message count per sender for messages received by the user.</summary>
        Task<Dictionary<Guid, int>> CountUnreadBySenderAsync(Guid receiverId);

        /// <summary>Marks every unread message from sender to receiver as READ; returns the number updated.</summary>
        Task<int> MarkAsReadAsync(Guid senderId, Guid receiverId);
    }
}
