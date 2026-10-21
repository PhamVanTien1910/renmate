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
using DotnetBoilerplate.Domain.Specifications.Preorders;
using DotnetBoilerplate.Domain.Specifications.RentalPeriods;
using DotnetBoilerplate.Domain.Specifications.Users;
using Microsoft.AspNetCore.Http;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Application.Services.Contracts
{
    public class RoomTenancyService : IRoomTenancyService
    {
        private const int TenantSearchLimit = 20;

        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUserService _currentUserService;
        private readonly IRoomRepository _roomRepository;
        private readonly IRentalRepository _rentalRepository;
        private readonly IRoomRentalPeriodRepository _rentalPeriodRepository;
        private readonly IPreorderRepository _preorderRepository;
        private readonly IUserRepository _userRepository;
        private readonly IFavoriteRoomRepository _favoriteRoomRepository;
        private readonly INotificationRepository _notificationRepository;

        public RoomTenancyService(
            IUnitOfWork unitOfWork,
            ICurrentUserService currentUserService,
            IRoomRepository roomRepository,
            IRentalRepository rentalRepository,
            IRoomRentalPeriodRepository rentalPeriodRepository,
            IPreorderRepository preorderRepository,
            IUserRepository userRepository,
            IFavoriteRoomRepository favoriteRoomRepository,
            INotificationRepository notificationRepository)
        {
            _unitOfWork = unitOfWork;
            _currentUserService = currentUserService;
            _roomRepository = roomRepository;
            _rentalRepository = rentalRepository;
            _rentalPeriodRepository = rentalPeriodRepository;
            _preorderRepository = preorderRepository;
            _userRepository = userRepository;
            _favoriteRoomRepository = favoriteRoomRepository;
            _notificationRepository = notificationRepository;
        }

        public async Task<ApiResponse<RoomContractCreatedDto>> CreateContractAsync(Guid roomId, CreateRoomContractDto dto)
        {
            var room = await GetOwnedRoomAsync(roomId);

            if (room.Status == RoomStatusEnum.PENDING || room.Status == RoomStatusEnum.MAINTENANCE)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Phòng chưa được duyệt hoặc đang bảo trì, không thể thêm người thuê.");
            }

            if (dto.TenantId == Guid.Empty)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Vui lòng chọn người thuê.");
            }
            if (dto.StartDate == default)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Vui lòng chọn ngày bắt đầu thuê.");
            }

            var startDate = ToUtcDate(dto.StartDate);
            DateTime? endDate = dto.EndDate.HasValue ? ToUtcDate(dto.EndDate.Value) : null;
            if (endDate.HasValue && endDate.Value <= startDate)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Ngày kết thúc phải sau ngày bắt đầu thuê.");
            }
            if (dto.ActualPrice < 0 || (dto.Deposit ?? 0) < 0)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Giá thuê và tiền cọc không được âm.");
            }

            var tenant = await _userRepository.GetByIdAsync(dto.TenantId);
            if (tenant == null || tenant.Role != UserRoleEnum.TENANT)
            {
                throw new NotFoundExceptions("Không tìm thấy người thuê.");
            }
            if (tenant.Status != UserStatusEnum.ACTIVE)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Tài khoản người thuê đang không hoạt động.");
            }

            var activeInRoom = new RentalPeriodByRoomSpecification(roomId).And(new RentalPeriodActiveSpecification());
            if (await _rentalPeriodRepository.ExistsAsync(activeInRoom.And(new RentalPeriodByUserSpecification(tenant.Id))))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Người thuê này đang ở trong phòng.");
            }

            var activeCount = await _rentalPeriodRepository.CountAsync(activeInRoom);
            var capacity = Math.Max(1, room.MaxOccupants);
            if (activeCount >= capacity)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Phòng đã đủ số người ở tối đa.");
            }

            // Link the tenant's paid, still-open preorder on this room (if any) to the new rental period
            var preorder = await FindLinkablePreorderAsync(roomId, tenant.Id);

            var period = new RoomRentalPeriod
            {
                Id = Guid.NewGuid(),
                RoomId = roomId,
                UserId = tenant.Id,
                PreorderId = preorder?.Id,
                StartDate = startDate,
                EndDate = endDate,
                ActualPrice = dto.ActualPrice > 0 ? dto.ActualPrice : room.Price,
                Deposit = dto.Deposit ?? 0,
                Status = RentalPeriodStatusEnum.ACTIVE,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            await _rentalPeriodRepository.AddAsync(period);

            if (preorder != null && preorder.Status != PreorderStatusEnum.CONFIRMED)
            {
                preorder.Status = PreorderStatusEnum.CONFIRMED;
                preorder.UpdatedAt = DateTime.UtcNow;
                _preorderRepository.Update(preorder);
            }

            if (activeCount + 1 >= capacity && room.Status != RoomStatusEnum.RENTED)
            {
                room.Status = RoomStatusEnum.RENTED;
                room.UpdatedAt = DateTime.UtcNow;
                _roomRepository.Update(room);
            }

            await _notificationRepository.AddAsync(NotificationFactory.Create(
                tenant.Id,
                "Hợp đồng thuê phòng mới",
                $"Chủ trọ đã thêm bạn vào phòng {room.Title} từ ngày {startDate:dd/MM/yyyy}.",
                "RENTAL_CONTRACT",
                "ROOM_RENTAL_PERIOD",
                period.Id));

            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<RoomContractCreatedDto>.Ok(period.ToRoomContractCreatedDto(room), "Thêm người thuê vào phòng thành công");
        }

        public async Task<ApiResponse<RoomTenantsDto>> GetRoomTenantsAsync(Guid roomId)
        {
            await GetOwnedRoomAsync(roomId);

            var periods = await _rentalPeriodRepository.ToListAsync(
                new RentalPeriodByRoomSpecification(roomId),
                new List<Expression<Func<RoomRentalPeriod, object>>> { p => p.User },
                q => q.OrderByDescending(p => p.StartDate));

            var preorders = await _preorderRepository.ToListAsync(
                new PreorderByRoomSpecification(roomId),
                new List<Expression<Func<Preorder, object>>> { p => p.User },
                q => q.OrderByDescending(p => p.CreatedAt));

            var data = new RoomTenantsDto
            {
                Rentals = periods.Select(p => p.ToRoomTenantItemDto()).ToList(),
                Preorders = preorders.Select(p => p.ToRoomPreorderItemDto()).ToList()
            };
            return ApiResponse<RoomTenantsDto>.Ok(data);
        }

        public async Task<ApiResponse<List<TenantSearchResultDto>>> SearchTenantsAsync(string? q)
        {
            var userId = _currentUserService.EnsureRole(UserRoleEnum.LANDLORD, UserRoleEnum.ADMIN);

            var keyword = (q ?? "").Trim();
            if (keyword.Length < 2)
            {
                return ApiResponse<List<TenantSearchResultDto>>.Ok(new List<TenantSearchResultDto>());
            }

            var spec = new UserRoleIdSpecification(UserRoleEnum.TENANT)
                .And(new UserStatusSpecification(UserStatusEnum.ACTIVE))
                .And(new UserNotIdSpecification(userId))
                .And(new UserKeywordSpecification(keyword));

            var users = await _userRepository.ToListAsync(spec, null, query => query.OrderBy(u => u.FullName), 1, TenantSearchLimit);
            return ApiResponse<List<TenantSearchResultDto>>.Ok(users.Select(u => u.ToTenantSearchResultDto()).ToList());
        }

        public async Task<ApiResponse<List<RoomWisherDto>>> GetRoomWishersAsync(Guid roomId)
        {
            await GetOwnedRoomAsync(roomId);

            var favorites = await _favoriteRoomRepository.ToListAsync(
                new FavoriteRoomByRoomSpecification(roomId),
                new List<Expression<Func<FavoriteRoom, object>>> { f => f.User },
                q => q.OrderBy(f => f.CreatedAt));

            var preorders = await _preorderRepository.ToListAsync(
                new PreorderByRoomSpecification(roomId),
                orderBy: q => q.OrderByDescending(p => p.CreatedAt));
            var latestPreorderByUser = preorders
                .GroupBy(p => p.UserId)
                .ToDictionary(g => g.Key, g => g.First());

            var data = favorites.Select(f =>
            {
                latestPreorderByUser.TryGetValue(f.UserId, out var preorder);
                return new RoomWisherDto
                {
                    UserId = f.UserId,
                    RoomId = f.RoomId,
                    FavoritedAt = f.CreatedAt,
                    User = f.User.ToRoomPersonBriefDto(),
                    HasPriorityPreorder = preorder != null && IsPriorityPreorder(preorder),
                    Preorder = preorder?.ToRoomWisherPreorderDto()
                };
            })
            // Paid preorders first (deposit priority), then by favorite time
            .OrderByDescending(w => w.HasPriorityPreorder)
            .ThenBy(w => w.FavoritedAt)
            .ToList();

            return ApiResponse<List<RoomWisherDto>>.Ok(data);
        }

        // ---------------------------------------------------------

        private async Task<Room> GetOwnedRoomAsync(Guid roomId)
        {
            var userId = _currentUserService.EnsureRole(UserRoleEnum.LANDLORD, UserRoleEnum.ADMIN);

            var room = await _roomRepository.GetByIdAsync(roomId);
            if (room == null)
            {
                throw new NotFoundExceptions("Không tìm thấy phòng.");
            }

            var isAdmin = string.Equals(_currentUserService.UserRole, UserRoleEnum.ADMIN.ToString(), StringComparison.OrdinalIgnoreCase);
            if (!isAdmin)
            {
                var rental = await _rentalRepository.GetByIdAsync(room.RentalId);
                if (rental == null || rental.OwnerId != userId)
                {
                    throw new AuthorizationException("Bạn không có quyền quản lý phòng này");
                }
            }

            return room;
        }

        private async Task<Preorder?> FindLinkablePreorderAsync(Guid roomId, Guid tenantId)
        {
            var candidates = await _preorderRepository.ToListAsync(
                new PreorderByRoomSpecification(roomId)
                    .And(new PreorderByUserSpecification(tenantId))
                    .And(new PreorderPaymentStatusSpecification(PreorderPaymentEnum.PAID)),
                orderBy: q => q.OrderByDescending(p => p.CreatedAt));

            foreach (var candidate in candidates.Where(IsPriorityPreorder))
            {
                // A preorder can back only one rental period
                if (!await _rentalPeriodRepository.ExistsAsync(new RentalPeriodByPreorderSpecification(candidate.Id)))
                {
                    return await _preorderRepository.GetByIdAsync(candidate.Id);
                }
            }
            return null;
        }

        private static bool IsPriorityPreorder(Preorder preorder)
        {
            return preorder.PaymentStatus == PreorderPaymentEnum.PAID
                && (preorder.Status == PreorderStatusEnum.PENDING || preorder.Status == PreorderStatusEnum.CONFIRMED);
        }

        private static DateTime ToUtcDate(DateTime value)
        {
            var utc = value.Kind switch
            {
                DateTimeKind.Utc => value,
                DateTimeKind.Local => value.ToUniversalTime(),
                _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
            };
            return utc;
        }
    }
}
