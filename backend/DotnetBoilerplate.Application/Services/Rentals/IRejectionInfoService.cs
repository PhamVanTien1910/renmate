using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Rentals
{
    /// <summary>Landlord reads why a moderator rejected one of their rentals / rooms.</summary>
    public interface IRejectionInfoService
    {
        /// <summary>GET /rentals/rejection-info?targetType=RENTAL|ROOM&amp;targetId=...</summary>
        Task<ApiResponse<ModerationRejectionInfoDto>> GetRejectionInfoAsync(string? targetType, Guid? targetId);
    }
}
