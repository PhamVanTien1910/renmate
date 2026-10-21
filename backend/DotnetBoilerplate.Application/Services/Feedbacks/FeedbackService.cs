using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Feedbacks;
using DotnetBoilerplate.Domain.Specifications.RentalPeriods;

namespace DotnetBoilerplate.Application.Services.Feedbacks
{
    public class FeedbackService : IFeedbackService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IFeedbackRepository _feedbackRepository;
        private readonly IRoomRepository _roomRepository;
        private readonly IRoomRentalPeriodRepository _rentalPeriodRepository;
        private readonly ICurrentUserService _currentUserService;

        public FeedbackService(
            IUnitOfWork unitOfWork,
            IFeedbackRepository feedbackRepository,
            IRoomRepository roomRepository,
            IRoomRentalPeriodRepository rentalPeriodRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _feedbackRepository = feedbackRepository;
            _roomRepository = roomRepository;
            _rentalPeriodRepository = rentalPeriodRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<object>> CreateFeedbackAsync(FeedbackCreateDto dto)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var requestedPeriodId = ParseNonEmptyGuid(dto.RentalPeriodId);
            var roomId = ParseNonEmptyGuid(dto.RoomId) ?? await ResolveRoomIdAsync(requestedPeriodId);
            var rentalPeriodId = requestedPeriodId ?? await FindLatestPeriodIdAsync(userId, roomId);

            var feedback = await _feedbackRepository.FristOrDefaultAsync(
                new FeedbackByUserSpecification(userId).And(new FeedbackByRoomSpecification(roomId)));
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
                await _feedbackRepository.AddAsync(feedback);
            }
            else
            {
                if (rentalPeriodId.HasValue)
                {
                    feedback.RentalPeriodId = rentalPeriodId.Value;
                }
                _feedbackRepository.Update(feedback);
            }

            feedback.Rating = (short)Math.Clamp((int)dto.Rating, 1, 5);
            feedback.Comment = dto.Comment;
            feedback.CleanlinessRating = dto.CleanlinessRating;
            feedback.LocationRating = dto.LocationRating;
            feedback.ValueRating = dto.ValueRating;
            feedback.LandlordRating = dto.LandlordRating;
            feedback.Status = ReviewStatusEnum.APPROVED;
            feedback.UpdatedAt = DateTime.UtcNow;

            await _unitOfWork.SaveChangesAsync();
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
                f = await GetPreferringOwnAsync(new FeedbackByRentalPeriodSpecification(rentalPeriodId), userId);

                if (f == null)
                {
                    var period = await _rentalPeriodRepository.GetByIdAsync(rentalPeriodId);
                    if (period != null)
                    {
                        f = await GetPreferringOwnAsync(new FeedbackByRoomSpecification(period.RoomId), userId);
                    }
                }
            }

            f ??= await _feedbackRepository.GetFirstWithUserAsync(new FeedbackByUserSpecification(userId))
               ?? await _feedbackRepository.GetFirstWithUserAsync();

            if (f == null)
            {
                return ApiResponse<FeedbackItemDto>.Ok(null!);
            }

            return ApiResponse<FeedbackItemDto>.Ok(f.ToFeedbackItemDto("Người thuê ẩn danh"));
        }

        public async Task<ApiResponse<List<FeedbackItemDto>>> GetRoomFeedbackAsync(Guid roomId, int page, int limit)
        {
            (page, limit) = PaginationUtil.Normalize(page, limit);

            if (roomId == Guid.Empty)
            {
                var firstRoom = await _roomRepository.FristOrDefaultAsync();
                if (firstRoom != null) roomId = firstRoom.Id;
            }

            var userId = _currentUserService.GetEffectiveUserId();
            var result = await _feedbackRepository.GetPagedWithUserAsync(
                new FeedbackByRoomSpecification(roomId).And(new FeedbackVisibleToUserSpecification(userId)),
                page,
                limit);

            var dtos = result.Data!.Select(f => f.ToFeedbackItemDto("Người thuê phòng")).ToList();
            return ApiResponse<List<FeedbackItemDto>>.Ok(dtos, pagination: PaginationUtil.ToMeta(page, limit, result.Total));
        }

        // RoomId may be missing or a demo placeholder: derive it from the period, else use the first room
        private async Task<Guid> ResolveRoomIdAsync(Guid? rentalPeriodId)
        {
            if (rentalPeriodId.HasValue)
            {
                var period = await _rentalPeriodRepository.GetByIdAsync(rentalPeriodId.Value);
                if (period != null) return period.RoomId;
            }

            var firstRoom = await _roomRepository.FristOrDefaultAsync();
            return firstRoom?.Id ?? Guid.NewGuid();
        }

        private async Task<Guid?> FindLatestPeriodIdAsync(Guid userId, Guid roomId)
        {
            var period = await _rentalPeriodRepository.FristOrDefaultAsync(
                new RentalPeriodByUserSpecification(userId).And(new RentalPeriodByRoomSpecification(roomId)),
                orderBy: q => q.OrderByDescending(p => p.StartDate));
            return period?.Id;
        }

        // The user's own feedback if there is one, otherwise anyone's
        private async Task<Feedback?> GetPreferringOwnAsync(Specification<Feedback> spec, Guid userId)
        {
            return await _feedbackRepository.GetFirstWithUserAsync(spec.And(new FeedbackByUserSpecification(userId)))
                ?? await _feedbackRepository.GetFirstWithUserAsync(spec);
        }

        private static Guid? ParseNonEmptyGuid(string? value)
        {
            return Guid.TryParse(value, out var guid) && guid != Guid.Empty ? guid : null;
        }
    }
}
