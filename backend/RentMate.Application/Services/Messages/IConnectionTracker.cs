namespace RentMate.Application.Services.Messages
{
    public interface IConnectionTracker
    {
        bool UserConnected(Guid userId, string connectionId);
        bool UserDisconnected(Guid userId, string connectionId);
        bool IsOnline(Guid userId);
        IReadOnlyCollection<Guid> GetOnlineUsers();
    }
}
