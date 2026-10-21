using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Payments;
using DotnetBoilerplate.Application.Services.Preorders;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Infrastructure.Services.Common;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Services.Preorders
{
    public class TenantPreorderService : ITenantPreorderService
    {
        private const int DefaultRentalMonths = 6;

        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;
        private readonly IPaymentLinkProvider _paymentLinkProvider;

        public TenantPreorderService(DataContext context, ICurrentUserService currentUserService, IPaymentLinkProvider paymentLinkProvider)
        {
            _context = context;
            _currentUserService = currentUserService;
            _paymentLinkProvider = paymentLinkProvider;
        }

        public async Task<ApiResponse<PreorderResultDto>> CreatePreorderDepositAsync(CreatePreorderDepositDto dto)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var room = await _context.Rooms.FindAsync(dto.RoomId);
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

            await _context.Preorders.AddAsync(preorder);
            await _context.SaveChangesAsync();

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
                ? await _context.Preorders.FindAsync(preorderId.Value)
                : await _context.Preorders.OrderByDescending(p => p.CreatedAt).FirstOrDefaultAsync();

            if (preorder != null)
            {
                preorder.Status = PreorderStatusEnum.CONFIRMED;
                preorder.PaymentStatus = PreorderPaymentEnum.PAID;
                preorder.UpdatedAt = DateTime.UtcNow;

                await EnsureRentalPeriodAsync(preorder);
                await _context.SaveChangesAsync();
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
            var preorder = await _context.Preorders.FindAsync(preorderId);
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
            var preorder = await _context.Preorders.FindAsync(preorderId);
            if (preorder == null)
            {
                return ApiResponse<object>.Fail("Không tìm thấy đơn đặt cọc");
            }

            preorder.Status = PreorderStatusEnum.CANCELLED;
            preorder.CancelReason = reason ?? "Người dùng tự hủy";
            preorder.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return ApiResponse<object>.Ok(new { preorderId = preorder.Id, status = "CANCELLED" }, "Đã hủy đơn đặt cọc");
        }

        public async Task<ApiResponse<List<MyPreorderItemDto>>> GetMyPreordersAsync(int page, int limit, string? status, string? paymentStatus)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var query = _context.Preorders
                .AsNoTracking()
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                .Where(p => p.UserId == userId);

            if (!string.IsNullOrWhiteSpace(status) && status != "ALL" && Enum.TryParse<PreorderStatusEnum>(status, true, out var st))
            {
                query = query.Where(p => p.Status == st);
            }

            if (!string.IsNullOrWhiteSpace(paymentStatus) && paymentStatus != "ALL" && Enum.TryParse<PreorderPaymentEnum>(paymentStatus, true, out var ps))
            {
                query = query.Where(p => p.PaymentStatus == ps);
            }

            var (items, meta) = await query
                .OrderByDescending(p => p.CreatedAt)
                .ToPageAsync(page, limit);

            var dtos = items.Select(p => new MyPreorderItemDto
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

            return ApiResponse<List<MyPreorderItemDto>>.Ok(dtos, pagination: meta);
        }

        // A paid preorder gives the tenant an active rental period
        private async Task EnsureRentalPeriodAsync(Preorder preorder)
        {
            var exists = await _context.RoomRentalPeriods.AnyAsync(p => p.PreorderId == preorder.Id);
            if (exists) return;

            await _context.RoomRentalPeriods.AddAsync(new RoomRentalPeriod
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
