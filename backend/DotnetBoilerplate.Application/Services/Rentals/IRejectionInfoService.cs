using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Rentals
{
    // Landlord reads why a moderator rejected one of their rentals / rooms.
    public interface IRejectionInfoService
    {
        // GET /rentals/rejection-info?targetType=RENTAL|ROOM&targetId=...
        Task<ApiResponse<ModerationRejectionInfoDto>> GetRejectionInfoAsync(string? targetType, Guid? targetId);
    }
}
