using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    public class RentalStatusService : IRentalStatusService
    {
        private const string RentalTargetType = "RENTAL";
        private const string UpdateStatusAction = "UPDATE_RENTAL_STATUS";

        // Owners may only toggle visibility, and only while the rental is not under moderation/sanction
        private static readonly RentalStatusEnum[] OwnerAllowedStatuses =
        {
            RentalStatusEnum.AVAILABLE,
            RentalStatusEnum.UNAVAILABLE,
            RentalStatusEnum.HIDDEN
        };

        private readonly IUnitOfWork _unitOfWork;
        private readonly IRentalRepository _rentalRepository;
        private readonly IModeratorLogRepository _moderatorLogRepository;
        private readonly INotificationRepository _notificationRepository;
        private readonly ICurrentUserService _currentUserService;

        public RentalStatusService(
            IUnitOfWork unitOfWork,
            IRentalRepository rentalRepository,
            IModeratorLogRepository moderatorLogRepository,
            INotificationRepository notificationRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _rentalRepository = rentalRepository;
            _moderatorLogRepository = moderatorLogRepository;
            _notificationRepository = notificationRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<AdminRentalStatusResultDto>> UpdateRentalStatusAsync(Guid rentalId, AdminUpdateRentalStatusDto dto)
        {
            var actorId = _currentUserService.UserId;
            if (!Enum.TryParse<RentalStatusEnum>(dto.Status, true, out var newStatus) || !Enum.IsDefined(newStatus))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Trạng thái khu trọ không hợp lệ");
            }

            var rental = await _rentalRepository.GetByIdAsync(rentalId)
                ?? throw new NotFoundExceptions("Không tìm thấy khu trọ");

            var isStaff = Enum.TryParse<UserRoleEnum>(_currentUserService.UserRole, true, out var role)
                && (role == UserRoleEnum.ADMIN || role == UserRoleEnum.MODERATOR);
            if (!isStaff)
            {
                EnsureOwnerCanChange(rental, actorId, newStatus);
            }

            var previousStatus = rental.Status;
            var reason = string.IsNullOrWhiteSpace(dto.Reason) ? null : dto.Reason.Trim();
            var now = DateTime.UtcNow;

            rental.Status = newStatus;
            rental.UpdatedAt = now;
            if (isStaff)
            {
                rental.ModeratedBy = actorId;
                rental.ModeratedAt = now;

                await _moderatorLogRepository.AddAsync(new ModeratorLog
                {
                    Id = Guid.NewGuid(),
                    ModeratorId = actorId,
                    TargetType = RentalTargetType,
                    TargetId = rental.Id,
                    Action = UpdateStatusAction,
                    PreviousStatus = previousStatus.ToString(),
                    NewStatus = newStatus.ToString(),
                    Reason = reason,
                    CreatedAt = now
                });

                if (rental.OwnerId != actorId && previousStatus != newStatus)
                {
                    await _notificationRepository.AddAsync(NotificationFactory.Create(
                        rental.OwnerId,
                        "Trạng thái khu trọ đã thay đổi",
                        $"Khu trọ \"{rental.Title}\" đã được chuyển từ {previousStatus} sang {newStatus}.{(reason != null ? $" Lý do: {reason}" : string.Empty)}",
                        "RENTAL_STATUS_CHANGED",
                        RentalTargetType,
                        rental.Id));
                }
            }
            _rentalRepository.Update(rental);
            await _unitOfWork.SaveChangesAsync();

            var result = new AdminRentalStatusResultDto
            {
                RentalId = rental.Id,
                Status = rental.Status.ToString(),
                PreviousStatus = previousStatus.ToString()
            };
            return ApiResponse<AdminRentalStatusResultDto>.Ok(result, "Cập nhật trạng thái khu trọ thành công");
        }

        private static void EnsureOwnerCanChange(Rental rental, Guid actorId, RentalStatusEnum newStatus)
        {
            if (rental.OwnerId != actorId)
            {
                throw new AuthorizationException("Bạn không có quyền cập nhật trạng thái khu trọ này");
            }
            if (!OwnerAllowedStatuses.Contains(rental.Status))
            {
                throw new AuthorizationException("Khu trọ đang chờ duyệt hoặc bị xử lý vi phạm, bạn không thể tự đổi trạng thái");
            }
            if (!OwnerAllowedStatuses.Contains(newStatus))
            {
                throw new AuthorizationException("Chủ trọ chỉ được chuyển khu trọ sang AVAILABLE, UNAVAILABLE hoặc HIDDEN");
            }
        }
    }
}
