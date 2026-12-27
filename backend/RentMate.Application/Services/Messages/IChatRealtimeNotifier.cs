using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Messages
{
    public interface IChatRealtimeNotifier
    {
        Task NotifyNewMessageAsync(Guid senderId, Guid receiverId, ChatMessageDto senderMessage, ChatMessageDto receiverMessage);
        Task NotifyMessagesReadAsync(Guid readerId, Guid peerId);
    }
}
