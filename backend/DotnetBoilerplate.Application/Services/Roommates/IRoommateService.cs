using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    // Roommate profiles, match requests and room invitations (suggestions live in IRoommateSearchService).
    public interface IRoommateService
    {
        Task<ApiResponse<RoommateSuggestionDto>> GetRoommateProfileAsync(Guid userId);
        Task<ApiResponse<List<RoommateMatchDto>>> GetRoommateMatchesAsync();
        Task<ApiResponse<object>> SendRoommateRequestAsync(Guid targetId);
        Task<ApiResponse<object>> UpdateRoommateMatchStatusAsync(Guid matchId, string status);
        Task<ApiResponse<List<ActiveRoomItemDto>>> GetMyActiveRoomsAsync();
        Task<ApiResponse<object>> InviteRoommateAsync(Guid targetUserId, string? roomId);
    }
}
