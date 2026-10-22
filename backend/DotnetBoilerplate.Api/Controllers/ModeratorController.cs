using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Moderation;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("moderator")]
    [Route("api/moderator")]
    public class ModeratorController : ControllerBase
    {
        private readonly IModerationService _moderationService;

        public ModeratorController(IModerationService moderationService)
        {
            _moderationService = moderationService;
        }

        // ==========================================
        // 1. ROOM POSTS
        // ==========================================

        [HttpGet("rooms")]
        public async Task<IActionResult> GetRoomsForModeration([FromQuery] string? status = null)
        {
            var result = await _moderationService.GetRoomsForModerationAsync(status);
            return Ok(result);
        }

        [HttpPut("rooms/{roomPostId:guid}/moderate")]
        public async Task<IActionResult> ModerateRoomPost(Guid roomPostId, [FromBody] ModerateRoomPostRequestDto request)
        {
            var result = await _moderationService.ModerateRoomPostAsync(roomPostId, request);
            return Ok(result);
        }

        /// <summary>Room-management variant used by room-post-storage.ts (returns the room post).</summary>
        [HttpPut("/rooms/{roomPostId:guid}/moderate")]
        [HttpPut("/api/rooms/{roomPostId:guid}/moderate")]
        public async Task<IActionResult> ModerateRoom(Guid roomPostId, [FromBody] ModerateRoomPostRequestDto request)
        {
            var result = await _moderationService.ModerateRoomAsync(roomPostId, request);
            return Ok(result);
        }

        // ==========================================
        // 2. RENTALS
        // ==========================================

        [HttpGet("rentals/moderation")]
        public async Task<IActionResult> GetRentalsForModeration()
        {
            var result = await _moderationService.GetRentalsForModerationAsync();
            return Ok(result);
        }

        [HttpPatch("rentals/{rentalId:guid}/status")]
        [HttpPut("rentals/{rentalId:guid}/status")]
        public async Task<IActionResult> ModerateRentalStatus(Guid rentalId, [FromBody] ModerateRentalStatusRequestDto request)
        {
            var result = await _moderationService.ModerateRentalStatusAsync(rentalId, request);
            return Ok(result);
        }

        // ==========================================
        // 3. OVERVIEW
        // ==========================================

        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview()
        {
            var result = await _moderationService.GetOverviewAsync();
            return Ok(result);
        }

        // ==========================================
        // 4. REPORTS
        // ==========================================

        [HttpGet("reports")]
        [HttpGet("/reports")]
        [HttpGet("/api/reports")]
        public async Task<IActionResult> GetReports(
            [FromQuery] string? status = null,
            [FromQuery] string? targetType = null,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 20)
        {
            var result = await _moderationService.GetReportsAsync(status, targetType, page, limit);
            return Ok(result);
        }

        [HttpPatch("reports/{reportId:guid}")]
        [HttpPatch("/reports/{reportId:guid}")]
        [HttpPatch("/api/reports/{reportId:guid}")]
        public async Task<IActionResult> HandleReport(Guid reportId, [FromBody] HandleReportRequestDto request)
        {
            var result = await _moderationService.HandleReportAsync(reportId, request);
            return Ok(result);
        }

        // ==========================================
        // 5. REVIEWS (FEEDBACK)
        // ==========================================

        [HttpGet("reviews")]
        public async Task<IActionResult> GetReviews(
            [FromQuery] string? status = null,
            [FromQuery] Guid? roomId = null,
            [FromQuery] Guid? tenantId = null,
            [FromQuery] DateTime? dateFrom = null,
            [FromQuery] DateTime? dateTo = null,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 20)
        {
            var result = await _moderationService.GetReviewsAsync(status, roomId, tenantId, dateFrom, dateTo, page, limit);
            return Ok(result);
        }

        [HttpGet("reviews/{reviewId:guid}")]
        public async Task<IActionResult> GetReviewDetail(Guid reviewId)
        {
            var result = await _moderationService.GetReviewDetailAsync(reviewId);
            return Ok(result);
        }

        [HttpPatch("reviews/{reviewId:guid}")]
        public async Task<IActionResult> ModerateReview(Guid reviewId, [FromBody] ModerateReviewRequestDto request)
        {
            var result = await _moderationService.ModerateReviewAsync(reviewId, request);
            return Ok(result);
        }

        // ==========================================
        // 6. MODERATION QUEUE
        // ==========================================

        [HttpGet("queue")]
        public async Task<IActionResult> GetQueue(
            [FromQuery] string? status = null,
            [FromQuery] string? priority = null,
            [FromQuery] string? category = null,
            [FromQuery] Guid? assignedTo = null,
            [FromQuery] string? sortBy = "desc",
            [FromQuery] int page = 1,
            [FromQuery] int limit = 20)
        {
            var result = await _moderationService.GetQueueAsync(status, priority, category, assignedTo, sortBy, page, limit);
            return Ok(result);
        }

        [HttpGet("queue/activity")]
        public async Task<IActionResult> GetQueueActivity(
            [FromQuery] string? action = null,
            [FromQuery] Guid? moderatorId = null,
            [FromQuery] DateTime? dateFrom = null,
            [FromQuery] DateTime? dateTo = null,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 20)
        {
            var result = await _moderationService.GetQueueActivityAsync(action, moderatorId, dateFrom, dateTo, page, limit);
            return Ok(result);
        }

        [HttpGet("queue/check")]
        public async Task<IActionResult> CheckQueue([FromQuery] string? targetType, [FromQuery] string? targetId)
        {
            var result = await _moderationService.CheckQueueAsync(targetType, targetId);
            return Ok(result);
        }

        [HttpPatch("queue/{queueItemId:guid}/assign")]
        public async Task<IActionResult> AssignQueueItem(Guid queueItemId, [FromBody] AssignQueueItemRequestDto? request)
        {
            var result = await _moderationService.AssignQueueItemAsync(queueItemId, request);
            return Ok(result);
        }

        [HttpPatch("queue/{queueItemId:guid}/release")]
        public async Task<IActionResult> ReleaseQueueItem(Guid queueItemId)
        {
            var result = await _moderationService.ReleaseQueueItemAsync(queueItemId);
            return Ok(result);
        }

        // ==========================================
        // 7. LOGS / KPI / MODERATORS
        // ==========================================

        [HttpGet("logs")]
        public async Task<IActionResult> GetLogs(
            [FromQuery] string? targetType = null,
            [FromQuery] string? action = null,
            [FromQuery] Guid? moderatorId = null,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 20)
        {
            var result = await _moderationService.GetLogsAsync(targetType, action, moderatorId, page, limit);
            return Ok(result);
        }

        [HttpGet("kpi")]
        public async Task<IActionResult> GetKpi([FromQuery] int days = 30)
        {
            var result = await _moderationService.GetKpiAsync(days);
            return Ok(result);
        }

        [HttpGet("moderators")]
        public async Task<IActionResult> GetModerators()
        {
            var result = await _moderationService.GetModeratorsAsync();
            return Ok(result);
        }

        // ==========================================
        // 8. USERS (TENANT / LANDLORD)
        // ==========================================

        [HttpGet("users")]
        public async Task<IActionResult> GetUsers(
            [FromQuery] string? role = null,
            [FromQuery] string? status = null,
            [FromQuery] string? search = null,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10)
        {
            var result = await _moderationService.GetUsersAsync(role, status, search, page, limit);
            return Ok(result);
        }

        [HttpGet("users/{userId:guid}")]
        public async Task<IActionResult> GetUserDetail(Guid userId)
        {
            var result = await _moderationService.GetUserDetailAsync(userId);
            return Ok(result);
        }

        [HttpPatch("users/{userId:guid}/status")]
        public async Task<IActionResult> UpdateUserStatus(Guid userId, [FromBody] ModeratorUpdateUserStatusRequestDto request)
        {
            var result = await _moderationService.UpdateUserStatusAsync(userId, request);
            return Ok(result);
        }
    }
}
