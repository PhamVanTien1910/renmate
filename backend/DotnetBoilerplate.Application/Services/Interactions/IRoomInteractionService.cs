using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Interactions
{
    public interface IRoomInteractionService
    {
        Task<ApiResponse<object>> RecordInteractionAsync(InteractionDto dto);
    }
}
