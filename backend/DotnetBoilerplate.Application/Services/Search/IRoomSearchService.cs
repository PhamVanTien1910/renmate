using DotnetBoilerplate.Application.Dtos;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Search
{
    /// <summary>Image / voice entry points of the room search page.</summary>
    public interface IRoomSearchService
    {
        /// <summary>POST /search/by-image (VIP). No vision model is configured: ranks rooms by filters + text hint.</summary>
        Task<SearchApiResponse<List<ImageSearchRoomItemDto>>> SearchByImageAsync(IFormFile? file, ImageSearchRequestDto request);

        /// <summary>GET /search/by-text. No text-to-image model is configured: ranks rooms by keyword overlap with the description.</summary>
        Task<SearchApiResponse<List<ImageSearchRoomItemDto>>> SearchByTextAsync(string? q);

        /// <summary>POST /search/transcribe. No speech-to-text provider is configured: always 503.</summary>
        Task<ApiResponse<object>> TranscribeAsync(IFormFile? file);
    }
}
