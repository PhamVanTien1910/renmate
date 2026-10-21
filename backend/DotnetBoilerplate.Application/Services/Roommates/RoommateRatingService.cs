using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications.Roommates;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    public class RoommateRatingService : IRoommateRatingService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IRoommateRatingRepository _ratingRepository;
        private readonly ICurrentUserService _currentUserService;

        public RoommateRatingService(IUnitOfWork unitOfWork, IRoommateRatingRepository ratingRepository, ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _ratingRepository = ratingRepository;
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

            await _ratingRepository.AddAsync(rating);
            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { ratingId = rating.Id }, "Đánh giá bạn cùng phòng thành công");
        }

        public async Task<ApiResponse<object>> CheckRoommateRatingAsync(Guid targetId, Guid rentalPeriodId)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var exists = await _ratingRepository.ExistsAsync(new RoommateRatingByReviewerSpecification(userId, targetId, rentalPeriodId));

            return ApiResponse<object>.Ok(new { hasRated = exists });
        }
    }
}
