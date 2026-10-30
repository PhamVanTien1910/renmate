using DotnetBoilerplate.Application.Dtos;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Search
{
    // Image / voice entry points of the room search page.
    public interface IRoomSearchService
    {
        // POST /search/by-image (VIP). No vision model is configured: ranks rooms by filters + text hint.
        Task<SearchApiResponse<List<ImageSearchRoomItemDto>>> SearchByImageAsync(IFormFile? file, ImageSearchRequestDto request);

        // GET /search/by-text: ranks rooms by keyword overlap (no text-to-image model).
        Task<SearchApiResponse<List<ImageSearchRoomItemDto>>> SearchByTextAsync(string? q);

        // POST /search/transcribe. No speech-to-text provider is configured: always 503.
        Task<ApiResponse<object>> TranscribeAsync(IFormFile? file);
    }
}
