using RentMate.Application.Dtos;
using RentMate.Application.Exceptions;
using RentMate.Application.Mapper;
using RentMate.Application.Repositories;
using RentMate.Application.Services.CurrentUser;
using RentMate.Application.Utils;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Domain.Specifications;
using RentMate.Domain.Specifications.Favorites;
using RentMate.Domain.Specifications.Users;
using Microsoft.AspNetCore.Http;
using System.Globalization;

namespace RentMate.Application.Services.AdminManagement
{
    public class AdminUserManagementService : IAdminUserManagementService
    {
        private const int MaxLimit = 100;

        private readonly IUnitOfWork _unitOfWork;
        private readonly IUserRepository _userRepository;
        private readonly IFavoriteRoomRepository _favoriteRoomRepository;
        private readonly INotificationRepository _notificationRepository;
        private readonly ICurrentUserService _currentUserService;

        public AdminUserManagementService(
            IUnitOfWork unitOfWork,
            IUserRepository userRepository,
            IFavoriteRoomRepository favoriteRoomRepository,
            INotificationRepository notificationRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _userRepository = userRepository;
            _favoriteRoomRepository = favoriteRoomRepository;
            _notificationRepository = notificationRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<AdminUserItemDto>>> GetUsersAsync(
            int page,
            int limit,
            string? role,
            string? status,
            string? search,
            string? createdFrom = null,
            string? createdTo = null)
        {
            _currentUserService.EnsureRole(UserRoleEnum.ADMIN);
            (page, limit) = PaginationUtil.Normalize(page, limit);
            limit = Math.Min(limit, MaxLimit);

            Specification<User>? spec = null;
            if (Enum.TryParse<UserRoleEnum>(role, true, out var roleEnum))
            {
                spec = Combine(spec, new UserRoleIdSpecification(roleEnum));
            }
            if (Enum.TryParse<UserStatusEnum>(status, true, out var statusEnum))
            {
                spec = Combine(spec, new UserStatusSpecification(statusEnum));
            }
            if (!string.IsNullOrWhiteSpace(search))
            {
                spec = Combine(spec, new UserKeywordSpecification(search.Trim()));
            }
            var fromUtc = TryParseUtc(createdFrom);
            var toUtc = TryParseUtc(createdTo);
            if (fromUtc.HasValue || toUtc.HasValue)
            {
                spec = Combine(spec, new UserCreatedRangeSpecification(fromUtc, toUtc));
            }

            var total = await _userRepository.CountAsync(spec);
            var users = await _userRepository.ToListAsync(
                spec,
                orderBy: q => q.OrderByDescending(u => u.CreatedAt),
                page: page,
                size: limit);

            var dtos = users.Select(u => u.ToAdminUserItemDto()).ToList();
            return ApiResponse<List<AdminUserItemDto>>.Ok(dtos, pagination: PaginationUtil.ToMeta(page, limit, total));
        }

        public async Task<ApiResponse<AdminUserDetailDto>> GetUserDetailAsync(Guid userId)
        {
            _currentUserService.EnsureRole(UserRoleEnum.ADMIN);
            var user = await _userRepository.GetAdminDetailAsync(userId)
                ?? throw new NotFoundExceptions("Không tìm thấy người dùng");

            var totalFavorites = await _favoriteRoomRepository.CountAsync(new FavoriteRoomByUserSpecification(userId));
            return ApiResponse<AdminUserDetailDto>.Ok(user.ToAdminUserDetailDto(totalFavorites));
        }

        public async Task<ApiResponse<AdminUserChangeResultDto>> UpdateUserRoleAsync(Guid userId, AdminUpdateUserRoleDto dto)
        {
            var adminId = _currentUserService.EnsureRole(UserRoleEnum.ADMIN);
            if (!Enum.TryParse<UserRoleEnum>(dto.Role, true, out var newRole) || !Enum.IsDefined(newRole))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Vai trò không hợp lệ");
            }

            var user = await GetEditableUserAsync(userId, adminId);
            if (user.Role == newRole)
            {
                return ApiResponse<AdminUserChangeResultDto>.Ok(ToChangeResult(user), "Vai trò không thay đổi");
            }

            var previousRole = user.Role;
            user.Role = newRole;
            user.UpdatedAt = DateTime.UtcNow;
            _userRepository.Update(user);

            await _notificationRepository.AddAsync(NotificationFactory.Create(
                user.Id,
                "Vai trò tài khoản đã thay đổi",
                $"Quản trị viên đã đổi vai trò tài khoản của bạn từ {previousRole} sang {newRole}.",
                "ACCOUNT_ROLE_CHANGED",
                "USER",
                user.Id));

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<AdminUserChangeResultDto>.Ok(ToChangeResult(user), "Cập nhật vai trò người dùng thành công");
        }

        public async Task<ApiResponse<AdminUserChangeResultDto>> UpdateUserStatusAsync(Guid userId, AdminUpdateUserStatusDto dto)
        {
            var adminId = _currentUserService.EnsureRole(UserRoleEnum.ADMIN);
            if (!Enum.TryParse<UserStatusEnum>(dto.Status, true, out var newStatus) || !Enum.IsDefined(newStatus))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Trạng thái không hợp lệ");
            }

            var user = await GetEditableUserAsync(userId, adminId);
            if (user.Status == newStatus)
            {
                return ApiResponse<AdminUserChangeResultDto>.Ok(ToChangeResult(user), "Trạng thái không thay đổi");
            }

            user.Status = newStatus;
            user.UpdatedAt = DateTime.UtcNow;
            _userRepository.Update(user);

            await _notificationRepository.AddAsync(NotificationFactory.Create(
                user.Id,
                "Trạng thái tài khoản đã thay đổi",
                $"Tài khoản của bạn đã được chuyển sang trạng thái {newStatus}.",
                "ACCOUNT_STATUS_CHANGED",
                "USER",
                user.Id));

            await _unitOfWork.SaveChangesAsync();
            var message = newStatus == UserStatusEnum.BANNED
                ? "Đã khóa tài khoản người dùng"
                : "Cập nhật trạng thái người dùng thành công";
            return ApiResponse<AdminUserChangeResultDto>.Ok(ToChangeResult(user), message);
        }

        // Admins cannot change their own role/status (lock-out) nor another admin's account (same rule as AdminService)
        private async Task<User> GetEditableUserAsync(Guid userId, Guid adminId)
        {
            if (userId == adminId)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Bạn không thể tự thay đổi vai trò hoặc trạng thái của chính mình");
            }

            var user = await _userRepository.FristOrDefaultAsync(new UserIdSpecification(userId))
                ?? throw new NotFoundExceptions("Không tìm thấy người dùng");
            if (user.Role == UserRoleEnum.ADMIN)
            {
                throw new AuthorizationException("Không thể thay đổi tài khoản của quản trị viên khác");
            }
            return user;
        }

        private static Specification<User> Combine(Specification<User>? left, Specification<User> right)
        {
            return left == null ? right : left.And(right);
        }

        private static DateTime? TryParseUtc(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            if (!DateTimeOffset.TryParse(raw.Trim(), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var dto))
            {
                return null;
            }
            return DateTime.SpecifyKind(dto.UtcDateTime, DateTimeKind.Unspecified);
        }

        private static AdminUserChangeResultDto ToChangeResult(User user)
        {
            return new AdminUserChangeResultDto
            {
                Id = user.Id,
                Role = user.Role.ToString(),
                Status = user.Status.ToString()
            };
        }
    }
}
