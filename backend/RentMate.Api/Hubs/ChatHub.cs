using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using RentMate.Application.Services.Messages;

namespace RentMate.Api.Hubs
{
    [Authorize]
    public class ChatHub : Hub
    {
        private readonly IConnectionTracker _connectionTracker;
        private readonly IMessageService _messageService;

        public ChatHub(IConnectionTracker connectionTracker, IMessageService messageService)
        {
            _connectionTracker = connectionTracker;
            _messageService = messageService;
        }

        public static string UserGroup(Guid userId) => $"user:{userId:D}";

        public override async Task OnConnectedAsync()
        {
            var userId = GetUserId();
            if (userId is null)
            {
                Context.Abort();
                return;
            }

            await Groups.AddToGroupAsync(Context.ConnectionId, UserGroup(userId.Value));
            var becameOnline = _connectionTracker.UserConnected(userId.Value, Context.ConnectionId);

            await Clients.Caller.SendAsync("OnlineUsers", _connectionTracker.GetOnlineUsers());
            if (becameOnline)
            {
                await Clients.Others.SendAsync("PresenceChanged", new { userId = userId.Value, online = true });
            }

            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            var userId = GetUserId();
            if (userId is not null)
            {
                var wentOffline = _connectionTracker.UserDisconnected(userId.Value, Context.ConnectionId);
                if (wentOffline)
                {
                    await Clients.Others.SendAsync("PresenceChanged", new { userId = userId.Value, online = false });
                }
            }

            await base.OnDisconnectedAsync(exception);
        }

        public async Task SendTyping(Guid toUserId)
        {
            var fromUserId = GetUserId();
            if (fromUserId is null || toUserId == Guid.Empty || toUserId == fromUserId.Value)
            {
                return;
            }

            await Clients.Group(UserGroup(toUserId)).SendAsync("UserTyping", new { fromUserId = fromUserId.Value });
        }

        public async Task StopTyping(Guid toUserId)
        {
            var fromUserId = GetUserId();
            if (fromUserId is null || toUserId == Guid.Empty || toUserId == fromUserId.Value)
            {
                return;
            }

            await Clients.Group(UserGroup(toUserId)).SendAsync("UserStoppedTyping", new { fromUserId = fromUserId.Value });
        }

        public async Task MarkAsRead(Guid peerId)
        {
            var readerId = GetUserId();
            if (readerId is null || peerId == Guid.Empty || peerId == readerId.Value)
            {
                return;
            }

            await _messageService.MarkThreadReadAsync(readerId.Value, peerId);
        }

        private Guid? GetUserId()
        {
            var claim = Context.User?.FindFirst("user_id")?.Value
                     ?? Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                     ?? Context.User?.FindFirst("sub")?.Value
                     ?? Context.User?.FindFirst("id")?.Value;
            return Guid.TryParse(claim, out var guid) ? guid : null;
        }
    }
}
