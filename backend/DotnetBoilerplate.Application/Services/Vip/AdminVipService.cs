using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Finance;
using DotnetBoilerplate.Application.Services.Wallets;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Finance;
using DotnetBoilerplate.Domain.Specifications.Vip;
using DotnetBoilerplate.Domain.Specifications.Wallets;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Vip
{
    public class AdminVipService : IAdminVipService
    {
        public const string RefundStatusSuccess = "SUCCESS";
        private static readonly string[] RefundReasonCodes = { "CUSTOMER_REQUEST", "DUPLICATE_PAYMENT", "SYSTEM_ERROR", "FRAUD_SUSPECT", "OTHER" };
        private static readonly UserRoleEnum[] PackageRoles = { UserRoleEnum.TENANT, UserRoleEnum.LANDLORD };

        private readonly IUnitOfWork _unitOfWork;
        private readonly IVipPackageRepository _packageRepository;
        private readonly IUserVipPurchaseRepository _purchaseRepository;
        private readonly IPaymentOrderRepository _paymentOrderRepository;
        private readonly IWalletRepository _walletRepository;
        private readonly IWalletTransactionRepository _transactionRepository;
        private readonly IUserRepository _userRepository;
        private readonly ICurrentUserService _currentUserService;

        public AdminVipService(
            IUnitOfWork unitOfWork,
            IVipPackageRepository packageRepository,
            IUserVipPurchaseRepository purchaseRepository,
            IPaymentOrderRepository paymentOrderRepository,
            IWalletRepository walletRepository,
            IWalletTransactionRepository transactionRepository,
            IUserRepository userRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _packageRepository = packageRepository;
            _purchaseRepository = purchaseRepository;
            _paymentOrderRepository = paymentOrderRepository;
            _walletRepository = walletRepository;
            _transactionRepository = transactionRepository;
            _userRepository = userRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<VipPackageDto>>> GetPackagesAsync(int page, int limit, string? status, string? targetRole, string? search)
        {
            EnsureAdmin();
            (page, limit) = PaginationUtil.Normalize(page, limit);

            Specification<VipPackage>? spec = null;
            if (string.Equals(status, "ACTIVE", StringComparison.OrdinalIgnoreCase))
                spec = And(spec, new VipPackageActiveSpecification(true));
            else if (string.Equals(status, "INACTIVE", StringComparison.OrdinalIgnoreCase))
                spec = And(spec, new VipPackageActiveSpecification(false));
            if (!string.IsNullOrWhiteSpace(targetRole) && Enum.TryParse<UserRoleEnum>(targetRole, true, out var role))
                spec = And(spec, new VipPackageTargetRoleSpecification(role));
            if (!string.IsNullOrWhiteSpace(search))
                spec = And(spec, new VipPackageSearchSpecification(search));

            var total = await _packageRepository.CountAsync(spec);
            var packages = await _packageRepository.ToListAsync(
                spec,
                orderBy: q => q.OrderBy(p => p.TargetRole).ThenBy(p => p.Price),
                page: page,
                size: limit);

            return ApiResponse<List<VipPackageDto>>.Ok(
                packages.Select(p => p.ToVipPackageDto()).ToList(),
                pagination: PaginationUtil.ToMeta(page, limit, total));
        }

        public async Task<ApiResponse<VipPackageDto>> CreatePackageAsync(CreateVipPackageDto dto)
        {
            EnsureAdmin();
            var package = new VipPackage
            {
                Id = Guid.NewGuid(),
                Name = ValidateName(dto.Name),
                DurationDays = ValidateDuration(dto.DurationDays),
                Price = ValidatePrice(dto.Price),
                Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim(),
                TargetRole = ParseTargetRole(dto.TargetRole),
                IsActive = dto.IsActive ?? true,
                CreatedAt = DateTime.UtcNow
            };

            await _packageRepository.AddAsync(package);
            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<VipPackageDto>.Ok(package.ToVipPackageDto(), "Tạo gói VIP thành công");
        }

        public async Task<ApiResponse<VipPackageDto>> UpdatePackageAsync(Guid packageId, UpdateVipPackageDto dto)
        {
            EnsureAdmin();
            var package = await _packageRepository.GetByIdAsync(packageId)
                ?? throw new NotFoundExceptions("Không tìm thấy gói VIP");

            if (dto.Name != null) package.Name = ValidateName(dto.Name);
            if (dto.DurationDays.HasValue) package.DurationDays = ValidateDuration(dto.DurationDays.Value);
            if (dto.Price.HasValue) package.Price = ValidatePrice(dto.Price.Value);
            if (dto.Description != null) package.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();
            if (dto.TargetRole != null) package.TargetRole = ParseTargetRole(dto.TargetRole);
            if (dto.IsActive.HasValue) package.IsActive = dto.IsActive.Value;

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<VipPackageDto>.Ok(package.ToVipPackageDto(), "Cập nhật gói VIP thành công");
        }

        public async Task<ApiResponseWithSummary<List<AdminVipPurchaseDto>, AdminVipPurchasesSummaryDto>> GetPurchasesAsync(AdminVipPurchaseQuery query)
        {
            EnsureAdmin();
            var (page, limit) = PaginationUtil.Normalize(query.Page, query.Limit);

            var spec = VipOrderSpec()
                .And(new PaymentOrderCreatedRangeSpecification(FinanceTime.ToUtc(query.CreatedFrom), FinanceTime.ToExclusiveEnd(query.CreatedTo)));
            if (Enum.TryParse<TransactionStatusEnum>(query.Status, true, out var status))
                spec = spec.And(new PaymentOrderStatusSpecification(status));
            if (!string.IsNullOrWhiteSpace(query.RefundStatus))
                spec = spec.And(new PaymentOrderRefundStatusSpecification(query.RefundStatus));
            if (query.UserId.HasValue)
                spec = spec.And(new PaymentOrderByUserSpecification(query.UserId.Value));
            if (query.PackageId.HasValue)
                spec = spec.And(new PaymentOrderByRefIdSpecification(query.PackageId.Value));
            if (!string.IsNullOrWhiteSpace(query.Search))
                spec = spec.And(new PaymentOrderSearchSpecification(query.Search));

            var result = await _paymentOrderRepository.GetPagedWithUserAsync(spec, page, limit);
            var orders = result.Data!.ToList();

            var packageIds = orders.Where(o => o.RefId.HasValue).Select(o => o.RefId!.Value).ToList();
            var packages = packageIds.Count == 0
                ? new Dictionary<Guid, VipPackage>()
                : (await _packageRepository.ToListAsync(new VipPackageByIdsSpecification(packageIds))).ToDictionary(p => p.Id);
            var refundTxs = await LoadRefundTransactionsAsync(orders.Select(o => o.Id).ToList());

            var items = orders.Select(o => o.ToAdminVipPurchaseDto(
                    o.RefId.HasValue ? packages.GetValueOrDefault(o.RefId.Value) : null,
                    refundTxs.GetValueOrDefault(o.Id)))
                .ToList();

            // Summary covers all VIP orders, independent of the list filters
            var aggregates = await _paymentOrderRepository.GetAggregatesAsync(VipOrderSpec());
            var summary = new AdminVipPurchasesSummaryDto
            {
                RevenueSuccessAmount = aggregates.Where(a => a.Status == nameof(TransactionStatusEnum.SUCCESS)).Sum(a => a.Amount),
                RefundSuccessCount = await _paymentOrderRepository.CountAsync(
                    VipOrderSpec().And(new PaymentOrderRefundStatusSpecification(RefundStatusSuccess))),
                ActiveVipUsers = await _userRepository.CountAsync(new UserActiveVipSpecification(DateTime.UtcNow))
            };

            return ApiResponseWithSummary<List<AdminVipPurchaseDto>, AdminVipPurchasesSummaryDto>.Create(
                items, summary, PaginationUtil.ToMeta(page, limit, result.Total));
        }

        /// <summary>
        /// Refunds a paid VIP order to the buyer's wallet (REFUND transaction) and optionally revokes
        /// the VIP time that purchase granted.
        /// </summary>
        public async Task<ApiResponse<AdminVipPurchaseDto>> RefundPurchaseAsync(Guid orderId, RefundVipPurchaseDto dto)
        {
            var adminId = EnsureAdmin();
            var order = await _paymentOrderRepository.GetByIdAsync(orderId);
            if (order == null || order.Purpose != PaymentPurposeEnum.VIP_PURCHASE)
            {
                throw new NotFoundExceptions("Không tìm thấy giao dịch VIP");
            }
            if (order.Status != TransactionStatusEnum.SUCCESS)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Chỉ có thể hoàn tiền giao dịch đã thanh toán thành công");
            }
            if (order.RefundStatus == RefundStatusSuccess)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Giao dịch này đã được hoàn tiền");
            }

            var reasonCode = (dto.ReasonCode ?? "OTHER").Trim().ToUpper();
            if (!RefundReasonCodes.Contains(reasonCode))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Mã lý do hoàn tiền không hợp lệ");
            }
            if (string.IsNullOrWhiteSpace(dto.Reason))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Vui lòng nhập lý do hoàn tiền");
            }
            var amount = dto.Amount ?? order.Amount;
            if (amount <= 0 || amount > order.Amount)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Số tiền hoàn phải lớn hơn 0 và không vượt quá số tiền đã thanh toán");
            }

            var now = DateTime.UtcNow;
            var refundTx = await WalletOperations.CreditRefundAsync(
                _walletRepository,
                _transactionRepository,
                order.UserId,
                amount,
                $"Hoàn tiền gói VIP (đơn {order.OrderCode})",
                WalletOperations.RefTypePaymentOrder,
                order.Id);

            var reasonText = $"[{reasonCode}] {dto.Reason.Trim()}";
            order.RefundStatus = RefundStatusSuccess;
            order.RefundAmount = amount;
            order.RefundReason = reasonText.Length > 255 ? reasonText[..255] : reasonText;
            order.RefundRequestedBy = adminId;
            order.UpdatedAt = now;

            if (dto.RevokeVip == true)
            {
                await RevokeVipTimeAsync(order, now);
            }

            await _unitOfWork.SaveChangesAsync();

            var package = order.RefId.HasValue ? await _packageRepository.GetByIdAsync(order.RefId.Value) : null;
            var saved = (await _paymentOrderRepository.ListWithUserAsync(new PaymentOrderByCodeSpecification(order.OrderCode), 1)).FirstOrDefault() ?? order;
            return ApiResponse<AdminVipPurchaseDto>.Ok(saved.ToAdminVipPurchaseDto(package, refundTx), "Hoàn tiền giao dịch VIP thành công");
        }

        // Removes the not-yet-used VIP time granted by this order (purchase row shares the order's Id)
        private async Task RevokeVipTimeAsync(PaymentOrder order, DateTime now)
        {
            var user = await _userRepository.GetByIdAsync(order.UserId);
            if (user == null) return;

            var purchase = await _purchaseRepository.GetByIdAsync(order.Id);
            TimeSpan remaining;
            if (purchase != null)
            {
                var usedUntil = purchase.StartDate > now ? purchase.StartDate : now;
                remaining = purchase.EndDate > usedUntil ? purchase.EndDate - usedUntil : TimeSpan.Zero;
                purchase.EndDate = purchase.EndDate > usedUntil ? usedUntil : purchase.EndDate;
            }
            else
            {
                var package = order.RefId.HasValue ? await _packageRepository.GetByIdAsync(order.RefId.Value) : null;
                remaining = TimeSpan.FromDays(package?.DurationDays ?? 0);
            }

            if (user.VipExpiresAt.HasValue)
            {
                user.VipExpiresAt = user.VipExpiresAt.Value - remaining;
            }
            if (user.VipExpiresAt.HasValue && user.VipExpiresAt <= now)
            {
                user.IsVip = false;
                user.VipExpiresAt = now;
            }
            user.UpdatedAt = now;
        }

        private async Task<Dictionary<Guid, WalletTransaction>> LoadRefundTransactionsAsync(List<Guid> orderIds)
        {
            if (orderIds.Count == 0) return new Dictionary<Guid, WalletTransaction>();
            var spec = new WalletTransactionByRefSpecification(WalletOperations.RefTypePaymentOrder, orderIds)
                .And(new WalletTransactionTypeSpecification(TransactionTypeEnum.REFUND));
            var txs = await _transactionRepository.ToListAsync(spec, orderBy: q => q.OrderByDescending(t => t.CreatedAt));
            return txs.GroupBy(t => t.RefId!.Value).ToDictionary(g => g.Key, g => g.First());
        }

        private static Specification<PaymentOrder> VipOrderSpec()
        {
            return new PaymentOrderPurposeSpecification(PaymentPurposeEnum.VIP_PURCHASE);
        }

        private static Specification<T> And<T>(Specification<T>? left, Specification<T> right)
        {
            return left == null ? right : left.And(right);
        }

        private static string ValidateName(string? name)
        {
            if (string.IsNullOrWhiteSpace(name) || name.Trim().Length > 100)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Tên gói VIP không được để trống và tối đa 100 ký tự");
            }
            return name.Trim();
        }

        private static int ValidateDuration(int durationDays)
        {
            if (durationDays <= 0 || durationDays > 3650)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Thời hạn gói VIP phải từ 1 đến 3650 ngày");
            }
            return durationDays;
        }

        private static decimal ValidatePrice(decimal price)
        {
            if (price < 0)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Giá gói VIP không hợp lệ");
            }
            return price;
        }

        private static UserRoleEnum ParseTargetRole(string? targetRole)
        {
            if (Enum.TryParse<UserRoleEnum>(targetRole, true, out var role) && PackageRoles.Contains(role))
            {
                return role;
            }
            throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Đối tượng gói VIP phải là TENANT hoặc LANDLORD");
        }

        private Guid EnsureAdmin()
        {
            return _currentUserService.EnsureRole(UserRoleEnum.ADMIN);
        }
    }
}
