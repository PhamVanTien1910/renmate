using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    // Roommate discovery by free-text query, by area activity, and room views from roommate search.
    public interface IRoommateSearchService
    {
        // Same-gender active tenants ranked by weighted lifestyle compatibility with the current user.
        Task<ApiResponse<List<RoommateSuggestionItemDto>>> GetSuggestionsAsync(int limit, IReadOnlyDictionary<string, decimal>? weights);

        // VIP-only natural-language roommate search (keyword/rule based, no external AI).
        Task<ApiResponse<List<RoommateSearchResultDto>>> SearchRoommatesAsync(string? query, int limit);

        // Tenants most active (views, favorites, preorders) on rooms in an area.
        Task<AreaSearchersResponse> GetTopSearchersByAreaAsync(string? area, int limit);

        // Room detail opened from roommate search; records a view for the area activity ranking.
        Task<ApiResponse<RoomDetailDto>> GetRoomForRoommateSearchAsync(Guid roomId);
    }
}
