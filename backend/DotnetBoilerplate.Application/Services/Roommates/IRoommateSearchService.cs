using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    /// <summary>Roommate discovery by free-text query, by area activity, and room views from roommate search.</summary>
    public interface IRoommateSearchService
    {
        /// <summary>VIP-only natural-language roommate search (keyword/rule based, no external AI).</summary>
        Task<ApiResponse<List<RoommateSearchResultDto>>> SearchRoommatesAsync(string? query, int limit);

        /// <summary>Tenants most active (views, favorites, preorders) on rooms in an area.</summary>
        Task<AreaSearchersResponse> GetTopSearchersByAreaAsync(string? area, int limit);

        /// <summary>Room detail opened from roommate search; records a view for the area activity ranking.</summary>
        Task<ApiResponse<RoomDetailDto>> GetRoomForRoommateSearchAsync(Guid roomId);
    }
}
