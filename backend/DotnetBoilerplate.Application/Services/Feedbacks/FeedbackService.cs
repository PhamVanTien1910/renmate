using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Feedbacks;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Infrastructure.Services.Common;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Services.Feedbacks
{
    public class FeedbackService : IFeedbackService
    {
        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;

        public FeedbackService(DataContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<object>> CreateFeedbackAsync(FeedbackCreateDto dto)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var requestedPeriodId = ParseNonEmptyGuid(dto.RentalPeriodId);
            var roomId = ParseNonEmptyGuid(dto.RoomId) ?? await ResolveRoomIdAsync(requestedPeriodId);
            var rentalPeriodId = requestedPeriodId ?? await FindLatestPeriodIdAsync(userId, roomId);

            var feedback = await _context.Feedbacks.FirstOrDefaultAsync(f => f.UserId == userId && f.RoomId == roomId);
            var isUpdate = feedback != null;

            if (feedback == null)
            {
                feedback = new Feedback
                {
                    Id = Guid.NewGuid(),
                    RentalPeriodId = rentalPeriodId,
                    RoomId = roomId,
                    UserId = userId,
                    CreatedAt = DateTime.UtcNow
                };
                await _context.Feedbacks.AddAsync(feedback);
            }
            else if (rentalPeriodId.HasValue)
            {
                feedback.RentalPeriodId = rentalPeriodId.Value;
            }

            feedback.Rating = (short)Math.Clamp((int)dto.Rating, 1, 5);
            feedback.Comment = dto.Comment;
            feedback.CleanlinessRating = dto.CleanlinessRating;
            feedback.LocationRating = dto.LocationRating;
            feedback.ValueRating = dto.ValueRating;
            feedback.LandlordRating = dto.LandlordRating;
            feedback.Status = ReviewStatusEnum.APPROVED;
            feedback.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return ApiResponse<object>.Ok(new
            {
                id = feedback.Id,
                feedbackId = feedback.Id,
                status = "APPROVED",
                rating = feedback.Rating,
                comment = feedback.Comment,
                cleanlinessRating = feedback.CleanlinessRating,
                locationRating = feedback.LocationRating,
                valueRating = feedback.ValueRating,
                landlordRating = feedback.LandlordRating,
                createdAt = feedback.CreatedAt
            }, isUpdate ? "Cập nhật đánh giá thành công" : "Gửi đánh giá thành công");
        }

        public async Task<ApiResponse<FeedbackItemDto>> GetFeedbackByRentalPeriodAsync(Guid rentalPeriodId)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            Feedback? f = null;

            // Lookup order: by period (own, then any) → by the period's room (own, then any) → latest (own, then any)
            if (rentalPeriodId != Guid.Empty)
            {
                f = await FindPreferringOwnAsync(fb => fb.RentalPeriodId == rentalPeriodId, userId);

                if (f == null)
                {
                    var period = await _context.RoomRentalPeriods.FindAsync(rentalPeriodId);
                    if (period != null)
                    {
                        f = await FindPreferringOwnAsync(fb => fb.RoomId == period.RoomId, userId);
                    }
                }
            }

            f ??= await FeedbacksWithUser()
                    .Where(fb => fb.UserId == userId)
                    .OrderByDescending(fb => fb.CreatedAt)
                    .FirstOrDefaultAsync()
               ?? await FeedbacksWithUser()
                    .OrderByDescending(fb => fb.CreatedAt)
                    .FirstOrDefaultAsync();

            if (f == null)
            {
                return ApiResponse<FeedbackItemDto>.Ok(null!);
            }

            return ApiResponse<FeedbackItemDto>.Ok(f.ToFeedbackItemDto("Người thuê ẩn danh"));
        }

        public async Task<ApiResponse<List<FeedbackItemDto>>> GetRoomFeedbackAsync(Guid roomId, int page, int limit)
        {
            if (roomId == Guid.Empty)
            {
                var firstRoom = await _context.Rooms.FirstOrDefaultAsync();
                if (firstRoom != null) roomId = firstRoom.Id;
            }

            var userId = _currentUserService.GetEffectiveUserId();

            var (items, meta) = await FeedbacksWithUser()
                .Where(f => f.RoomId == roomId && (f.Status == ReviewStatusEnum.APPROVED || f.UserId == userId))
                .OrderByDescending(f => f.CreatedAt)
                .ToPageAsync(page, limit);

            var dtos = items.Select(f => f.ToFeedbackItemDto("Người thuê phòng")).ToList();
            return ApiResponse<List<FeedbackItemDto>>.Ok(dtos, pagination: meta);
        }

        private IQueryable<Feedback> FeedbacksWithUser()
        {
            return _context.Feedbacks
                .AsNoTracking()
                .Include(f => f.User);
        }

        private async Task<Feedback?> FindPreferringOwnAsync(System.Linq.Expressions.Expression<Func<Feedback, bool>> predicate, Guid userId)
        {
            var query = FeedbacksWithUser().Where(predicate);
            return await query.FirstOrDefaultAsync(fb => fb.UserId == userId)
                ?? await query.FirstOrDefaultAsync();
        }

        // RoomId may be missing or a demo placeholder: derive it from the period, else use the first room
        private async Task<Guid> ResolveRoomIdAsync(Guid? rentalPeriodId)
        {
            if (rentalPeriodId.HasValue)
            {
                var period = await _context.RoomRentalPeriods.FindAsync(rentalPeriodId.Value);
                if (period != null) return period.RoomId;
            }

            var firstRoom = await _context.Rooms.FirstOrDefaultAsync();
            return firstRoom?.Id ?? Guid.NewGuid();
        }

        private async Task<Guid?> FindLatestPeriodIdAsync(Guid userId, Guid roomId)
        {
            var period = await _context.RoomRentalPeriods
                .Where(p => p.UserId == userId && p.RoomId == roomId)
                .OrderByDescending(p => p.StartDate)
                .FirstOrDefaultAsync();
            return period?.Id;
        }

        private static Guid? ParseNonEmptyGuid(string? value)
        {
            return Guid.TryParse(value, out var guid) && guid != Guid.Empty ? guid : null;
        }
    }
}
