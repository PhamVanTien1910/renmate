using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Payments;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Preorders;
using DotnetBoilerplate.Domain.Specifications.RentalPeriods;

namespace DotnetBoilerplate.Application.Services.Preorders
{
    public class TenantPreorderService : ITenantPreorderService
    {
        private const int DefaultRentalMonths = 6;

        private readonly IUnitOfWork _unitOfWork;
        private readonly IPreorderRepository _preorderRepository;
        private readonly IRoomRepository _roomRepository;
        private readonly IRoomRentalPeriodRepository _rentalPeriodRepository;
        private readonly ICurrentUserService _currentUserService;
        private readonly IPaymentLinkProvider _paymentLinkProvider;

        public TenantPreorderService(
            IUnitOfWork unitOfWork,
            IPreorderRepository preorderRepository,
            IRoomRepository roomRepository,
            IRoomRentalPeriodRepository rentalPeriodRepository,
            ICurrentUserService currentUserService,
            IPaymentLinkProvider paymentLinkProvider)
        {
            _unitOfWork = unitOfWork;
            _preorderRepository = preorderRepository;
            _roomRepository = roomRepository;
            _rentalPeriodRepository = rentalPeriodRepository;
            _currentUserService = currentUserService;
            _paymentLinkProvider = paymentLinkProvider;
        }

        public async Task<ApiResponse<PreorderResultDto>> CreatePreorderDepositAsync(CreatePreorderDepositDto dto)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var room = await _roomRepository.GetByIdAsync(dto.RoomId);
            if (room == null)
            {
                return ApiResponse<PreorderResultDto>.Fail("Không tìm thấy phòng trọ");
            }

            var depositAmount = dto.DepositAmount ?? room.Price;
            var preorder = new Preorder
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                RoomId = dto.RoomId,
                DepositAmount = depositAmount,
                Status = PreorderStatusEnum.PENDING,
                PaymentStatus = PreorderPaymentEnum.UNPAID,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await _preorderRepository.AddAsync(preorder);
            await _unitOfWork.SaveChangesAsync();

            var result = new PreorderResultDto
            {
                PreorderId = preorder.Id,
                RoomId = room.Id,
                DepositAmount = depositAmount,
                Payment = _paymentLinkProvider.CreatePreorderPayment(preorder.Id)
            };

            return ApiResponse<PreorderResultDto>.Ok(result, "Tạo đơn đặt cọc thành công");
        }

        public async Task<ApiResponse<object>> VerifyPreorderPaymentAsync(string? orderCode, Guid? preorderId)
        {
            var preorder = preorderId.HasValue
                ? await _preorderRepository.GetByIdAsync(preorderId.Value)
                : await _preorderRepository.FristOrDefaultAsync(orderBy: q => q.OrderByDescending(p => p.CreatedAt));

            if (preorder != null)
            {
                preorder.Status = PreorderStatusEnum.CONFIRMED;
                preorder.PaymentStatus = PreorderPaymentEnum.PAID;
                preorder.UpdatedAt = DateTime.UtcNow;
                _preorderRepository.Update(preorder);

                await EnsureRentalPeriodAsync(preorder);
                await _unitOfWork.SaveChangesAsync();
            }

            return ApiResponse<object>.Ok(new
            {
                status = "success",
                confirmed = true,
                preorderId = preorder?.Id,
                orderCode = orderCode ?? "12345678",
                depositAmount = preorder?.DepositAmount ?? 0
            });
        }

        public async Task<ApiResponse<PreorderResultDto>> ResumePreorderPaymentAsync(Guid preorderId)
        {
            var preorder = await _preorderRepository.GetByIdAsync(preorderId);
            if (preorder == null)
            {
                return ApiResponse<PreorderResultDto>.Fail("Không tìm thấy đơn đặt cọc");
            }

            var result = new PreorderResultDto
            {
                PreorderId = preorder.Id,
                RoomId = preorder.RoomId,
                DepositAmount = preorder.DepositAmount,
                Payment = _paymentLinkProvider.CreatePreorderPayment(preorder.Id, includeQrCode: false)
            };
            return ApiResponse<PreorderResultDto>.Ok(result);
        }

        public async Task<ApiResponse<object>> CancelPreorderAsync(Guid preorderId, string? reason)
        {
            var preorder = await _preorderRepository.GetByIdAsync(preorderId);
            if (preorder == null)
            {
                return ApiResponse<object>.Fail("Không tìm thấy đơn đặt cọc");
            }

            preorder.Status = PreorderStatusEnum.CANCELLED;
            preorder.CancelReason = reason ?? "Người dùng tự hủy";
            preorder.UpdatedAt = DateTime.UtcNow;
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<object>.Ok(new { preorderId = preorder.Id, status = "CANCELLED" }, "Đã hủy đơn đặt cọc");
        }

        public async Task<ApiResponse<List<MyPreorderItemDto>>> GetMyPreordersAsync(int page, int limit, string? status, string? paymentStatus)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            (page, limit) = PaginationUtil.Normalize(page, limit);
            Specification<Preorder> spec = new PreorderByUserSpecification(userId);
            if (ParseFilter<PreorderStatusEnum>(status) is { } statusFilter)
                spec = spec.And(new PreorderStatusSpecification(statusFilter));
            if (ParseFilter<PreorderPaymentEnum>(paymentStatus) is { } paymentStatusFilter)
                spec = spec.And(new PreorderPaymentStatusSpecification(paymentStatusFilter));

            var result = await _preorderRepository.GetPagedWithRoomAsync(spec, page, limit);

            var dtos = result.Data!.Select(p => new MyPreorderItemDto
            {
                Id = p.Id,
                UserId = p.UserId,
                RoomId = p.RoomId,
                Status = p.Status.ToString(),
                PaymentStatus = p.PaymentStatus.ToString(),
                DepositAmount = p.DepositAmount,
                RefundStatus = p.RefundStatus.ToString(),
                CancelReason = p.CancelReason,
                CreatedAt = p.CreatedAt,
                Room = p.Room != null ? new RoomBriefDto
                {
                    Id = p.Room.Id,
                    Room_name = p.Room.RoomName,
                    Price = p.Room.Price
                } : null,
                Rental = p.Room?.Rental != null ? new RentalBriefDto
                {
                    Id = p.Room.Rental.Id,
                    Title = p.Room.Rental.Title
                } : null
            }).ToList();

            return ApiResponse<List<MyPreorderItemDto>>.Ok(dtos, pagination: PaginationUtil.ToMeta(page, limit, result.Total));
        }

        // "ALL" or an unknown value means no filter
        private static TEnum? ParseFilter<TEnum>(string? value) where TEnum : struct, Enum
        {
            if (string.IsNullOrWhiteSpace(value) || value == "ALL") return null;
            return Enum.TryParse<TEnum>(value, true, out var parsed) ? parsed : null;
        }

        // A paid preorder gives the tenant an active rental period
        private async Task EnsureRentalPeriodAsync(Preorder preorder)
        {
            var exists = await _rentalPeriodRepository.ExistsAsync(new RentalPeriodByPreorderSpecification(preorder.Id));
            if (exists) return;

            await _rentalPeriodRepository.AddAsync(new RoomRentalPeriod
            {
                Id = Guid.NewGuid(),
                RoomId = preorder.RoomId,
                UserId = preorder.UserId,
                PreorderId = preorder.Id,
                StartDate = DateTime.UtcNow,
                EndDate = DateTime.UtcNow.AddMonths(DefaultRentalMonths),
                ActualPrice = preorder.DepositAmount,
                Deposit = preorder.DepositAmount,
                Status = RentalPeriodStatusEnum.ACTIVE,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
        }
    }
}
