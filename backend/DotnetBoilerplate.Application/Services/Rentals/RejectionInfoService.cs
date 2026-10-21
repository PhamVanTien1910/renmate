using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Moderation;
using Microsoft.AspNetCore.Http;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Application.Services.Rentals
{
    public class RejectionInfoService : IRejectionInfoService
    {
        // TargetType spellings a moderation log may use for each kind of target
        private static readonly Dictionary<string, string[]> TargetTypeAliases = new()
        {
            ["RENTAL"] = new[] { "RENTAL", "Rental", "rental" },
            ["ROOM"] = new[] { "ROOM", "Room", "room", "ROOM_POST", "room_post" }
        };

        private static readonly string[] RejectedStatuses = { "VIOLATE", "MAINTENANCE", "REJECTED" };

        private readonly ICurrentUserService _currentUserService;
        private readonly IModeratorLogRepository _moderatorLogRepository;
        private readonly IRentalRepository _rentalRepository;
        private readonly IRoomRepository _roomRepository;
        private readonly IUserRepository _userRepository;

        public RejectionInfoService(
            ICurrentUserService currentUserService,
            IModeratorLogRepository moderatorLogRepository,
            IRentalRepository rentalRepository,
            IRoomRepository roomRepository,
            IUserRepository userRepository)
        {
            _currentUserService = currentUserService;
            _moderatorLogRepository = moderatorLogRepository;
            _rentalRepository = rentalRepository;
            _roomRepository = roomRepository;
            _userRepository = userRepository;
        }

        public async Task<ApiResponse<ModerationRejectionInfoDto>> GetRejectionInfoAsync(string? targetType, Guid? targetId)
        {
            var userId = _currentUserService.EnsureRole(UserRoleEnum.LANDLORD, UserRoleEnum.ADMIN, UserRoleEnum.MODERATOR);

            var type = NormalizeTargetType(targetType);
            if (type == null || !targetId.HasValue || targetId.Value == Guid.Empty)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "targetType (RENTAL | ROOM) và targetId là bắt buộc.");
            }

            var canSeeAll = !string.Equals(_currentUserService.UserRole, UserRoleEnum.LANDLORD.ToString(), StringComparison.OrdinalIgnoreCase);

            // Current moderation state of the target, used when no log exists
            string currentStatus;
            bool currentlyRejected;
            DateTime? moderatedAt;
            Guid? moderatedBy;

            if (type == "RENTAL")
            {
                var rental = await _rentalRepository.GetByIdAsync(targetId.Value) ?? throw new NotFoundExceptions("Không tìm thấy khu trọ.");
                if (!canSeeAll && rental.OwnerId != userId)
                    throw new AuthorizationException("Bạn không có quyền xem thông tin khu trọ này");

                currentStatus = rental.Status.ToString();
                currentlyRejected = rental.Status == RentalStatusEnum.VIOLATE;
                moderatedAt = rental.ModeratedAt;
                moderatedBy = rental.ModeratedBy;
            }
            else
            {
                var room = await _roomRepository.GetByIdAsync(targetId.Value) ?? throw new NotFoundExceptions("Không tìm thấy phòng.");
                if (!canSeeAll)
                {
                    var rental = await _rentalRepository.GetByIdAsync(room.RentalId);
                    if (rental == null || rental.OwnerId != userId)
                        throw new AuthorizationException("Bạn không có quyền xem thông tin phòng này");
                }

                currentStatus = room.Status.ToString();
                // Moderator rejection puts a room into MAINTENANCE and stamps ModeratedAt
                currentlyRejected = room.Status == RoomStatusEnum.MAINTENANCE && room.ModeratedAt.HasValue;
                moderatedAt = room.ModeratedAt;
                moderatedBy = room.ModeratedBy;
            }

            var latestLog = (await _moderatorLogRepository.ToListAsync(
                BuildTargetSpecification(type, targetId.Value),
                new List<Expression<Func<ModeratorLog, object>>> { l => l.Moderator },
                q => q.OrderByDescending(l => l.CreatedAt),
                1, 1)).FirstOrDefault();

            if (latestLog != null)
            {
                if (!IsRejection(latestLog))
                {
                    return ApiResponse<ModerationRejectionInfoDto>.Ok(new ModerationRejectionInfoDto { HasRejection = false });
                }

                return ApiResponse<ModerationRejectionInfoDto>.Ok(new ModerationRejectionInfoDto
                {
                    HasRejection = true,
                    Reason = latestLog.Reason,
                    ModeratorName = latestLog.Moderator?.FullName,
                    RejectedAt = latestLog.CreatedAt,
                    PreviousStatus = latestLog.PreviousStatus,
                    NewStatus = latestLog.NewStatus ?? currentStatus
                });
            }

            if (!currentlyRejected)
            {
                return ApiResponse<ModerationRejectionInfoDto>.Ok(new ModerationRejectionInfoDto { HasRejection = false });
            }

            // Rejected without a log entry: no reason was recorded
            string? moderatorName = null;
            if (moderatedBy.HasValue)
            {
                moderatorName = (await _userRepository.GetByIdAsync(moderatedBy.Value))?.FullName;
            }

            return ApiResponse<ModerationRejectionInfoDto>.Ok(new ModerationRejectionInfoDto
            {
                HasRejection = true,
                Reason = null,
                ModeratorName = moderatorName,
                RejectedAt = moderatedAt,
                PreviousStatus = null,
                NewStatus = currentStatus
            });
        }

        private static string? NormalizeTargetType(string? targetType)
        {
            var t = (targetType ?? "").Trim().ToUpperInvariant();
            return t switch
            {
                "RENTAL" => "RENTAL",
                "ROOM" or "ROOM_POST" => "ROOM",
                _ => null
            };
        }

        private static Specification<ModeratorLog> BuildTargetSpecification(string type, Guid targetId)
        {
            var aliases = TargetTypeAliases[type];
            Specification<ModeratorLog> spec = new ModeratorLogByTargetSpecification(aliases[0], targetId);
            foreach (var alias in aliases.Skip(1))
            {
                spec = spec.Or(new ModeratorLogByTargetSpecification(alias, targetId));
            }
            return spec;
        }

        private static bool IsRejection(ModeratorLog log)
        {
            if (!string.IsNullOrEmpty(log.Action) && log.Action.Contains("REJECT", StringComparison.OrdinalIgnoreCase))
                return true;
            return !string.IsNullOrEmpty(log.NewStatus)
                && RejectedStatuses.Contains(log.NewStatus.Trim().ToUpperInvariant());
        }
    }
}
