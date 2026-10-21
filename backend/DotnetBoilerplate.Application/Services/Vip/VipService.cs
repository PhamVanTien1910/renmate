using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Finance;
using DotnetBoilerplate.Domain.Specifications.Users;
using DotnetBoilerplate.Domain.Specifications.Vip;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Vip
{
    /// <summary>
    /// VIP purchase flow: POST /vip/purchase creates a PENDING VIP_PURCHASE PaymentOrder plus a PayOS checkout link;
    /// the gateway redirects back to /vip-plans?orderCode=…, which calls GET /vip/verify to activate VIP.
    /// The gateway is mocked (like wallet deposits): verifying a PENDING order treats it as paid.
    /// The UserVipPurchase row reuses the PaymentOrder's Id, which links the two for refunds.
    /// </summary>
    public class VipService : IVipService
    {
        public const string RefTypeVipPackage = "VIP_PACKAGE";
        private const string CheckoutBaseUrl = "http://localhost:5173/vip-plans";
        private const int PurchaseHistoryLimit = 50;

        private readonly IUnitOfWork _unitOfWork;
        private readonly IVipPackageRepository _packageRepository;
        private readonly IUserVipPurchaseRepository _purchaseRepository;
        private readonly IPaymentOrderRepository _paymentOrderRepository;
        private readonly IUserRepository _userRepository;
        private readonly ICurrentUserService _currentUserService;

        public VipService(
            IUnitOfWork unitOfWork,
            IVipPackageRepository packageRepository,
            IUserVipPurchaseRepository purchaseRepository,
            IPaymentOrderRepository paymentOrderRepository,
            IUserRepository userRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _packageRepository = packageRepository;
            _purchaseRepository = purchaseRepository;
            _paymentOrderRepository = paymentOrderRepository;
            _userRepository = userRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<VipPackageDto>>> GetActivePackagesAsync(string? targetRole)
        {
            Specification<VipPackage> spec = new VipPackageActiveSpecification(true);
            if (!string.IsNullOrWhiteSpace(targetRole) && Enum.TryParse<UserRoleEnum>(targetRole, true, out var role))
            {
                spec = spec.And(new VipPackageTargetRoleSpecification(role));
            }

            var packages = await _packageRepository.ToListAsync(spec, orderBy: q => q.OrderBy(p => p.Price));
            return ApiResponse<List<VipPackageDto>>.Ok(packages.Select(p => p.ToVipPackageDto()).ToList());
        }

        public async Task<ApiResponse<VipStatusDto>> GetMyStatusAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var user = await _userRepository.GetByIdAsync(userId)
                ?? throw new NotFoundExceptions("Không tìm thấy người dùng");

            var now = DateTime.UtcNow;
            var isVip = user.IsVip && (user.VipExpiresAt == null || user.VipExpiresAt > now);
            var daysRemaining = isVip && user.VipExpiresAt != null
                ? (int)Math.Ceiling((user.VipExpiresAt.Value - now).TotalDays)
                : 0;

            var purchases = await _purchaseRepository.ListWithPackageAsync(new UserVipPurchaseByUserSpecification(userId), PurchaseHistoryLimit);

            return ApiResponse<VipStatusDto>.Ok(new VipStatusDto
            {
                IsVip = isVip,
                VipExpiresAt = isVip ? user.VipExpiresAt : null,
                DaysRemaining = daysRemaining,
                Purchases = purchases.Select(p => p.ToVipPurchaseHistoryDto()).ToList()
            });
        }

        public async Task<ApiResponse<VipPurchaseResultDto>> CreatePurchaseAsync(VipPurchaseRequestDto dto)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            if (dto.PackageId == Guid.Empty)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Vui lòng chọn gói VIP");
            }

            var package = await _packageRepository.GetByIdAsync(dto.PackageId);
            if (package == null || !package.IsActive)
            {
                throw new NotFoundExceptions("Gói VIP không tồn tại hoặc đã ngừng bán");
            }

            var now = DateTime.UtcNow;
            var order = new PaymentOrder
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                OrderCode = NewOrderCode(),
                Amount = package.Price,
                Purpose = PaymentPurposeEnum.VIP_PURCHASE,
                Status = TransactionStatusEnum.PENDING,
                RefType = RefTypeVipPackage,
                RefId = package.Id,
                CreatedAt = now,
                UpdatedAt = now
            };
            await _paymentOrderRepository.AddAsync(order);
            await _unitOfWork.SaveChangesAsync();

            var result = new VipPurchaseResultDto
            {
                OrderId = order.Id,
                OrderCode = order.OrderCode,
                Amount = order.Amount,
                Package = package.ToVipPackageDto(),
                Payment = new PaymentLinkDataDto
                {
                    Provider = "PAYOS",
                    OrderCode = order.OrderCode,
                    CheckoutUrl = $"{CheckoutBaseUrl}?orderCode={order.OrderCode}&status=success",
                    Status = "PENDING"
                }
            };
            return ApiResponse<VipPurchaseResultDto>.Ok(result, "Tạo thanh toán gói VIP thành công");
        }

        public async Task<ApiResponse<VipVerifyResultDto>> VerifyPurchaseAsync(string orderCode)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            if (string.IsNullOrWhiteSpace(orderCode))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Thiếu mã đơn thanh toán");
            }

            var spec = new PaymentOrderByCodeSpecification(orderCode)
                .And(new PaymentOrderPurposeSpecification(PaymentPurposeEnum.VIP_PURCHASE));
            var order = await _paymentOrderRepository.FristOrDefaultAsync(spec);
            if (order == null || order.UserId != userId)
            {
                throw new NotFoundExceptions("Không tìm thấy đơn thanh toán VIP");
            }

            var user = await _userRepository.GetByIdAsync(order.UserId)
                ?? throw new NotFoundExceptions("Không tìm thấy người dùng");

            if (order.Status == TransactionStatusEnum.SUCCESS)
            {
                return ApiResponse<VipVerifyResultDto>.Ok(new VipVerifyResultDto
                {
                    Confirmed = true,
                    AlreadyConfirmed = true,
                    Activated = true,
                    OrderCode = order.OrderCode,
                    Status = order.Status.ToString(),
                    VipExpiresAt = user.VipExpiresAt,
                    PayosStatus = "PAID"
                }, "Gói VIP đã được kích hoạt trước đó");
            }

            if (order.Status != TransactionStatusEnum.PENDING)
            {
                return ApiResponse<VipVerifyResultDto>.Ok(new VipVerifyResultDto
                {
                    Confirmed = false,
                    OrderCode = order.OrderCode,
                    Status = order.Status.ToString(),
                    VipExpiresAt = user.VipExpiresAt,
                    PayosStatus = "CANCELLED"
                }, "Đơn thanh toán VIP đã bị hủy hoặc thất bại");
            }

            var package = order.RefId.HasValue ? await _packageRepository.GetByIdAsync(order.RefId.Value) : null;
            if (package == null)
            {
                throw new NotFoundExceptions("Không tìm thấy gói VIP của đơn thanh toán");
            }

            // Mock gateway: a PENDING order is considered paid once the user returns from checkout
            var now = DateTime.UtcNow;
            var startDate = user.IsVip && user.VipExpiresAt > now ? user.VipExpiresAt.Value : now;
            var endDate = startDate.AddDays(package.DurationDays);

            await _purchaseRepository.AddAsync(new UserVipPurchase
            {
                Id = order.Id,
                UserId = order.UserId,
                PackageId = package.Id,
                PricePaid = order.Amount,
                StartDate = startDate,
                EndDate = endDate,
                CreatedAt = now
            });

            user.IsVip = true;
            user.VipExpiresAt = endDate;
            user.UpdatedAt = now;

            order.Status = TransactionStatusEnum.SUCCESS;
            order.PaidAt = now;
            order.TransactionNo = $"PAYOS-{order.OrderCode}";
            order.UpdatedAt = now;
            _paymentOrderRepository.Update(order);

            try
            {
                await _unitOfWork.SaveChangesAsync();
            }
            catch (Exception)
            {
                // Concurrent verify of the same order (e.g. double page load): the purchase row shares the
                // order's Id, so the second insert fails — report the first activation instead of an error
                var latest = await _paymentOrderRepository.FristOrDefaultAsync(spec);
                if (latest?.Status != TransactionStatusEnum.SUCCESS) throw;
                var latestUser = await _userRepository.FristOrDefaultAsync(new UserIdSpecification(order.UserId));
                return ApiResponse<VipVerifyResultDto>.Ok(new VipVerifyResultDto
                {
                    Confirmed = true,
                    AlreadyConfirmed = true,
                    Activated = true,
                    OrderCode = latest.OrderCode,
                    Status = latest.Status.ToString(),
                    VipExpiresAt = latestUser?.VipExpiresAt,
                    PayosStatus = "PAID"
                }, "Gói VIP đã được kích hoạt trước đó");
            }

            return ApiResponse<VipVerifyResultDto>.Ok(new VipVerifyResultDto
            {
                Confirmed = true,
                Activated = true,
                OrderCode = order.OrderCode,
                Status = order.Status.ToString(),
                VipExpiresAt = endDate,
                PayosStatus = "PAID"
            }, "Kích hoạt VIP thành công");
        }

        private static string NewOrderCode()
        {
            // Numeric like PayOS order codes; ticks + random suffix keeps it unique
            return $"{DateTime.UtcNow.Ticks.ToString()[^10..]}{Random.Shared.Next(100, 1000)}";
        }
    }
}
