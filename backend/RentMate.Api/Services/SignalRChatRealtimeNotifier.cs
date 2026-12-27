using Microsoft.AspNetCore.SignalR;
using RentMate.Api.Hubs;
using RentMate.Application.Dtos;
using RentMate.Application.Services.Messages;

namespace RentMate.Api.Services
{
    public class SignalRChatRealtimeNotifier : IChatRealtimeNotifier
    {
        private readonly IHubContext<ChatHub> _hubContext;

        public SignalRChatRealtimeNotifier(IHubContext<ChatHub> hubContext)
        {
            _hubContext = hubContext;
        }

        public async Task NotifyNewMessageAsync(
            Guid senderId,
            Guid receiverId,
            ChatMessageDto senderMessage,
            ChatMessageDto receiverMessage)
        {
            await Task.WhenAll(
                _hubContext.Clients.Group(ChatHub.UserGroup(receiverId)).SendAsync("ReceiveMessage", receiverMessage),
                _hubContext.Clients.Group(ChatHub.UserGroup(senderId)).SendAsync("MessageSent", senderMessage)
            );
        }

        public Task NotifyMessagesReadAsync(Guid readerId, Guid peerId)
        {
            return _hubContext.Clients
                .Group(ChatHub.UserGroup(peerId))
                .SendAsync("MessagesRead", new { byUserId = readerId });
        }
    }
}
