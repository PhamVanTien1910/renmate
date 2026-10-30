using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Messages
{
    // One-to-one chat between users (REST only; there is no realtime socket server).
    public interface IMessageService
    {
        Task<ApiResponse<ChatMessageDto>> SendMessageAsync(SendMessageDto dto);
        Task<ApiResponse<List<ConversationItemDto>>> GetConversationsAsync();
        Task<ApiResponse<ChatThreadDto>> GetThreadAsync(Guid peerId, int limit, string? before);
    }
}
