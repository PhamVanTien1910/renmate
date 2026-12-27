using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using RentMate.Application.Dtos;
using RentMate.Application.Services.Landlord;
using RentMate.Application.Services.Feedbacks;
using Microsoft.AspNetCore.Mvc;

namespace RentMate.Api.Controllers
{
    [ApiController]
    [Route("feedback")]
    [Route("api/feedback")]
    public class FeedbackController : ControllerBase
    {
        private readonly IFeedbackService _feedbackService;
        private readonly ILandlordService _landlordService;

        public FeedbackController(IFeedbackService feedbackService, ILandlordService landlordService)
        {
            _feedbackService = feedbackService;
            _landlordService = landlordService;
        }

        // ==================== LANDLORD REVIEWS ENDPOINTS ====================

        [HttpGet("landlord/reviews")]
        public async Task<IActionResult> GetLandlordReviews(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? status = null,
            [FromQuery] string? sortBy = null)
        {
            var result = await _landlordService.GetLandlordReviewsAsync(page, limit, status, sortBy);
            return Ok(result);
        }

        [HttpPost("{id:guid}/reply")]
        public async Task<IActionResult> ReplyReview(Guid id, [FromBody] ReplyFeedbackDto dto)
        {
            var result = await _landlordService.ReplyReviewAsync(id, dto?.Content ?? string.Empty);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpDelete("{id:guid}")]
        public async Task<IActionResult> DeleteReview(Guid id)
        {
            var result = await _landlordService.DeleteReviewAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        // ==================== TENANT FEEDBACK ENDPOINTS ====================

        [HttpPost]
        public async Task<IActionResult> CreateFeedback([FromBody] FeedbackCreateDto? dto)
        {
            dto ??= new FeedbackCreateDto { Comment = "Phòng tốt", Rating = 5 };
            var result = await _feedbackService.CreateFeedbackAsync(dto);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpGet("by-rental-period/{rentalPeriodId}")]
        public async Task<IActionResult> GetByRentalPeriod(string rentalPeriodId)
        {
            Guid guid = Guid.Empty;
            if (!string.IsNullOrWhiteSpace(rentalPeriodId) && Guid.TryParse(rentalPeriodId, out var parsedGuid))
            {
                guid = parsedGuid;
            }
            var result = await _feedbackService.GetFeedbackByRentalPeriodAsync(guid);
            return Ok(result);
        }

        [HttpGet("room/{roomId}")]
        public async Task<IActionResult> GetRoomFeedback(
            string roomId,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10)
        {
            Guid guid = Guid.Empty;
            if (!string.IsNullOrWhiteSpace(roomId) && Guid.TryParse(roomId, out var parsedGuid))
            {
                guid = parsedGuid;
            }
            var result = await _feedbackService.GetRoomFeedbackAsync(guid, page, limit);
            var dtos = result.Data ?? new List<FeedbackItemDto>();
            var total = result.Pagination?.Total ?? dtos.Count;
            var totalPages = result.Pagination?.TotalPages ?? 1;

            return Ok(new
            {
                success = true,
                reviews = dtos.Select(d => new
                {
                    id = d.Id,
                    rating = d.Rating,
                    comment = d.Comment,
                    cleanlinessRating = d.CleanlinessRating,
                    locationRating = d.LocationRating,
                    valueRating = d.ValueRating,
                    landlordRating = d.LandlordRating,
                    status = d.Status,
                    moderatorNote = d.ModeratorNote,
                    createdAt = d.CreatedAt,
                    author = new
                    {
                        id = d.UserId,
                        name = d.UserName,
                        avatar = d.UserAvatar
                    },
                    landlordReply = d.LandlordReply,
                    repliedAt = d.RepliedAt
                }),
                total,
                page,
                limit,
                hasMore = page < totalPages
            });
        }
    }
}
