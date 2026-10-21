using System.Linq.Expressions;
using System.Text.Json;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Favorites;
using DotnetBoilerplate.Domain.Specifications.Feedbacks;
using DotnetBoilerplate.Domain.Specifications.Moderation;
using DotnetBoilerplate.Domain.Specifications.Preorders;
using DotnetBoilerplate.Domain.Specifications.Rentals;
using DotnetBoilerplate.Domain.Specifications.Reports;
using DotnetBoilerplate.Domain.Specifications.Users;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Moderation
{
    public class ModerationService : IModerationService
    {
        // Target types written to ModeratorLog / ModerationQueue
        private const string TargetRental = "RENTAL";
        private const string TargetRoom = "ROOM";
        private const string TargetReport = "REPORT";
        private const string TargetFeedback = "FEEDBACK";
        private const string TargetUser = "USER";
        private const string TargetQueue = "MODERATION_QUEUE";

        private static readonly string[] QueueActions = { "CLAIM", "RELEASE", "RESOLVE" };

        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUserService _currentUserService;
        private readonly IRoomRepository _roomRepository;
        private readonly IRentalRepository _rentalRepository;
        private readonly IUserRepository _userRepository;
        private readonly IReportRepository _reportRepository;
        private readonly IFeedbackRepository _feedbackRepository;
        private readonly IModerationQueueRepository _queueRepository;
        private readonly IModeratorLogRepository _logRepository;
        private readonly IUserWarningRepository _warningRepository;
        private readonly IRoomRentalPeriodRepository _rentalPeriodRepository;
        private readonly IPreorderRepository _preorderRepository;
        private readonly IFavoriteRoomRepository _favoriteRoomRepository;

        public ModerationService(
            IUnitOfWork unitOfWork,
            ICurrentUserService currentUserService,
            IRoomRepository roomRepository,
            IRentalRepository rentalRepository,
            IUserRepository userRepository,
            IReportRepository reportRepository,
            IFeedbackRepository feedbackRepository,
            IModerationQueueRepository queueRepository,
            IModeratorLogRepository logRepository,
            IUserWarningRepository warningRepository,
            IRoomRentalPeriodRepository rentalPeriodRepository,
            IPreorderRepository preorderRepository,
            IFavoriteRoomRepository favoriteRoomRepository)
        {
            _unitOfWork = unitOfWork;
            _currentUserService = currentUserService;
            _roomRepository = roomRepository;
            _rentalRepository = rentalRepository;
            _userRepository = userRepository;
            _reportRepository = reportRepository;
            _feedbackRepository = feedbackRepository;
            _queueRepository = queueRepository;
            _logRepository = logRepository;
            _warningRepository = warningRepository;
            _rentalPeriodRepository = rentalPeriodRepository;
            _preorderRepository = preorderRepository;
            _favoriteRoomRepository = favoriteRoomRepository;
        }

        // ==========================================
        // 1. ROOM POSTS
        // ==========================================

        public async Task<ApiResponse<List<ModeratorRoomItemDto>>> GetRoomsForModerationAsync(string? status)
        {
            EnsureModerator();

            Specification<Room> spec = new MatchAllSpecification<Room>();
            if (!string.IsNullOrWhiteSpace(status) && !status.Equals("all", StringComparison.OrdinalIgnoreCase)
                && Enum.TryParse<RoomStatusEnum>(status, true, out var roomStatus))
            {
                spec = new ModerationRoomStatusSpecification(roomStatus);
            }

            var rooms = await _roomRepository.GetPagedWithDetailsAsync(
                spec, q => q.OrderByDescending(r => r.CreatedAt), 1, int.MaxValue);

            var data = (rooms.Data ?? Enumerable.Empty<Room>()).Select(r => r.ToModeratorRoomItemDto()).ToList();
            return ApiResponse<List<ModeratorRoomItemDto>>.Ok(data);
        }

        public async Task<ApiResponse<ModerateRoomResultDto>> ModerateRoomPostAsync(Guid roomId, ModerateRoomPostRequestDto dto)
        {
            var (room, decision) = await ModerateRoomCoreAsync(roomId, dto);
            return ApiResponse<ModerateRoomResultDto>.Ok(new ModerateRoomResultDto
            {
                RoomPostId = room.Id,
                Status = room.Status.ToString(),
                Decision = decision,
                ModeratedAt = room.ModeratedAt
            }, RoomDecisionMessage(decision));
        }

        public async Task<ApiResponse<ModeratorRoomItemDto>> ModerateRoomAsync(Guid roomId, ModerateRoomPostRequestDto dto)
        {
            var (_, decision) = await ModerateRoomCoreAsync(roomId, dto);
            var room = await _roomRepository.GetDetailAsync(roomId)
                ?? throw new NotFoundExceptions("Không tìm thấy phòng trọ");
            return ApiResponse<ModeratorRoomItemDto>.Ok(room.ToModeratorRoomItemDto(), RoomDecisionMessage(decision));
        }

        private static string RoomDecisionMessage(string decision)
        {
            return decision == "approved" ? "Duyệt bài đăng phòng thành công" : "Từ chối bài đăng phòng thành công";
        }

        private async Task<(Room Room, string Decision)> ModerateRoomCoreAsync(Guid roomId, ModerateRoomPostRequestDto dto)
        {
            var moderatorId = EnsureModerator();
            var room = await _roomRepository.GetByIdAsync(roomId)
                ?? throw new NotFoundExceptions("Không tìm thấy phòng trọ");

            var decision = (dto.Decision ?? "approved").Trim().ToLowerInvariant();
            if (decision != "approved" && decision != "rejected")
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput,
                    "Quyết định không hợp lệ (approved | rejected)");
            }

            var previousStatus = room.Status.ToString();
            room.Status = decision == "approved" ? RoomStatusEnum.AVAILABLE : RoomStatusEnum.MAINTENANCE;
            room.ModeratedBy = moderatorId;
            room.ModeratedAt = DateTime.UtcNow;
            room.UpdatedAt = DateTime.UtcNow;
            _roomRepository.Update(room);

            await RecordActionAsync(moderatorId, TargetRoom, room.Id, decision == "approved" ? "APPROVE" : "REJECT",
                previousStatus, room.Status.ToString(), dto.Note);
            await _unitOfWork.SaveChangesAsync();

            return (room, decision);
        }

        // ==========================================
        // 2. RENTALS
        // ==========================================

        public async Task<ApiResponse<List<ModeratorRentalItemDto>>> GetRentalsForModerationAsync()
        {
            EnsureModerator();

            var rentals = await _rentalRepository.ToListAsync(
                includes: new List<Expression<Func<Rental, object>>>
                {
                    r => r.Owner,
                    r => r.Location,
                    r => r.Images,
                    r => r.Documents,
                    r => r.Rooms
                },
                orderBy: q => q.OrderByDescending(r => r.CreatedAt));

            return ApiResponse<List<ModeratorRentalItemDto>>.Ok(rentals.Select(r => r.ToModeratorRentalItemDto()).ToList());
        }

        public async Task<ApiResponse<ModerateRentalResultDto>> ModerateRentalStatusAsync(Guid rentalId, ModerateRentalStatusRequestDto dto)
        {
            var moderatorId = EnsureModerator();
            var rental = await _rentalRepository.GetByIdAsync(rentalId)
                ?? throw new NotFoundExceptions("Không tìm thấy khu trọ");

            var previousStatus = rental.Status;
            var decision = dto.Decision?.Trim().ToLowerInvariant();
            if (!string.IsNullOrWhiteSpace(dto.Status) && Enum.TryParse<RentalStatusEnum>(dto.Status, true, out var status))
            {
                rental.Status = status;
            }
            else if (decision == "approved")
            {
                rental.Status = RentalStatusEnum.AVAILABLE;
            }
            else if (decision == "rejected")
            {
                rental.Status = RentalStatusEnum.VIOLATE;
            }

            rental.ModeratedBy = moderatorId;
            rental.ModeratedAt = DateTime.UtcNow;
            rental.UpdatedAt = DateTime.UtcNow;
            _rentalRepository.Update(rental);

            var action = rental.Status switch
            {
                RentalStatusEnum.AVAILABLE => "APPROVE",
                RentalStatusEnum.VIOLATE => "REJECT",
                RentalStatusEnum.HIDDEN => "HIDE",
                RentalStatusEnum.SUSPEND => "SUSPEND",
                _ => "UPDATE_STATUS"
            };
            await RecordActionAsync(moderatorId, TargetRental, rental.Id, action,
                previousStatus.ToString(), rental.Status.ToString(), dto.Note);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<ModerateRentalResultDto>.Ok(new ModerateRentalResultDto
            {
                RentalId = rental.Id,
                Status = rental.Status.ToString()
            }, "Cập nhật trạng thái duyệt khu trọ thành công");
        }

        // ==========================================
        // 3. OVERVIEW
        // ==========================================

        public async Task<ApiResponse<ModeratorOverviewDto>> GetOverviewAsync()
        {
            EnsureModerator();

            var pendingRooms = await _roomRepository.CountAsync(new ModerationRoomStatusSpecification(RoomStatusEnum.PENDING));
            var pendingRentals = await _rentalRepository.CountAsync(new RentalStatusSpecification(RentalStatusEnum.PENDING));
            var pendingReviews = await _feedbackRepository.CountAsync(new ModerationFeedbackStatusSpecification(ReviewStatusEnum.PENDING));
            var pendingReports = await _reportRepository.CountAsync(new ReportStatusSpecification(ReportStatusEnum.PENDING));
            var resolvedReports = await _reportRepository.CountAsync(new ReportHandledSpecification());
            var approvedRentals = await _rentalRepository.CountAsync(new RentalStatusSpecification(RentalStatusEnum.AVAILABLE));
            var approvedRooms = await _roomRepository.CountAsync(new ModerationRoomApprovedSpecification());
            var approvedReviews = await _feedbackRepository.CountAsync(new ModerationFeedbackStatusSpecification(ReviewStatusEnum.APPROVED));
            var rejectedReviews = await _feedbackRepository.CountAsync(new ModerationFeedbackStatusSpecification(ReviewStatusEnum.REJECTED));
            var totalPending = pendingRooms + pendingRentals + pendingReviews + pendingReports;

            return ApiResponse<ModeratorOverviewDto>.Ok(new ModeratorOverviewDto
            {
                PendingRooms = pendingRooms,
                PendingRentals = pendingRentals,
                PendingReviews = pendingReviews,
                PendingReports = pendingReports,
                TotalPending = totalPending,
                OpenQueueCount = totalPending,
                PendingRentalCount = pendingRentals,
                PendingRoomPostCount = pendingRooms,
                OpenReportCount = pendingReports,
                FlaggedReviewCount = pendingReviews,
                ResolvedReportCount = resolvedReports,
                ApprovedRentalCount = approvedRentals,
                ApprovedRoomPostCount = approvedRooms,
                ApprovedReviewCount = approvedReviews,
                RejectedReviewCount = rejectedReviews
            });
        }

        // ==========================================
        // 4. REPORTS
        // ==========================================

        public async Task<ApiResponse<List<ModeratorReportDto>>> GetReportsAsync(string? status, string? targetType, int page, int limit)
        {
            EnsureModerator();
            (page, limit) = PaginationUtil.Normalize(page, limit);

            Specification<Report> spec = new MatchAllSpecification<Report>();
            if (Enum.TryParse<ReportStatusEnum>(status, true, out var reportStatus))
            {
                spec = spec.And(new ReportStatusSpecification(reportStatus));
            }
            if (Enum.TryParse<ReportTargetTypeEnum>(targetType, true, out var reportTarget))
            {
                spec = spec.And(new ReportTargetTypeSpecification(reportTarget));
            }

            var total = await _reportRepository.CountAsync(spec);
            var reports = await _reportRepository.ToListAsync(
                spec,
                ReportIncludes(),
                q => q.OrderByDescending(r => r.CreatedAt),
                page, limit);

            var targetUsers = await ResolveReportTargetUsersAsync(reports);
            var data = reports
                .Select(r => r.ToModeratorReportDto(targetUsers.GetValueOrDefault(r.Id)))
                .ToList();

            return ApiResponse<List<ModeratorReportDto>>.Ok(data, pagination: PaginationUtil.ToMeta(page, limit, total));
        }

        public async Task<ApiResponse<ModeratorReportDto>> HandleReportAsync(Guid reportId, HandleReportRequestDto dto)
        {
            var moderatorId = EnsureModerator();
            var report = await _reportRepository.GetByIdAsync(reportId)
                ?? throw new NotFoundExceptions("Không tìm thấy báo cáo");

            var actionTaken = dto.ActionTaken?.Trim().ToLowerInvariant();
            ReportStatusEnum newStatus;
            if (!string.IsNullOrWhiteSpace(dto.Status))
            {
                if (!Enum.TryParse(dto.Status, true, out newStatus) || newStatus == ReportStatusEnum.PENDING)
                {
                    throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput,
                        "Trạng thái xử lý báo cáo không hợp lệ (APPROVED | REJECTED | DISMISSED)");
                }
            }
            else if (!string.IsNullOrWhiteSpace(actionTaken))
            {
                newStatus = actionTaken == "dismiss_report" ? ReportStatusEnum.DISMISSED : ReportStatusEnum.APPROVED;
            }
            else
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput,
                    "Vui lòng chọn trạng thái xử lý báo cáo");
            }

            var previousStatus = report.Status;
            var note = string.IsNullOrWhiteSpace(dto.ModeratorNote) ? null : dto.ModeratorNote.Trim();
            report.Status = newStatus;
            report.ReviewedBy = moderatorId;
            report.ReviewedAt = DateTime.UtcNow;
            report.ModeratorNote = note ?? report.ModeratorNote;
            _reportRepository.Update(report);

            if (newStatus == ReportStatusEnum.APPROVED && !string.IsNullOrWhiteSpace(actionTaken))
            {
                await ApplyReportConsequencesAsync(moderatorId, report, actionTaken, note);
            }

            var logAction = !string.IsNullOrWhiteSpace(actionTaken)
                ? actionTaken
                : newStatus switch
                {
                    ReportStatusEnum.APPROVED => "APPROVE",
                    ReportStatusEnum.REJECTED => "REJECT",
                    _ => "DISMISS"
                };
            await RecordActionAsync(moderatorId, TargetReport, report.Id, logAction,
                previousStatus.ToString(), newStatus.ToString(), note,
                new { actionTaken, reportTargetType = report.TargetType.ToString(), reportTargetId = report.TargetId });
            await _unitOfWork.SaveChangesAsync();

            var saved = await _reportRepository.FristOrDefaultAsync(
                new ReportIdSpecification(report.Id), ReportIncludes()) ?? report;
            var targetUsers = await ResolveReportTargetUsersAsync(new List<Report> { saved });

            return ApiResponse<ModeratorReportDto>.Ok(
                saved.ToModeratorReportDto(targetUsers.GetValueOrDefault(saved.Id)),
                "Xử lý báo cáo thành công");
        }

        private static List<Expression<Func<Report, object>>> ReportIncludes()
        {
            return new List<Expression<Func<Report, object>>> { r => r.Reporter, r => r.Reviewer! };
        }

        /// <summary>Side effects of a verified report (warning, suspension, hiding the content).</summary>
        private async Task ApplyReportConsequencesAsync(Guid moderatorId, Report report, string actionTaken, string? note)
        {
            var reason = note ?? $"Vi phạm: {report.Reason}";
            switch (actionTaken)
            {
                case "warning":
                {
                    var targetUserId = await ResolveReportTargetUserIdAsync(report);
                    if (targetUserId != null)
                    {
                        await _warningRepository.AddAsync(new UserWarning
                        {
                            Id = Guid.NewGuid(),
                            UserId = targetUserId.Value,
                            IssuedBy = moderatorId,
                            Level = "WARNING",
                            Reason = reason,
                            CreatedAt = DateTime.UtcNow
                        });
                    }
                    break;
                }
                case "suspend_user":
                {
                    var targetUserId = await ResolveReportTargetUserIdAsync(report);
                    if (targetUserId == null) break;
                    var user = await _userRepository.GetByIdAsync(targetUserId.Value);
                    if (user == null || user.Role == UserRoleEnum.ADMIN || user.Role == UserRoleEnum.MODERATOR) break;
                    var previous = user.Status.ToString();
                    user.Status = UserStatusEnum.SUSPENDED;
                    user.UpdatedAt = DateTime.UtcNow;
                    _userRepository.Update(user);
                    await RecordActionAsync(moderatorId, TargetUser, user.Id, "SUSPEND", previous, user.Status.ToString(), reason);
                    break;
                }
                case "remove_content":
                case "restrict_content":
                    await HideReportedContentAsync(moderatorId, report, actionTaken == "remove_content", reason);
                    break;
            }
        }

        private async Task HideReportedContentAsync(Guid moderatorId, Report report, bool remove, string reason)
        {
            switch (report.TargetType)
            {
                case ReportTargetTypeEnum.ROOM:
                {
                    var room = await _roomRepository.GetByIdAsync(report.TargetId);
                    if (room == null) return;
                    var previous = room.Status.ToString();
                    room.Status = RoomStatusEnum.MAINTENANCE;
                    room.ModeratedBy = moderatorId;
                    room.ModeratedAt = DateTime.UtcNow;
                    room.UpdatedAt = DateTime.UtcNow;
                    _roomRepository.Update(room);
                    await RecordActionAsync(moderatorId, TargetRoom, room.Id, "HIDE", previous, room.Status.ToString(), reason);
                    break;
                }
                case ReportTargetTypeEnum.RENTAL:
                {
                    var rental = await _rentalRepository.GetByIdAsync(report.TargetId);
                    if (rental == null) return;
                    var previous = rental.Status.ToString();
                    rental.Status = remove ? RentalStatusEnum.VIOLATE : RentalStatusEnum.SUSPEND;
                    rental.ModeratedBy = moderatorId;
                    rental.ModeratedAt = DateTime.UtcNow;
                    rental.UpdatedAt = DateTime.UtcNow;
                    _rentalRepository.Update(rental);
                    await RecordActionAsync(moderatorId, TargetRental, rental.Id, remove ? "REJECT" : "SUSPEND",
                        previous, rental.Status.ToString(), reason);
                    break;
                }
                case ReportTargetTypeEnum.REVIEW:
                {
                    var feedback = await _feedbackRepository.GetByIdAsync(report.TargetId);
                    if (feedback == null) return;
                    var previous = feedback.Status.ToString();
                    feedback.Status = ReviewStatusEnum.HIDDEN;
                    feedback.ReviewedBy = moderatorId;
                    feedback.ModeratorNote = reason;
                    feedback.UpdatedAt = DateTime.UtcNow;
                    _feedbackRepository.Update(feedback);
                    await RecordActionAsync(moderatorId, TargetFeedback, feedback.Id, "HIDE", previous, feedback.Status.ToString(), reason);
                    break;
                }
            }
        }

        private async Task<Guid?> ResolveReportTargetUserIdAsync(Report report)
        {
            var users = await ResolveReportTargetUsersAsync(new List<Report> { report });
            return users.GetValueOrDefault(report.Id)?.Id;
        }

        /// <summary>
        /// Maps each report to the user it is about: the user itself (USER), the landlord (ROOM / RENTAL / BOOKING)
        /// or the review author (REVIEW).
        /// </summary>
        private async Task<Dictionary<Guid, User?>> ResolveReportTargetUsersAsync(List<Report> reports)
        {
            var result = new Dictionary<Guid, User?>();
            if (reports.Count == 0) return result;

            List<Guid> IdsOf(ReportTargetTypeEnum type) =>
                reports.Where(r => r.TargetType == type).Select(r => r.TargetId).Distinct().ToList();

            var userIds = IdsOf(ReportTargetTypeEnum.USER);
            var roomIds = IdsOf(ReportTargetTypeEnum.ROOM);
            var rentalIds = IdsOf(ReportTargetTypeEnum.RENTAL);
            var reviewIds = IdsOf(ReportTargetTypeEnum.REVIEW);
            var bookingIds = IdsOf(ReportTargetTypeEnum.BOOKING);

            var users = userIds.Count == 0 ? new Dictionary<Guid, User>()
                : (await _userRepository.ToListAsync(new ModerationUserIdsSpecification(userIds))).ToDictionary(u => u.Id);

            var roomOwners = roomIds.Count == 0 ? new Dictionary<Guid, User?>()
                : (await _roomRepository.ToListAsync(new ModerationRoomIdsSpecification(roomIds),
                        new List<Expression<Func<Room, object>>> { r => r.Rental.Owner }))
                    .ToDictionary(r => r.Id, r => (User?)r.Rental?.Owner);

            var rentalOwners = rentalIds.Count == 0 ? new Dictionary<Guid, User?>()
                : (await _rentalRepository.ToListAsync(new ModerationRentalIdsSpecification(rentalIds),
                        new List<Expression<Func<Rental, object>>> { r => r.Owner }))
                    .ToDictionary(r => r.Id, r => (User?)r.Owner);

            var reviewAuthors = reviewIds.Count == 0 ? new Dictionary<Guid, User?>()
                : (await _feedbackRepository.ToListAsync(new ModerationFeedbackIdsSpecification(reviewIds),
                        new List<Expression<Func<Feedback, object>>> { f => f.User }))
                    .ToDictionary(f => f.Id, f => (User?)f.User);

            var bookingOwners = new Dictionary<Guid, User?>();
            if (bookingIds.Count > 0)
            {
                var periods = await _rentalPeriodRepository.ToListAsync(new ModerationRentalPeriodIdsSpecification(bookingIds),
                    new List<Expression<Func<RoomRentalPeriod, object>>> { p => p.Room.Rental.Owner });
                foreach (var p in periods) bookingOwners[p.Id] = p.Room?.Rental?.Owner;

                var missing = bookingIds.Where(id => !bookingOwners.ContainsKey(id)).ToList();
                if (missing.Count > 0)
                {
                    var preorders = await _preorderRepository.ToListAsync(new ModerationPreorderIdsSpecification(missing),
                        new List<Expression<Func<Preorder, object>>> { p => p.Room.Rental.Owner });
                    foreach (var p in preorders) bookingOwners[p.Id] = p.Room?.Rental?.Owner;
                }
            }

            foreach (var report in reports)
            {
                result[report.Id] = report.TargetType switch
                {
                    ReportTargetTypeEnum.USER => users.GetValueOrDefault(report.TargetId),
                    ReportTargetTypeEnum.ROOM => roomOwners.GetValueOrDefault(report.TargetId),
                    ReportTargetTypeEnum.RENTAL => rentalOwners.GetValueOrDefault(report.TargetId),
                    ReportTargetTypeEnum.REVIEW => reviewAuthors.GetValueOrDefault(report.TargetId),
                    ReportTargetTypeEnum.BOOKING => bookingOwners.GetValueOrDefault(report.TargetId),
                    _ => null
                };
            }
            return result;
        }

        // ==========================================
        // 5. REVIEWS (FEEDBACK)
        // ==========================================

        public async Task<ApiResponse<List<ModeratorReviewItemDto>>> GetReviewsAsync(
            string? status, Guid? roomId, Guid? tenantId, DateTime? dateFrom, DateTime? dateTo, int page, int limit)
        {
            EnsureModerator();
            (page, limit) = PaginationUtil.Normalize(page, limit);

            Specification<Feedback> spec = new MatchAllSpecification<Feedback>();
            if (Enum.TryParse<ReviewStatusEnum>(status, true, out var reviewStatus))
            {
                spec = spec.And(new ModerationFeedbackStatusSpecification(reviewStatus));
            }
            if (roomId.HasValue)
            {
                spec = spec.And(new FeedbackByRoomSpecification(roomId.Value));
            }
            if (tenantId.HasValue)
            {
                spec = spec.And(new FeedbackByUserSpecification(tenantId.Value));
            }
            if (dateFrom.HasValue)
            {
                spec = spec.And(new ModerationFeedbackCreatedFromSpecification(dateFrom.Value));
            }
            if (dateTo.HasValue)
            {
                spec = spec.And(new ModerationFeedbackCreatedBeforeSpecification(EndOfDayExclusive(dateTo.Value)));
            }

            var total = await _feedbackRepository.CountAsync(spec);
            var feedbacks = await _feedbackRepository.ToListAsync(
                spec,
                ReviewListIncludes(),
                q => q.OrderByDescending(f => f.CreatedAt),
                page, limit);

            return ApiResponse<List<ModeratorReviewItemDto>>.Ok(
                feedbacks.Select(f => f.ToModeratorReviewItemDto()).ToList(),
                pagination: PaginationUtil.ToMeta(page, limit, total));
        }

        public async Task<ApiResponse<ModeratorReviewDetailDto>> GetReviewDetailAsync(Guid reviewId)
        {
            EnsureModerator();
            var includes = ReviewListIncludes();
            includes.Add(f => f.Reviewer!);
            includes.Add(f => f.RentalPeriod!);

            var feedback = await _feedbackRepository.FristOrDefaultAsync(new ModerationFeedbackIdsSpecification(new[] { reviewId }), includes)
                ?? throw new NotFoundExceptions("Không tìm thấy đánh giá");

            return ApiResponse<ModeratorReviewDetailDto>.Ok(feedback.ToModeratorReviewDetailDto());
        }

        public async Task<ApiResponse<ModeratorReviewItemDto>> ModerateReviewAsync(Guid reviewId, ModerateReviewRequestDto dto)
        {
            var moderatorId = EnsureModerator();
            if (!Enum.TryParse<ReviewStatusEnum>(dto.Status, true, out var newStatus) || newStatus == ReviewStatusEnum.PENDING)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput,
                    "Trạng thái đánh giá không hợp lệ (APPROVED | REJECTED)");
            }

            var feedback = await _feedbackRepository.GetByIdAsync(reviewId)
                ?? throw new NotFoundExceptions("Không tìm thấy đánh giá");

            var previousStatus = feedback.Status.ToString();
            var note = string.IsNullOrWhiteSpace(dto.ModeratorNote) ? null : dto.ModeratorNote.Trim();
            feedback.Status = newStatus;
            feedback.ReviewedBy = moderatorId;
            feedback.ModeratorNote = note ?? feedback.ModeratorNote;
            feedback.UpdatedAt = DateTime.UtcNow;
            _feedbackRepository.Update(feedback);

            var action = newStatus switch
            {
                ReviewStatusEnum.APPROVED => "APPROVE",
                ReviewStatusEnum.REJECTED => "REJECT",
                _ => "HIDE"
            };
            await RecordActionAsync(moderatorId, TargetFeedback, feedback.Id, action, previousStatus, newStatus.ToString(), note);
            await _unitOfWork.SaveChangesAsync();

            var saved = await _feedbackRepository.FristOrDefaultAsync(
                new ModerationFeedbackIdsSpecification(new[] { reviewId }), ReviewListIncludes()) ?? feedback;

            return ApiResponse<ModeratorReviewItemDto>.Ok(saved.ToModeratorReviewItemDto(),
                newStatus == ReviewStatusEnum.APPROVED ? "Duyệt đánh giá thành công" : "Từ chối đánh giá thành công");
        }

        private static List<Expression<Func<Feedback, object>>> ReviewListIncludes()
        {
            return new List<Expression<Func<Feedback, object>>>
            {
                f => f.User,
                f => f.Room.Images,
                f => f.Room.Rental.Location
            };
        }

        // ==========================================
        // 6. MODERATION QUEUE
        // ==========================================

        public async Task<ApiResponse<List<ModerationQueueItemDto>>> GetQueueAsync(
            string? status, string? priority, string? category, Guid? assignedTo, string? sortBy, int page, int limit)
        {
            EnsureModerator();
            (page, limit) = PaginationUtil.Normalize(page, limit);

            Specification<ModerationQueue> spec = new MatchAllSpecification<ModerationQueue>();
            if (Enum.TryParse<QueueStatusEnum>(status, true, out var queueStatus))
            {
                spec = spec.And(new QueueStatusSpecification(queueStatus));
            }
            if (!string.IsNullOrWhiteSpace(priority))
            {
                spec = spec.And(new QueuePrioritySpecification(priority.Trim()));
            }
            if (!string.IsNullOrWhiteSpace(category))
            {
                spec = spec.And(new QueueCategorySpecification(category.Trim()));
            }
            if (assignedTo.HasValue)
            {
                spec = spec.And(new QueueAssignedToSpecification(assignedTo.Value));
            }

            var ascending = string.Equals(sortBy, "asc", StringComparison.OrdinalIgnoreCase);
            var total = await _queueRepository.CountAsync(spec);
            var items = await _queueRepository.ToListAsync(
                spec,
                new List<Expression<Func<ModerationQueue, object>>> { q => q.Assignee! },
                q => ascending ? q.OrderBy(i => i.CreatedAt) : q.OrderByDescending(i => i.CreatedAt),
                page, limit);

            return ApiResponse<List<ModerationQueueItemDto>>.Ok(
                items.Select(i => i.ToModerationQueueItemDto()).ToList(),
                pagination: PaginationUtil.ToMeta(page, limit, total));
        }

        public async Task<ApiResponse<List<ModeratorLogDto>>> GetQueueActivityAsync(
            string? action, Guid? moderatorId, DateTime? dateFrom, DateTime? dateTo, int page, int limit)
        {
            EnsureModerator();
            (page, limit) = PaginationUtil.Normalize(page, limit);

            Specification<ModeratorLog> spec = new ModeratorLogTargetTypeSpecification(TargetQueue);
            if (!string.IsNullOrWhiteSpace(action) && QueueActions.Contains(action.Trim().ToUpper()))
            {
                spec = spec.And(new ModeratorLogActionSpecification(action.Trim().ToUpper()));
            }
            if (moderatorId.HasValue)
            {
                spec = spec.And(new ModeratorLogByModeratorSpecification(moderatorId.Value));
            }
            if (dateFrom.HasValue)
            {
                spec = spec.And(new ModeratorLogCreatedFromSpecification(dateFrom.Value));
            }
            if (dateTo.HasValue)
            {
                spec = spec.And(new ModeratorLogCreatedBeforeSpecification(EndOfDayExclusive(dateTo.Value)));
            }

            return await PagedLogsAsync(spec, page, limit);
        }

        public async Task<ApiResponse<ModerationQueueItemDto>> AssignQueueItemAsync(Guid queueItemId, AssignQueueItemRequestDto? dto)
        {
            var moderatorId = EnsureModerator();
            var item = await _queueRepository.GetByIdAsync(queueItemId)
                ?? throw new NotFoundExceptions("Không tìm thấy mục trong hàng đợi kiểm duyệt");

            if (item.Status != QueueStatusEnum.OPEN && item.Status != QueueStatusEnum.IN_PROGRESS)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Mục này đã được xử lý");
            }

            var assigneeId = dto?.AssignTo ?? moderatorId;
            var assignee = await _userRepository.GetByIdAsync(assigneeId);
            if (assignee == null || (assignee.Role != UserRoleEnum.MODERATOR && assignee.Role != UserRoleEnum.ADMIN))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput,
                    "Người được giao phải là moderator hoặc admin");
            }

            if (item.Status == QueueStatusEnum.IN_PROGRESS && item.AssignedTo.HasValue
                && item.AssignedTo != assigneeId && !IsAdmin())
            {
                throw new CustomExceptions(StatusCodes.Status409Conflict, ErrorCodeEnums.InvalidInput,
                    "Task này đang được moderator khác xử lý");
            }

            var previousStatus = item.Status.ToString();
            item.Status = QueueStatusEnum.IN_PROGRESS;
            item.AssignedTo = assigneeId;
            item.AssignedAt = DateTime.UtcNow;
            _queueRepository.Update(item);
            await AddQueueLogAsync(moderatorId, item, "CLAIM", previousStatus, item.Status.ToString());
            await _unitOfWork.SaveChangesAsync();

            var result = item.ToModerationQueueItemDto();
            result.Users = new ModerationUserBriefDto { Id = assignee.Id, FullName = assignee.FullName, Email = assignee.Email };
            return ApiResponse<ModerationQueueItemDto>.Ok(result, "Nhận task thành công");
        }

        public async Task<ApiResponse<ModerationQueueItemDto>> ReleaseQueueItemAsync(Guid queueItemId)
        {
            var moderatorId = EnsureModerator();
            var item = await _queueRepository.GetByIdAsync(queueItemId)
                ?? throw new NotFoundExceptions("Không tìm thấy mục trong hàng đợi kiểm duyệt");

            if (item.Status != QueueStatusEnum.IN_PROGRESS)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Task này không ở trạng thái đang xử lý");
            }
            if (item.AssignedTo.HasValue && item.AssignedTo != moderatorId && !IsAdmin())
            {
                throw new AuthorizationException("Bạn chỉ có thể trả task do chính mình nhận");
            }

            var previousStatus = item.Status.ToString();
            item.Status = QueueStatusEnum.OPEN;
            item.AssignedTo = null;
            item.AssignedAt = null;
            _queueRepository.Update(item);
            await AddQueueLogAsync(moderatorId, item, "RELEASE", previousStatus, item.Status.ToString());
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<ModerationQueueItemDto>.Ok(item.ToModerationQueueItemDto(), "Trả task thành công");
        }

        public async Task<ApiResponse<QueueLockStatusDto>> CheckQueueAsync(string? targetType, string? targetId)
        {
            EnsureModerator();
            if (string.IsNullOrWhiteSpace(targetType) || !Guid.TryParse(targetId, out var id))
            {
                return ApiResponse<QueueLockStatusDto>.Ok(new QueueLockStatusDto { HasQueue = false });
            }

            var item = await _queueRepository.FristOrDefaultAsync(
                new QueueByTargetSpecification(targetType.Trim(), id).And(new QueueActiveSpecification()),
                new List<Expression<Func<ModerationQueue, object>>> { q => q.Assignee! },
                q => q.OrderByDescending(i => i.CreatedAt));

            if (item == null)
            {
                return ApiResponse<QueueLockStatusDto>.Ok(new QueueLockStatusDto { HasQueue = false });
            }

            return ApiResponse<QueueLockStatusDto>.Ok(new QueueLockStatusDto
            {
                HasQueue = true,
                QueueId = item.Id,
                Status = item.Status.ToString(),
                AssignedTo = item.AssignedTo,
                AssignedToName = item.Assignee?.FullName
            });
        }

        // ==========================================
        // 7. LOGS / KPI / MODERATORS
        // ==========================================

        public async Task<ApiResponse<List<ModeratorLogDto>>> GetLogsAsync(string? targetType, string? action, Guid? moderatorId, int page, int limit)
        {
            EnsureModerator();
            (page, limit) = PaginationUtil.Normalize(page, limit);

            Specification<ModeratorLog> spec = string.IsNullOrWhiteSpace(targetType)
                ? new ModeratorLogNotTargetTypeSpecification(TargetQueue)
                : new ModeratorLogTargetTypeSpecification(targetType.Trim());
            if (!string.IsNullOrWhiteSpace(action))
            {
                spec = spec.And(new ModeratorLogActionSpecification(action.Trim()));
            }
            if (moderatorId.HasValue)
            {
                spec = spec.And(new ModeratorLogByModeratorSpecification(moderatorId.Value));
            }

            return await PagedLogsAsync(spec, page, limit);
        }

        public async Task<ApiResponse<ModerationKpiDto>> GetKpiAsync(int days)
        {
            EnsureModerator();
            days = Math.Clamp(days <= 0 ? 30 : days, 1, 365);
            var since = DateTime.UtcNow.Date.AddDays(-(days - 1));

            var logs = await _logRepository.ToListAsync(
                new ModeratorLogNotTargetTypeSpecification(TargetQueue).And(new ModeratorLogCreatedFromSpecification(since)),
                new List<Expression<Func<ModeratorLog, object>>> { l => l.Moderator });

            var moderators = await _userRepository.ToListAsync(new UserRoleIdSpecification(UserRoleEnum.MODERATOR));
            var names = moderators.ToDictionary(m => m.Id, m => m.FullName);
            foreach (var log in logs.Where(l => l.Moderator != null))
            {
                names[log.ModeratorId] = log.Moderator.FullName;
            }

            static bool IsApproval(ModeratorLog l) => l.Action == "APPROVE";
            static bool IsRejection(ModeratorLog l) => l.Action == "REJECT";

            var items = names.Select(entry =>
            {
                var own = logs.Where(l => l.ModeratorId == entry.Key).ToList();
                var approvals = own.Count(IsApproval);
                var rejections = own.Count(IsRejection);
                return new ModerationKpiItemDto
                {
                    ModeratorId = entry.Key,
                    ModeratorName = entry.Value,
                    TotalActions = own.Count,
                    Approvals = approvals,
                    Rejections = rejections,
                    ReportHandled = own.Count(l => l.TargetType == TargetReport),
                    ReviewHandled = own.Count(l => l.TargetType == TargetFeedback),
                    AvgPerDay = Math.Round(own.Count / (double)days, 2),
                    ApprovalRate = approvals + rejections == 0
                        ? null
                        : Math.Round(approvals * 100.0 / (approvals + rejections), 1)
                };
            })
            .OrderByDescending(i => i.TotalActions)
            .ThenBy(i => i.ModeratorName)
            .ToList();

            var countsByDay = logs.GroupBy(l => l.CreatedAt.Date).ToDictionary(g => g.Key, g => g.Count());
            var trend = Enumerable.Range(0, days)
                .Select(offset => since.AddDays(offset))
                .Select(day => new ModerationKpiTrendDto
                {
                    Date = day.ToString("yyyy-MM-dd"),
                    Count = countsByDay.GetValueOrDefault(day)
                })
                .ToList();

            return ApiResponse<ModerationKpiDto>.Ok(new ModerationKpiDto
            {
                Period = new ModerationKpiPeriodDto { Days = days, Since = since },
                Moderators = items,
                Trend = trend,
                ActionBreakdown = logs.GroupBy(l => l.Action).ToDictionary(g => g.Key, g => g.Count()),
                Totals = new ModerationKpiTotalsDto
                {
                    TotalActions = logs.Count,
                    TotalApprovals = logs.Count(IsApproval),
                    TotalRejections = logs.Count(IsRejection),
                    TotalReportsHandled = logs.Count(l => l.TargetType == TargetReport),
                    TotalReviewsHandled = logs.Count(l => l.TargetType == TargetFeedback)
                }
            });
        }

        public async Task<ApiResponse<List<ModerationUserBriefDto>>> GetModeratorsAsync()
        {
            EnsureModerator();
            var users = await _userRepository.ToListAsync(
                new UserRoleIdSpecification(UserRoleEnum.MODERATOR).Or(new UserRoleIdSpecification(UserRoleEnum.ADMIN)),
                orderBy: q => q.OrderBy(u => u.FullName));

            return ApiResponse<List<ModerationUserBriefDto>>.Ok(users.Select(u => new ModerationUserBriefDto
            {
                Id = u.Id,
                FullName = u.FullName,
                Email = u.Email
            }).ToList());
        }

        // ==========================================
        // 8. USERS (TENANT / LANDLORD)
        // ==========================================

        public async Task<ApiResponse<List<ModeratorUserItemDto>>> GetUsersAsync(string? role, string? status, string? search, int page, int limit)
        {
            EnsureModerator();
            (page, limit) = PaginationUtil.Normalize(page, limit);

            Specification<User> spec = Enum.TryParse<UserRoleEnum>(role, true, out var userRole)
                    && (userRole == UserRoleEnum.TENANT || userRole == UserRoleEnum.LANDLORD)
                ? new UserRoleIdSpecification(userRole)
                : new UserRoleIdSpecification(UserRoleEnum.TENANT).Or(new UserRoleIdSpecification(UserRoleEnum.LANDLORD));
            if (Enum.TryParse<UserStatusEnum>(status, true, out var userStatus))
            {
                spec = spec.And(new UserStatusSpecification(userStatus));
            }
            if (!string.IsNullOrWhiteSpace(search))
            {
                spec = spec.And(new UserKeywordSpecification(search.Trim()));
            }

            var total = await _userRepository.CountAsync(spec);
            var users = await _userRepository.ToListAsync(spec, orderBy: q => q.OrderByDescending(u => u.CreatedAt), page: page, size: limit);

            var warningCounts = users.Count == 0
                ? new Dictionary<Guid, int>()
                : (await _warningRepository.ToListAsync(new UserWarningByUsersSpecification(users.Select(u => u.Id))))
                    .GroupBy(w => w.UserId)
                    .ToDictionary(g => g.Key, g => g.Count());

            var data = users.Select(u => u.ToModeratorUserItemDto(warningCounts.GetValueOrDefault(u.Id))).ToList();
            return ApiResponse<List<ModeratorUserItemDto>>.Ok(data, pagination: PaginationUtil.ToMeta(page, limit, total));
        }

        public async Task<ApiResponse<ModeratorUserDetailDto>> GetUserDetailAsync(Guid userId)
        {
            EnsureModerator();
            var user = await _userRepository.FristOrDefaultAsync(
                new UserIdSpecification(userId),
                new List<Expression<Func<User, object>>>
                {
                    u => u.Wallet!,
                    u => u.Preference!.PreferredDistricts,
                    u => u.LifestyleProfile!
                }) ?? throw new NotFoundExceptions("Không tìm thấy người dùng");

            var rentals = await _rentalRepository.ToListAsync(
                new ModerationRentalByOwnerSpecification(userId),
                new List<Expression<Func<Rental, object>>> { r => r.Rooms },
                q => q.OrderByDescending(r => r.CreatedAt));
            var preorders = await _preorderRepository.ToListAsync(
                new PreorderByUserSpecification(userId),
                orderBy: q => q.OrderByDescending(p => p.CreatedAt));
            var totalFavorites = await _favoriteRoomRepository.CountAsync(new FavoriteRoomByUserSpecification(userId));
            var warningCount = await _warningRepository.CountAsync(new UserWarningByUsersSpecification(new[] { userId }));

            var item = user.ToModeratorUserItemDto(warningCount);
            var detail = new ModeratorUserDetailDto
            {
                Id = item.Id,
                FullName = item.FullName,
                Email = item.Email,
                Phone = item.Phone,
                AvatarUrl = item.AvatarUrl,
                Role = item.Role,
                Status = item.Status,
                WarningCount = item.WarningCount,
                CreatedAt = item.CreatedAt,
                UpdatedAt = user.UpdatedAt,
                Wallet = user.Wallet == null ? null : new ModeratorUserWalletDto
                {
                    Id = user.Wallet.Id,
                    Balance = user.Wallet.Balance,
                    CreatedAt = user.Wallet.CreatedAt
                },
                Rentals = rentals.Select(r => new ModeratorUserRentalDto
                {
                    Id = r.Id,
                    Title = r.Title,
                    Status = r.Status.ToString(),
                    CreatedAt = r.CreatedAt,
                    Rooms = r.Rooms.Select(room => new ModeratorUserRoomRefDto { Id = room.Id }).ToList()
                }).ToList(),
                Preorders = preorders.Select(p => new ModeratorUserPreorderDto
                {
                    Id = p.Id,
                    Status = p.Status.ToString(),
                    PaymentStatus = p.PaymentStatus.ToString(),
                    DepositAmount = p.DepositAmount,
                    CreatedAt = p.CreatedAt
                }).ToList(),
                Stats = new ModeratorUserStatsDto
                {
                    TotalRentals = rentals.Count,
                    TotalFavorites = totalFavorites,
                    TotalPreorders = preorders.Count
                },
                Preference = user.Preference == null ? null : new ModeratorUserPreferenceDto
                {
                    BudgetMin = user.Preference.BudgetMin,
                    BudgetMax = user.Preference.BudgetMax,
                    PreferredLocation = user.Preference.PreferredDistricts.Count == 0
                        ? null
                        : string.Join("; ", user.Preference.PreferredDistricts.Select(d => $"{d.District}, {d.City}")),
                    PreferredGender = user.Preference.PreferredGender
                },
                LifestyleProfile = user.LifestyleProfile == null ? null : new ModeratorUserLifestyleDto
                {
                    PersonalityType = user.LifestyleProfile.PersonalityType
                }
            };

            return ApiResponse<ModeratorUserDetailDto>.Ok(detail);
        }

        public async Task<ApiResponse<ModeratorUserStatusResultDto>> UpdateUserStatusAsync(Guid userId, ModeratorUpdateUserStatusRequestDto dto)
        {
            var moderatorId = EnsureModerator();
            if (!Enum.TryParse<UserStatusEnum>(dto.Status, true, out var newStatus))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput,
                    "Trạng thái người dùng không hợp lệ (ACTIVE | INACTIVE | SUSPENDED | BANNED)");
            }

            var user = await _userRepository.GetByIdAsync(userId)
                ?? throw new NotFoundExceptions("Không tìm thấy người dùng");
            if (user.Id == moderatorId)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput,
                    "Không thể thay đổi trạng thái của chính mình");
            }
            if (user.Role == UserRoleEnum.ADMIN || user.Role == UserRoleEnum.MODERATOR)
            {
                throw new AuthorizationException("Không thể thay đổi trạng thái của quản trị viên hoặc moderator");
            }

            var previousStatus = user.Status;
            user.Status = newStatus;
            user.UpdatedAt = DateTime.UtcNow;
            _userRepository.Update(user);

            var action = newStatus switch
            {
                UserStatusEnum.BANNED => "BAN",
                UserStatusEnum.SUSPENDED => "SUSPEND",
                UserStatusEnum.ACTIVE => "UNSUSPEND",
                _ => "UPDATE_STATUS"
            };
            var reason = string.IsNullOrWhiteSpace(dto.Reason) ? null : dto.Reason.Trim();
            await RecordActionAsync(moderatorId, TargetUser, user.Id, action, previousStatus.ToString(), newStatus.ToString(), reason);
            await _unitOfWork.SaveChangesAsync();

            var message = newStatus switch
            {
                UserStatusEnum.BANNED => "Đã cấm người dùng",
                UserStatusEnum.ACTIVE => "Đã mở khóa người dùng",
                _ => "Cập nhật trạng thái người dùng thành công"
            };
            return ApiResponse<ModeratorUserStatusResultDto>.Ok(new ModeratorUserStatusResultDto
            {
                Id = user.Id,
                Status = newStatus.ToString(),
                PreviousStatus = previousStatus.ToString()
            }, message);
        }

        // ==========================================
        // HELPERS
        // ==========================================

        private Guid EnsureModerator()
        {
            return _currentUserService.EnsureRole(UserRoleEnum.MODERATOR, UserRoleEnum.ADMIN);
        }

        private bool IsAdmin()
        {
            return string.Equals(_currentUserService.UserRole, UserRoleEnum.ADMIN.ToString(), StringComparison.OrdinalIgnoreCase);
        }

        /// <summary>Upper bound for a "date to" filter: a date without time covers the whole day.</summary>
        private static DateTime EndOfDayExclusive(DateTime dateTo)
        {
            return dateTo.TimeOfDay == TimeSpan.Zero ? dateTo.Date.AddDays(1) : dateTo;
        }

        private async Task<ApiResponse<List<ModeratorLogDto>>> PagedLogsAsync(Specification<ModeratorLog> spec, int page, int limit)
        {
            var total = await _logRepository.CountAsync(spec);
            var logs = await _logRepository.ToListAsync(
                spec,
                new List<Expression<Func<ModeratorLog, object>>> { l => l.Moderator },
                q => q.OrderByDescending(l => l.CreatedAt),
                page, limit);

            return ApiResponse<List<ModeratorLogDto>>.Ok(
                logs.Select(l => l.ToModeratorLogDto()).ToList(),
                pagination: PaginationUtil.ToMeta(page, limit, total));
        }

        /// <summary>
        /// Writes a ModeratorLog row for a moderation action and resolves any open queue item for the same target.
        /// The caller saves changes.
        /// </summary>
        private async Task RecordActionAsync(Guid moderatorId, string targetType, Guid targetId, string action,
            string? previousStatus, string? newStatus, string? reason, object? metadata = null)
        {
            await _logRepository.AddAsync(new ModeratorLog
            {
                Id = Guid.NewGuid(),
                ModeratorId = moderatorId,
                TargetType = targetType,
                TargetId = targetId,
                Action = action,
                PreviousStatus = previousStatus,
                NewStatus = newStatus,
                Reason = reason,
                Metadata = metadata == null ? null : JsonSerializer.Serialize(metadata),
                CreatedAt = DateTime.UtcNow
            });

            var openItems = await _queueRepository.ToListAsync(
                new QueueByTargetSpecification(targetType, targetId).And(new QueueActiveSpecification()));
            foreach (var item in openItems)
            {
                var previous = item.Status.ToString();
                item.Status = QueueStatusEnum.RESOLVED;
                item.ResolvedAt = DateTime.UtcNow;
                item.AssignedTo ??= moderatorId;
                item.AssignedAt ??= DateTime.UtcNow;
                _queueRepository.Update(item);
                await AddQueueLogAsync(moderatorId, item, "RESOLVE", previous, item.Status.ToString());
            }
        }

        private Task AddQueueLogAsync(Guid moderatorId, ModerationQueue item, string action, string? previousStatus, string? newStatus)
        {
            return _logRepository.AddAsync(new ModeratorLog
            {
                Id = Guid.NewGuid(),
                ModeratorId = moderatorId,
                TargetType = TargetQueue,
                TargetId = item.Id,
                Action = action,
                PreviousStatus = previousStatus,
                NewStatus = newStatus,
                Metadata = JsonSerializer.Serialize(new
                {
                    queue_target_type = item.TargetType,
                    queue_target_id = item.TargetId,
                    queue_category = item.Category
                }),
                CreatedAt = DateTime.UtcNow
            });
        }
    }
}
