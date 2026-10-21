using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.RentalPeriods;
using DotnetBoilerplate.Domain.Specifications.TenantReviews;
using Microsoft.AspNetCore.Http;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Application.Services.TenantReviews
{
    public class TenantReviewService : ITenantReviewService
    {
        private const int MaxCommentLength = 2000;
        private const string TargetType = "TENANT_REVIEW";

        private readonly IUnitOfWork _unitOfWork;
        private readonly ITenantReviewRepository _reviewRepository;
        private readonly IRoomRentalPeriodRepository _rentalPeriodRepository;
        private readonly INotificationRepository _notificationRepository;
        private readonly IModeratorLogRepository _moderatorLogRepository;
        private readonly ICurrentUserService _currentUserService;

        public TenantReviewService(
            IUnitOfWork unitOfWork,
            ITenantReviewRepository reviewRepository,
            IRoomRentalPeriodRepository rentalPeriodRepository,
            INotificationRepository notificationRepository,
            IModeratorLogRepository moderatorLogRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _reviewRepository = reviewRepository;
            _rentalPeriodRepository = rentalPeriodRepository;
            _notificationRepository = notificationRepository;
            _moderatorLogRepository = moderatorLogRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<TenantReviewDto>> CreateReviewAsync(CreateTenantReviewDto dto)
        {
            var landlordId = _currentUserService.UserId;

            if (dto.RentalPeriodId == null || dto.RentalPeriodId == Guid.Empty)
            {
                throw BadRequest("Thiếu kỳ thuê cần đánh giá");
            }
            var rating = RequireRating(dto.Rating, "Điểm đánh giá tổng");
            var paymentRating = OptionalRating(dto.PaymentPunctualityRating, "Điểm thanh toán đúng hạn");
            var careRating = OptionalRating(dto.PropertyCareRating, "Điểm giữ gìn tài sản");
            var communicationRating = OptionalRating(dto.CommunicationRating, "Điểm giao tiếp");
            var comment = dto.Comment?.Trim();
            if (string.IsNullOrEmpty(comment))
            {
                throw BadRequest("Vui lòng nhập nhận xét về người thuê");
            }
            if (comment.Length > MaxCommentLength)
            {
                throw BadRequest($"Nhận xét không được vượt quá {MaxCommentLength} ký tự");
            }

            var periodId = dto.RentalPeriodId.Value;
            var period = await GetPeriodOwnedByAsync(periodId, landlordId);
            if (period.Status == RentalPeriodStatusEnum.CANCELLED)
            {
                throw BadRequest("Không thể đánh giá kỳ thuê đã bị hủy");
            }
            if (period.UserId == landlordId)
            {
                throw BadRequest("Không thể tự đánh giá chính mình");
            }
            if (await _reviewRepository.ExistsAsync(new TenantReviewByRentalPeriodSpecification(periodId)))
            {
                throw BadRequest("Bạn đã đánh giá người thuê cho kỳ thuê này");
            }

            var review = new TenantReview
            {
                Id = Guid.NewGuid(),
                RentalPeriodId = periodId,
                ReviewerId = landlordId,
                RevieweeId = period.UserId,
                Rating = rating,
                PaymentPunctualityRating = paymentRating,
                PropertyCareRating = careRating,
                CommunicationRating = communicationRating,
                Comment = comment,
                Status = ReviewStatusEnum.PENDING,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await _reviewRepository.AddAsync(review);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<TenantReviewDto>.Ok(review.ToTenantReviewDto(), "Gửi đánh giá thành công, đánh giá đang chờ kiểm duyệt");
        }

        public async Task<ApiResponse<TenantReviewDto?>> GetByRentalPeriodAsync(Guid rentalPeriodId)
        {
            var userId = _currentUserService.UserId;

            var period = await _rentalPeriodRepository.FristOrDefaultAsync(new RentalPeriodIdSpecification(rentalPeriodId))
                ?? throw new NotFoundExceptions("Không tìm thấy kỳ thuê");

            var isParticipant = period.UserId == userId
                || await _rentalPeriodRepository.ExistsAsync(
                    new RentalPeriodIdSpecification(rentalPeriodId).And(new RentalPeriodByLandlordSpecification(userId)));
            if (!isParticipant && !IsStaff())
            {
                throw new AuthorizationException("Bạn không có quyền xem đánh giá của kỳ thuê này");
            }

            var review = await _reviewRepository.GetFirstWithRelationsAsync(new TenantReviewByRentalPeriodSpecification(rentalPeriodId));
            return ApiResponse<TenantReviewDto?>.Ok(review?.ToTenantReviewDto());
        }

        public async Task<ApiResponse<List<CompletedRentalItemDto>>> GetCompletedRentalsAsync()
        {
            var landlordId = _currentUserService.UserId;

            var periods = await _rentalPeriodRepository.ToListAsync(
                new RentalPeriodByLandlordSpecification(landlordId).And(new RentalPeriodReviewableSpecification()),
                new List<Expression<Func<RoomRentalPeriod, object>>> { p => p.User, p => p.Room },
                q => q.OrderByDescending(p => p.EndDate ?? p.StartDate));

            if (periods.Count == 0)
            {
                return ApiResponse<List<CompletedRentalItemDto>>.Ok(new List<CompletedRentalItemDto>());
            }

            var reviews = await _reviewRepository.ToListAsync(
                new TenantReviewByRentalPeriodsSpecification(periods.Select(p => p.Id)));
            var reviewByPeriod = reviews
                .GroupBy(r => r.RentalPeriodId)
                .ToDictionary(g => g.Key, g => g.OrderByDescending(r => r.CreatedAt).First());

            var items = periods
                .Where(p => p.User != null)
                .Select(p => p.ToCompletedRentalItemDto(reviewByPeriod.GetValueOrDefault(p.Id)))
                .ToList();

            return ApiResponse<List<CompletedRentalItemDto>>.Ok(items);
        }

        public async Task<TenantReviewListResponse> GetReviewsForTenantAsync(Guid tenantId)
        {
            var userId = _currentUserService.UserId;
            var isStaff = IsStaff();
            var isSelf = userId == tenantId;
            if (!isStaff && !isSelf && !HasRole(UserRoleEnum.LANDLORD))
            {
                throw new AuthorizationException("Chỉ chủ trọ mới được xem đánh giá người thuê");
            }

            // Other landlords only see moderated (approved) reviews; the tenant and staff see everything
            Specification<TenantReview> spec = new TenantReviewByRevieweeSpecification(tenantId);
            if (!isStaff && !isSelf)
            {
                spec = spec.And(new TenantReviewStatusSpecification(ReviewStatusEnum.APPROVED));
            }

            var reviews = await _reviewRepository.GetWithRelationsAsync(spec);
            var approved = reviews.Where(r => r.Status == ReviewStatusEnum.APPROVED).ToList();

            return new TenantReviewListResponse
            {
                Success = true,
                Message = "Thành công",
                Data = reviews.Select(r => r.ToTenantReviewDto()).ToList(),
                Stats = approved.ToTenantReviewStatsDto()
            };
        }

        public async Task<ApiResponse<TenantReviewDto>> ReplyAsync(Guid reviewId, TenantReviewReplyDto dto)
        {
            var userId = _currentUserService.UserId;
            var content = dto.Content?.Trim();
            if (string.IsNullOrEmpty(content))
            {
                throw BadRequest("Nội dung phản hồi không được để trống");
            }
            if (content.Length > MaxCommentLength)
            {
                throw BadRequest($"Phản hồi không được vượt quá {MaxCommentLength} ký tự");
            }

            var review = await _reviewRepository.GetByIdAsync(reviewId)
                ?? throw new NotFoundExceptions("Không tìm thấy đánh giá");
            if (review.RevieweeId != userId)
            {
                throw new AuthorizationException("Chỉ người thuê được đánh giá mới có thể phản hồi");
            }
            if (review.Status != ReviewStatusEnum.APPROVED)
            {
                throw BadRequest("Chỉ có thể phản hồi đánh giá đã được duyệt");
            }

            review.TenantReply = content;
            review.RepliedAt = DateTime.UtcNow;
            review.UpdatedAt = DateTime.UtcNow;
            _reviewRepository.Update(review);

            await _notificationRepository.AddAsync(NotificationFactory.Create(
                review.ReviewerId,
                "Người thuê đã phản hồi đánh giá",
                "Người thuê vừa phản hồi đánh giá mà bạn đã viết.",
                "TENANT_REVIEW_REPLY",
                TargetType,
                review.Id));

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<TenantReviewDto>.Ok(review.ToTenantReviewDto(), "Phản hồi đánh giá thành công");
        }

        public async Task<ApiResponse<List<TenantReviewDto>>> GetPendingAsync(int page, int limit)
        {
            _currentUserService.EnsureRole(UserRoleEnum.MODERATOR, UserRoleEnum.ADMIN);
            (page, limit) = PaginationUtil.Normalize(page, limit);

            var result = await _reviewRepository.GetPagedWithRelationsAsync(
                new TenantReviewStatusSpecification(ReviewStatusEnum.PENDING), page, limit);

            var items = (result.Data ?? Enumerable.Empty<TenantReview>()).Select(r => r.ToTenantReviewDto()).ToList();
            return ApiResponse<List<TenantReviewDto>>.Ok(items, pagination: PaginationUtil.ToMeta(page, limit, result.Total));
        }

        public async Task<ApiResponse<TenantReviewDto>> UpdateStatusAsync(Guid reviewId, string action, TenantReviewStatusDto? dto)
        {
            var moderatorId = _currentUserService.EnsureRole(UserRoleEnum.MODERATOR, UserRoleEnum.ADMIN);
            var newStatus = ParseAction(action);

            var review = await _reviewRepository.GetByIdAsync(reviewId)
                ?? throw new NotFoundExceptions("Không tìm thấy đánh giá");

            var previousStatus = review.Status;
            var notes = dto?.Notes?.Trim();

            review.Status = newStatus;
            review.ReviewedBy = moderatorId;
            review.ModeratorNote = string.IsNullOrEmpty(notes) ? review.ModeratorNote : notes;
            review.UpdatedAt = DateTime.UtcNow;
            _reviewRepository.Update(review);

            await _moderatorLogRepository.AddAsync(new ModeratorLog
            {
                Id = Guid.NewGuid(),
                ModeratorId = moderatorId,
                TargetType = TargetType,
                TargetId = review.Id,
                Action = $"{action.Trim().ToUpperInvariant()}_TENANT_REVIEW",
                PreviousStatus = previousStatus.ToString(),
                NewStatus = newStatus.ToString(),
                Reason = notes,
                CreatedAt = DateTime.UtcNow
            });

            if (newStatus == ReviewStatusEnum.APPROVED && previousStatus != ReviewStatusEnum.APPROVED)
            {
                await _notificationRepository.AddAsync(NotificationFactory.Create(
                    review.RevieweeId,
                    "Bạn có đánh giá mới từ chủ trọ",
                    "Chủ trọ vừa đánh giá quá trình thuê của bạn. Bạn có thể xem và phản hồi đánh giá.",
                    "TENANT_REVIEW_APPROVED",
                    TargetType,
                    review.Id));
            }
            else if (newStatus == ReviewStatusEnum.REJECTED)
            {
                await _notificationRepository.AddAsync(NotificationFactory.Create(
                    review.ReviewerId,
                    "Đánh giá người thuê bị từ chối",
                    string.IsNullOrEmpty(notes) ? "Đánh giá người thuê của bạn không được duyệt." : $"Đánh giá người thuê của bạn không được duyệt: {notes}",
                    "TENANT_REVIEW_REJECTED",
                    TargetType,
                    review.Id));
            }

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<TenantReviewDto>.Ok(review.ToTenantReviewDto(), "Cập nhật trạng thái đánh giá thành công");
        }

        // Rental period that belongs to one of the landlord's rooms; 404 / 403 otherwise
        private async Task<RoomRentalPeriod> GetPeriodOwnedByAsync(Guid periodId, Guid landlordId)
        {
            var period = await _rentalPeriodRepository.FristOrDefaultAsync(
                new RentalPeriodIdSpecification(periodId).And(new RentalPeriodByLandlordSpecification(landlordId)));
            if (period != null)
            {
                return period;
            }

            if (await _rentalPeriodRepository.ExistsAsync(new RentalPeriodIdSpecification(periodId)))
            {
                throw new AuthorizationException("Bạn không phải chủ trọ của kỳ thuê này");
            }
            throw new NotFoundExceptions("Không tìm thấy kỳ thuê");
        }

        private static ReviewStatusEnum ParseAction(string action)
        {
            switch ((action ?? "").Trim().ToLowerInvariant())
            {
                case "approve":
                case "approved":
                    return ReviewStatusEnum.APPROVED;
                case "reject":
                case "rejected":
                    return ReviewStatusEnum.REJECTED;
                case "hide":
                case "hidden":
                    return ReviewStatusEnum.HIDDEN;
                case "pending":
                    return ReviewStatusEnum.PENDING;
                default:
                    throw BadRequest("Hành động không hợp lệ (approve | reject | hide)");
            }
        }

        private static short RequireRating(int? value, string field)
        {
            if (value == null)
            {
                throw BadRequest($"{field} là bắt buộc");
            }
            return OptionalRating(value, field)!.Value;
        }

        private static short? OptionalRating(int? value, string field)
        {
            if (value == null) return null;
            if (value < 1 || value > 5)
            {
                throw BadRequest($"{field} phải từ 1 đến 5");
            }
            return (short)value.Value;
        }

        private bool IsStaff()
        {
            return HasRole(UserRoleEnum.ADMIN) || HasRole(UserRoleEnum.MODERATOR);
        }

        private bool HasRole(UserRoleEnum role)
        {
            return Enum.TryParse<UserRoleEnum>(_currentUserService.UserRole, true, out var current) && current == role;
        }

        private static CustomExceptions BadRequest(string message)
        {
            return new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, message);
        }
    }
}
