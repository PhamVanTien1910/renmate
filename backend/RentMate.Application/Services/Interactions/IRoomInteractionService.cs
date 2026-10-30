using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Interactions
{
    public interface IRoomInteractionService
    {
        Task<ApiResponse<object>> RecordInteractionAsync(InteractionDto dto);
    }
}
