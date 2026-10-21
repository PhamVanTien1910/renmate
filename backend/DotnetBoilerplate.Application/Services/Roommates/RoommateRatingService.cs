using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Roommates;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Infrastructure.Services.Common;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Services.Roommates
{
    public class RoommateRatingService : IRoommateRatingService
    {
        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;

        public RoommateRatingService(DataContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<object>> CreateRoommateRatingAsync(RoommateRatingDto dto)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var rating = new RoommateRating
            {
                Id = Guid.NewGuid(),
                RentalPeriodId = dto.RentalPeriodId,
                ReviewerId = userId,
                TargetId = dto.TargetId,
                OverallRating = (short)Math.Clamp(dto.OverallRating, 1, 5),
                Comment = dto.Comment,
                CreatedAt = DateTime.UtcNow
            };

            await _context.RoommateRatings.AddAsync(rating);
            await _context.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { ratingId = rating.Id }, "Đánh giá bạn cùng phòng thành công");
        }

        public async Task<ApiResponse<object>> CheckRoommateRatingAsync(Guid targetId, Guid rentalPeriodId)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var exists = await _context.RoommateRatings.AnyAsync(r =>
                r.ReviewerId == userId && r.TargetId == targetId && r.RentalPeriodId == rentalPeriodId);

            return ApiResponse<object>.Ok(new { hasRated = exists });
        }
    }
}
