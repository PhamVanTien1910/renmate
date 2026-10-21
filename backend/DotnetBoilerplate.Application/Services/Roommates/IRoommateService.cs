using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    /// <summary>Roommate discovery, match requests and room invitations.</summary>
    public interface IRoommateService
    {
        Task<ApiResponse<List<RoommateSuggestionDto>>> GetRoommateSuggestionsAsync(int limit);
        Task<ApiResponse<List<RoommateSuggestionDto>>> GetPeopleYouMayKnowAsync();
        Task<ApiResponse<RoommateSuggestionDto>> GetRoommateProfileAsync(Guid userId);
        Task<ApiResponse<List<RoommateMatchDto>>> GetRoommateMatchesAsync();
        Task<ApiResponse<object>> SendRoommateRequestAsync(Guid targetId);
        Task<ApiResponse<object>> UpdateRoommateMatchStatusAsync(Guid matchId, string status);
        Task<ApiResponse<List<ActiveRoomItemDto>>> GetMyActiveRoomsAsync();
        Task<ApiResponse<object>> InviteRoommateAsync(Guid targetUserId, string? roomId);
    }
}
