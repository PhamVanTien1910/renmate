using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.TenantReviews;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("tenant-reviews")]
    [Route("api/tenant-reviews")]
    public class TenantReviewsController : ControllerBase
    {
        private readonly ITenantReviewService _tenantReviewService;

        public TenantReviewsController(ITenantReviewService tenantReviewService)
        {
            _tenantReviewService = tenantReviewService;
        }

        [HttpPost]
        public async Task<IActionResult> CreateReview([FromBody] CreateTenantReviewDto dto)
        {
            var result = await _tenantReviewService.CreateReviewAsync(dto);
            return Ok(result);
        }

        [HttpGet("by-rental-period/{rentalPeriodId:guid}")]
        public async Task<IActionResult> GetByRentalPeriod(Guid rentalPeriodId)
        {
            var result = await _tenantReviewService.GetByRentalPeriodAsync(rentalPeriodId);
            return Ok(result);
        }

        [HttpGet("completed-rentals")]
        public async Task<IActionResult> GetCompletedRentals()
        {
            var result = await _tenantReviewService.GetCompletedRentalsAsync();
            return Ok(result);
        }

        [HttpGet("tenant/{tenantId:guid}")]
        public async Task<IActionResult> GetTenantReviews(Guid tenantId)
        {
            var result = await _tenantReviewService.GetReviewsForTenantAsync(tenantId);
            return Ok(result);
        }

        [HttpPost("{reviewId:guid}/reply")]
        public async Task<IActionResult> Reply(Guid reviewId, [FromBody] TenantReviewReplyDto dto)
        {
            var result = await _tenantReviewService.ReplyAsync(reviewId, dto);
            return Ok(result);
        }

        [HttpGet("moderation/pending")]
        public async Task<IActionResult> GetPending([FromQuery] int page = 1, [FromQuery] int limit = 10)
        {
            var result = await _tenantReviewService.GetPendingAsync(page, limit);
            return Ok(result);
        }

        [HttpPatch("{reviewId:guid}/status/{statusAction}")]
        public async Task<IActionResult> UpdateStatus(Guid reviewId, string statusAction, [FromBody] TenantReviewStatusDto? dto)
        {
            var result = await _tenantReviewService.UpdateStatusAsync(reviewId, statusAction, dto);
            return Ok(result);
        }
    }
}
