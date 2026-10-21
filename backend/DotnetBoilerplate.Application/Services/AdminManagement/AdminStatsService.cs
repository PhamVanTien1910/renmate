using System.Globalization;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications.Admin;
using DotnetBoilerplate.Domain.Specifications.Rentals;
using DotnetBoilerplate.Domain.Specifications.Users;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    public class AdminStatsService : IAdminStatsService
    {
        private const int DefaultKpiRangeDays = 30;

        private readonly IUserRepository _userRepository;
        private readonly IRentalRepository _rentalRepository;
        private readonly IRoomRepository _roomRepository;
        private readonly IWalletRepository _walletRepository;
        private readonly IFeedbackRepository _feedbackRepository;
        private readonly IPreorderRepository _preorderRepository;
        private readonly IModerationQueueRepository _moderationQueueRepository;
        private readonly IModeratorLogRepository _moderatorLogRepository;
        private readonly ICurrentUserService _currentUserService;

        public AdminStatsService(
            IUserRepository userRepository,
            IRentalRepository rentalRepository,
            IRoomRepository roomRepository,
            IWalletRepository walletRepository,
            IFeedbackRepository feedbackRepository,
            IPreorderRepository preorderRepository,
            IModerationQueueRepository moderationQueueRepository,
            IModeratorLogRepository moderatorLogRepository,
            ICurrentUserService currentUserService)
        {
            _userRepository = userRepository;
            _rentalRepository = rentalRepository;
            _roomRepository = roomRepository;
            _walletRepository = walletRepository;
            _feedbackRepository = feedbackRepository;
            _preorderRepository = preorderRepository;
            _moderationQueueRepository = moderationQueueRepository;
            _moderatorLogRepository = moderatorLogRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<AdminStatsDto>> GetAdminStatsAsync()
        {
            _currentUserService.EnsureRole(UserRoleEnum.ADMIN);

            var stats = new AdminStatsDto();
            stats.Users.Total = await _userRepository.CountAsync();
            stats.Users.ByRole.Admins = await _userRepository.CountAsync(new UserRoleIdSpecification(UserRoleEnum.ADMIN));
            stats.Users.ByRole.Landlords = await _userRepository.CountAsync(new UserRoleIdSpecification(UserRoleEnum.LANDLORD));
            stats.Users.ByRole.Tenants = await _userRepository.CountAsync(new UserRoleIdSpecification(UserRoleEnum.TENANT));
            stats.Users.ByRole.Moderators = await _userRepository.CountAsync(new UserRoleIdSpecification(UserRoleEnum.MODERATOR));
            stats.Users.ByStatus.Active = await _userRepository.CountAsync(new UserStatusSpecification(UserStatusEnum.ACTIVE));
            stats.Users.ByStatus.Banned = await _userRepository.CountAsync(new UserStatusSpecification(UserStatusEnum.BANNED));

            stats.Rentals.Total = await _rentalRepository.CountAsync();
            stats.Rooms.Total = await _roomRepository.CountAsync();
            stats.Feedback.Total = await _feedbackRepository.CountAsync();
            stats.Preorders.Total = await _preorderRepository.CountAsync();

            // IWalletRepository has no aggregate method; wallets are one row per user so this stays small.
            var wallets = await _walletRepository.ToListAsync();
            stats.Wallets.Total = wallets.Count;
            stats.Wallets.TotalBalance = wallets.Sum(w => w.Balance);

            return ApiResponse<AdminStatsDto>.Ok(stats);
        }

        public async Task<ApiResponse<AdminRentalStatsDto>> GetRentalStatsAsync()
        {
            _currentUserService.EnsureRole(UserRoleEnum.ADMIN, UserRoleEnum.MODERATOR);

            var now = DateTime.UtcNow;
            var startOfMonth = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
            var stats = new AdminRentalStatsDto
            {
                Total = await _rentalRepository.CountAsync(),
                ThisMonth = await _rentalRepository.CountAsync(new RentalCreatedFromSpecification(startOfMonth))
            };
            stats.ByStatus.Available = await CountRentalsAsync(RentalStatusEnum.AVAILABLE);
            stats.ByStatus.Unavailable = await CountRentalsAsync(RentalStatusEnum.UNAVAILABLE);
            stats.ByStatus.Hidden = await CountRentalsAsync(RentalStatusEnum.HIDDEN);
            stats.ByStatus.Violate = await CountRentalsAsync(RentalStatusEnum.VIOLATE);
            stats.ByStatus.Pending = await CountRentalsAsync(RentalStatusEnum.PENDING);
            stats.ByStatus.Suspend = await CountRentalsAsync(RentalStatusEnum.SUSPEND);

            return ApiResponse<AdminRentalStatsDto>.Ok(stats);
        }

        public async Task<ApiResponse<AdminModeratorKpiDataDto>> GetModeratorKpisAsync(string? from, string? to)
        {
            _currentUserService.EnsureRole(UserRoleEnum.ADMIN);

            var rangeTo = ParseDate(to, endOfDay: true) ?? DateTime.UtcNow;
            var rangeFrom = ParseDate(from, endOfDay: false) ?? rangeTo.Date.AddDays(-DefaultKpiRangeDays);
            if (rangeFrom > rangeTo)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Khoảng thời gian không hợp lệ: 'from' phải trước 'to'");
            }

            var moderators = await _userRepository.ToListAsync(
                new UserRoleIdSpecification(UserRoleEnum.MODERATOR),
                orderBy: q => q.OrderBy(u => u.FullName));

            var result = new AdminModeratorKpiDataDto
            {
                Range = new AdminKpiRangeDto { From = rangeFrom, To = rangeTo }
            };
            if (moderators.Count == 0)
            {
                return ApiResponse<AdminModeratorKpiDataDto>.Ok(result);
            }

            var moderatorIds = moderators.Select(m => m.Id).ToList();
            var queueSpec = new ModerationQueueAssignedToSpecification(moderatorIds).And(
                new ModerationQueueOpenSpecification()
                    .Or(new ModerationQueueResolvedBetweenSpecification(rangeFrom, rangeTo))
                    .Or(new ModerationQueueEscalatedBetweenSpecification(rangeFrom, rangeTo)));
            var queueItems = await _moderationQueueRepository.ToListAsync(queueSpec);
            var queueByModerator = queueItems
                .GroupBy(q => q.AssignedTo!.Value)
                .ToDictionary(g => g.Key, g => g.ToList());

            var logs = await _moderatorLogRepository.ToListAsync(new ModeratorLogCreatedBetweenSpecification(rangeFrom, rangeTo));
            var logCounts = logs.GroupBy(l => l.ModeratorId).ToDictionary(g => g.Key, g => g.Count());

            foreach (var moderator in moderators)
            {
                var items = queueByModerator.TryGetValue(moderator.Id, out var list) ? list : new List<ModerationQueue>();
                result.Moderators.Add(new AdminModeratorKpiItemDto
                {
                    Id = moderator.Id,
                    FullName = moderator.FullName,
                    Email = moderator.Email,
                    Status = moderator.Status.ToString(),
                    Queue = BuildQueueKpi(items, rangeFrom, rangeTo),
                    ActionsInRange = logCounts.TryGetValue(moderator.Id, out var count) ? count : 0
                });
            }

            return ApiResponse<AdminModeratorKpiDataDto>.Ok(result);
        }

        private Task<int> CountRentalsAsync(RentalStatusEnum status)
        {
            return _rentalRepository.CountAsync(new RentalStatusSpecification(status));
        }

        private static AdminModeratorKpiQueueDto BuildQueueKpi(List<ModerationQueue> items, DateTime from, DateTime to)
        {
            var resolved = items
                .Where(q => q.Status == QueueStatusEnum.RESOLVED && q.ResolvedAt >= from && q.ResolvedAt <= to)
                .ToList();
            var escalated = items.Count(q => q.Status == QueueStatusEnum.ESCALATED
                && (q.AssignedAt ?? q.CreatedAt) >= from
                && (q.AssignedAt ?? q.CreatedAt) <= to);
            var durations = resolved
                .Select(q => (q.ResolvedAt!.Value - (q.AssignedAt ?? q.CreatedAt)).TotalMilliseconds)
                .Where(ms => ms >= 0)
                .ToList();

            return new AdminModeratorKpiQueueDto
            {
                OpenAssigned = items.Count(q => q.Status == QueueStatusEnum.OPEN || q.Status == QueueStatusEnum.IN_PROGRESS),
                ResolvedInRange = resolved.Count,
                EscalatedInRange = escalated,
                AvgResolutionMs = durations.Count == 0 ? null : Math.Round(durations.Average())
            };
        }

        // Accepts "yyyy-MM-dd" (from <input type="date">) or a full ISO timestamp; a date-only 'to' covers the whole day.
        private static DateTime? ParseDate(string? value, bool endOfDay)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                return null;
            }
            if (!DateTime.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var parsed))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, $"Ngày không hợp lệ: {value}");
            }
            parsed = DateTime.SpecifyKind(parsed, DateTimeKind.Utc);
            var isDateOnly = value.Trim().Length <= 10;
            return endOfDay && isDateOnly ? parsed.Date.AddDays(1).AddTicks(-1) : parsed;
        }
    }
}
