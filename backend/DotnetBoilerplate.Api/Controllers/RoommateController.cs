using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Roommates;
using Microsoft.AspNetCore.Mvc;
using System.Text.Json;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("roommate")]
    [Route("api/roommate")]
    public class RoommateController : ControllerBase
    {
        private const int PeopleYouMayKnowLimit = 6;

        private readonly IRoommateService _roommateService;
        private readonly IRoommateRatingService _ratingService;
        private readonly IRoommateSearchService _searchService;

        public RoommateController(IRoommateService roommateService, IRoommateRatingService ratingService, IRoommateSearchService searchService)
        {
            _roommateService = roommateService;
            _ratingService = ratingService;
            _searchService = searchService;
        }

        [HttpGet("search")]
        public async Task<IActionResult> Search([FromQuery] string? q, [FromQuery] int limit = 10)
        {
            var result = await _searchService.SearchRoommatesAsync(q, limit);
            return Ok(result);
        }

        [HttpGet("top-searchers-by-area")]
        public async Task<IActionResult> GetTopSearchersByArea([FromQuery] string? area, [FromQuery] int limit = 10)
        {
            var result = await _searchService.GetTopSearchersByAreaAsync(area, limit);
            return Ok(result);
        }

        [HttpGet("/rooms/{roomId:guid}/search-roommate")]
        [HttpGet("/api/rooms/{roomId:guid}/search-roommate")]
        public async Task<IActionResult> GetRoomForRoommateSearch(Guid roomId)
        {
            var result = await _searchService.GetRoomForRoommateSearchAsync(roomId);
            return Ok(result);
        }

        [HttpGet("suggestions")]
        public async Task<IActionResult> GetSuggestions([FromQuery] int limit = 20, [FromQuery] string? weights = null)
        {
            var result = await _searchService.GetSuggestionsAsync(limit, ParseWeights(weights));
            return Ok(result);
        }

        [HttpGet("matches")]
        public async Task<IActionResult> GetMatches()
        {
            var result = await _roommateService.GetRoommateMatchesAsync();
            return Ok(result);
        }

        [HttpPost("request/{targetId}")]
        public async Task<IActionResult> SendRequest(string targetId)
        {
            Guid guid = Guid.Empty;
            if (!string.IsNullOrWhiteSpace(targetId) && Guid.TryParse(targetId, out var parsedGuid))
            {
                guid = parsedGuid;
            }
            var result = await _roommateService.SendRoommateRequestAsync(guid);
            return Ok(result);
        }

        [HttpPatch("matches/{matchId}")]
        [HttpPut("matches/{matchId}")]
        public async Task<IActionResult> UpdateMatchStatus(string matchId, [FromBody] MatchStatusUpdateDto? dto)
        {
            Guid guid = Guid.Empty;
            if (!string.IsNullOrWhiteSpace(matchId) && Guid.TryParse(matchId, out var parsedGuid))
            {
                guid = parsedGuid;
            }
            var status = dto?.Status ?? "ACCEPTED";
            var result = await _roommateService.UpdateRoommateMatchStatusAsync(guid, status);
            return Ok(result);
        }

        [HttpGet("profile/{userId}")]
        public async Task<IActionResult> GetProfile(string userId)
        {
            Guid guid = Guid.Empty;
            if (!string.IsNullOrWhiteSpace(userId) && Guid.TryParse(userId, out var parsedGuid))
            {
                guid = parsedGuid;
            }
            var result = await _roommateService.GetRoommateProfileAsync(guid);
            if (!result.Success)
            {
                return NotFound(result);
            }
            return Ok(result);
        }

        [HttpGet("people-you-may-know")]
        public async Task<IActionResult> GetPeopleYouMayKnow()
        {
            var result = await _searchService.GetSuggestionsAsync(PeopleYouMayKnowLimit, null);
            return Ok(result);
        }

        [HttpGet("my-active-rooms")]
        public async Task<IActionResult> GetMyActiveRooms()
        {
            var result = await _roommateService.GetMyActiveRoomsAsync();
            return Ok(result);
        }

        [HttpPost("invite-room/{targetUserId}")]
        public async Task<IActionResult> InviteRoommate(string targetUserId, [FromBody] InviteRoomDto? dto)
        {
            Guid targetGuid = Guid.Empty;
            if (!string.IsNullOrWhiteSpace(targetUserId) && Guid.TryParse(targetUserId, out var parsedGuid))
            {
                targetGuid = parsedGuid;
            }
            var result = await _roommateService.InviteRoommateAsync(targetGuid, dto?.RoomId);
            return Ok(result);
        }

        [HttpPost("experiences")]
        public async Task<IActionResult> CreateRating([FromBody] RoommateRatingDto dto)
        {
            var result = await _ratingService.CreateRoommateRatingAsync(dto);
            return Ok(result);
        }

        [HttpGet("experiences/check")]
        public async Task<IActionResult> CheckRating([FromQuery] Guid targetId, [FromQuery] Guid rentalPeriodId)
        {
            var result = await _ratingService.CheckRoommateRatingAsync(targetId, rentalPeriodId);
            return Ok(result);
        }

        // ?weights={"smoking":8,"pets_allowed":0,...} – malformed input falls back to default weights
        private static IReadOnlyDictionary<string, decimal>? ParseWeights(string? weights)
        {
            if (string.IsNullOrWhiteSpace(weights)) return null;
            try
            {
                return JsonSerializer.Deserialize<Dictionary<string, decimal>>(weights);
            }
            catch (JsonException)
            {
                return null;
            }
        }
    }

    public class MatchStatusUpdateDto
    {
        public string Status { get; set; } = "ACCEPTED";
    }

    public class InviteRoomDto
    {
        public string? RoomId { get; set; }
    }
}
