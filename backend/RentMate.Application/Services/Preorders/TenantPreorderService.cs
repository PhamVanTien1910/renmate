using RentMate.Application.Dtos;
using RentMate.Application.Repositories;
using RentMate.Application.Services.CurrentUser;
using RentMate.Application.Services.Payments;
using RentMate.Application.Services.Wallets;
using RentMate.Application.Utils;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Domain.Specifications;
using RentMate.Domain.Specifications.Preorders;
using RentMate.Domain.Specifications.RentalPeriods;
using RentMate.Domain.Specifications.Wallets;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace RentMate.Application.Services.Preorders
{
    public class TenantPreorderService : ITenantPreorderService
    {
        private const int DefaultRentalMonths = 6;

        private readonly IUnitOfWork _unitOfWork;
        private readonly IPreorderRepository _preorderRepository;
        private readonly IRoomRepository _roomRepository;
        private readonly IRentalRepository _rentalRepository;
        private readonly IRoomRentalPeriodRepository _rentalPeriodRepository;
        private readonly ICurrentUserService _currentUserService;
        private readonly IPaymentLinkProvider _paymentLinkProvider;
        private readonly IWalletRepository _walletRepository;
        private readonly IWalletTransactionRepository _walletTransactionRepository;
        private readonly IPlatformLedgerEntryRepository _platformLedgerRepository;
        private readonly IOrderRepositoty _orderRepository;
        private readonly IConfiguration _configuration;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public TenantPreorderService(
            IUnitOfWork unitOfWork,
            IPreorderRepository preorderRepository,
            IRoomRepository roomRepository,
            IRentalRepository rentalRepository,
            IRoomRentalPeriodRepository rentalPeriodRepository,
            ICurrentUserService currentUserService,
            IPaymentLinkProvider paymentLinkProvider,
            IWalletRepository walletRepository,
            IWalletTransactionRepository walletTransactionRepository,
            IPlatformLedgerEntryRepository platformLedgerRepository,
            IOrderRepositoty orderRepository,
            IConfiguration configuration,
            IHttpContextAccessor httpContextAccessor)
        {
            _unitOfWork = unitOfWork;
            _preorderRepository = preorderRepository;
            _roomRepository = roomRepository;
            _rentalRepository = rentalRepository;
            _rentalPeriodRepository = rentalPeriodRepository;
            _currentUserService = currentUserService;
            _paymentLinkProvider = paymentLinkProvider;
            _walletRepository = walletRepository;
            _walletTransactionRepository = walletTransactionRepository;
            _platformLedgerRepository = platformLedgerRepository;
            _orderRepository = orderRepository;
            _configuration = configuration;
            _httpContextAccessor = httpContextAccessor;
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
            var paymentMethod = (dto.PaymentMethod ?? "VNPAY").Trim().ToUpperInvariant();

            if (paymentMethod == "WALLET")
            {
                var walletSpec = new WalletByUserSpecification(userId);
                var wallet = await _walletRepository.FristOrDefaultAsync(walletSpec);
                if (wallet == null || wallet.Balance < depositAmount)
                {
                    var currentBalance = wallet?.Balance ?? 0;
                    return ApiResponse<PreorderResultDto>.Fail(
                        $"Số dư ví không đủ (Hiện có: {currentBalance:N0} ₫, Cần: {depositAmount:N0} ₫). Vui lòng nạp thêm tiền vào ví hoặc chọn thanh toán qua VNPay.");
                }

                // Trừ tiền trong ví
                wallet.Balance -= depositAmount;
                wallet.UpdatedAt = DateTime.UtcNow;
                _walletRepository.Update(wallet);

                var preorder = new Preorder
                {
                    Id = Guid.NewGuid(),
                    UserId = userId,
                    RoomId = dto.RoomId,
                    DepositAmount = depositAmount,
                    Status = PreorderStatusEnum.PENDING,
                    PaymentStatus = PreorderPaymentEnum.PAID,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };
                await _preorderRepository.AddAsync(preorder);

                var tx = new WalletTransaction
                {
                    Id = Guid.NewGuid(),
                    WalletId = wallet.Id,
                    TransactionType = TransactionTypeEnum.PAYMENT,
                    Amount = -depositAmount,
                    Status = TransactionStatusEnum.SUCCESS,
                    Description = $"Đặt cọc giữ phòng {room.RoomName} từ số dư ví",
                    RefType = "PREORDER",
                    RefId = preorder.Id,
                    CreatedAt = DateTime.UtcNow
                };
                await _walletTransactionRepository.AddAsync(tx);
                await CreditLandlordAsync(preorder, room);
                await _unitOfWork.SaveChangesAsync();

                var result = new PreorderResultDto
                {
                    PreorderId = preorder.Id,
                    RoomId = room.Id,
                    DepositAmount = depositAmount,
                    Payment = new PaymentLinkDataDto
                    {
                        Provider = "WALLET",
                        OrderCode = preorder.Id.ToString(),
                        CheckoutUrl = null,
                        Status = "PAID"
                    }
                };

                return ApiResponse<PreorderResultDto>.Ok(result, "Thanh toán đặt cọc từ ví RentMate thành công!");
            }
            else
            {
                // Thanh toán qua cổng VNPay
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

                var order = new Order
                {
                    CustomerName = !string.IsNullOrWhiteSpace(dto.BuyerName) ? dto.BuyerName : "Khách hàng RentMate",
                    CustomerPhone = !string.IsNullOrWhiteSpace(dto.BuyerPhone) ? dto.BuyerPhone : "0901234567",
                    Currency = "VND",
                    Amount = depositAmount,
                    Status = OrderStatusEnum.WaitingForPayment,
                    PaymentMethodId = 1, // VNPay
                    PaymentOrderId = $"PREORDER:{preorder.Id}",
                    UserId = userId,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };
                await _orderRepository.AddAsync(order);
                await _unitOfWork.SaveChangesAsync();

                var vnp_Url = _configuration["VNPaySettings:VnPayUrl"] ?? "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
                var vnp_HashSecret = _configuration["VNPaySettings:VnPayHashSecret"] ?? "HCNOCVAYFBXXIQETFNDMDEYRYYUWQCGM";
                var vnp_TmnCode = _configuration["VNPaySettings:VnPayTmnCode"] ?? "454LEG2R";

                var vnPayLibrary = new VnPayLibrary();
                vnPayLibrary.AddRequestData("vnp_Version", VnPayLibrary.VERSION);
                vnPayLibrary.AddRequestData("vnp_Command", "pay");
                vnPayLibrary.AddRequestData("vnp_TmnCode", vnp_TmnCode);
                vnPayLibrary.AddRequestData("vnp_Amount", ((long)(depositAmount * 100)).ToString());
                vnPayLibrary.AddRequestData("vnp_CurrCode", "VND");
                vnPayLibrary.AddRequestData("vnp_TxnRef", order.Id.ToString());
                vnPayLibrary.AddRequestData("vnp_OrderInfo", "Dat coc phong " + (room.RoomName ?? "") + " #" + order.Id);
                var returnUrl = PayLibUtils.GetVnpayCallbackUrl(_httpContextAccessor?.HttpContext, _configuration, dto.ReturnUrl);
                vnPayLibrary.AddRequestData("vnp_ReturnUrl", returnUrl);
                vnPayLibrary.AddRequestData("vnp_IpAddr", PayLibUtils.GetIpAddress(_httpContextAccessor?.HttpContext));
                vnPayLibrary.AddRequestData("vnp_CreateDate", DateTime.Now.ToString("yyyyMMddHHmmss"));
                vnPayLibrary.AddRequestData("vnp_ExpireDate", DateTime.Now.AddMinutes(15).ToString("yyyyMMddHHmmss"));
                vnPayLibrary.AddRequestData("vnp_Locale", "vn");
                vnPayLibrary.AddRequestData("vnp_OrderType", "billpayment");

                string paymentUrl = vnPayLibrary.CreateRequestUrl(vnp_Url, vnp_HashSecret);

                var result = new PreorderResultDto
                {
                    PreorderId = preorder.Id,
                    RoomId = room.Id,
                    DepositAmount = depositAmount,
                    Payment = new PaymentLinkDataDto
                    {
                        Provider = "VNPAY",
                        OrderCode = order.Id.ToString(),
                        CheckoutUrl = paymentUrl,
                        Status = "PENDING"
                    }
                };

                return ApiResponse<PreorderResultDto>.Ok(result, "Tạo đơn đặt cọc VNPay thành công");
            }
        }

        public async Task<ApiResponse<object>> VerifyPreorderPaymentAsync(string? orderCode, Guid? preorderId)
        {
            var preorder = preorderId.HasValue
                ? await _preorderRepository.GetByIdAsync(preorderId.Value)
                : await _preorderRepository.FristOrDefaultAsync(orderBy: q => q.OrderByDescending(p => p.CreatedAt));

            if (preorder != null)
            {
                preorder.Status = PreorderStatusEnum.PENDING; // Chờ chủ nhà duyệt
                preorder.PaymentStatus = PreorderPaymentEnum.PAID;
                preorder.UpdatedAt = DateTime.UtcNow;
                _preorderRepository.Update(preorder);

                await EnsureRentalPeriodAsync(preorder);
                await CreditLandlordAsync(preorder, null);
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

            if (preorder.PaymentStatus == PreorderPaymentEnum.PAID)
            {
                return ApiResponse<PreorderResultDto>.Ok(new PreorderResultDto
                {
                    PreorderId = preorder.Id,
                    RoomId = preorder.RoomId,
                    DepositAmount = preorder.DepositAmount,
                    Payment = new PaymentLinkDataDto
                    {
                        Provider = "VNPAY",
                        OrderCode = preorder.Id.ToString(),
                        Status = "PAID"
                    }
                }, "Đơn đặt cọc này đã được thanh toán");
            }

            var order = new Order
            {
                CustomerName = "Khách hàng RentMate",
                CustomerPhone = "0901234567",
                Currency = "VND",
                Amount = preorder.DepositAmount,
                Status = OrderStatusEnum.WaitingForPayment,
                PaymentMethodId = 1,
                PaymentOrderId = $"PREORDER:{preorder.Id}",
                UserId = preorder.UserId,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            await _orderRepository.AddAsync(order);
            await _unitOfWork.SaveChangesAsync();

            var vnp_Url = _configuration["VNPaySettings:VnPayUrl"] ?? "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
            var vnp_HashSecret = _configuration["VNPaySettings:VnPayHashSecret"] ?? "HCNOCVAYFBXXIQETFNDMDEYRYYUWQCGM";
            var vnp_TmnCode = _configuration["VNPaySettings:VnPayTmnCode"] ?? "454LEG2R";

            var vnPayLibrary = new VnPayLibrary();
            vnPayLibrary.AddRequestData("vnp_Version", VnPayLibrary.VERSION);
            vnPayLibrary.AddRequestData("vnp_Command", "pay");
            vnPayLibrary.AddRequestData("vnp_TmnCode", vnp_TmnCode);
            vnPayLibrary.AddRequestData("vnp_Amount", ((long)(preorder.DepositAmount * 100)).ToString());
            vnPayLibrary.AddRequestData("vnp_CurrCode", "VND");
            vnPayLibrary.AddRequestData("vnp_TxnRef", order.Id.ToString());
            vnPayLibrary.AddRequestData("vnp_OrderInfo", "Dat coc phong #" + order.Id);
            var returnUrl = PayLibUtils.GetVnpayCallbackUrl(_httpContextAccessor?.HttpContext, _configuration);
            vnPayLibrary.AddRequestData("vnp_ReturnUrl", returnUrl);
            vnPayLibrary.AddRequestData("vnp_IpAddr", PayLibUtils.GetIpAddress(_httpContextAccessor?.HttpContext));
            vnPayLibrary.AddRequestData("vnp_CreateDate", DateTime.Now.ToString("yyyyMMddHHmmss"));
            vnPayLibrary.AddRequestData("vnp_ExpireDate", DateTime.Now.AddMinutes(15).ToString("yyyyMMddHHmmss"));
            vnPayLibrary.AddRequestData("vnp_Locale", "vn");
            vnPayLibrary.AddRequestData("vnp_OrderType", "billpayment");

            string paymentUrl = vnPayLibrary.CreateRequestUrl(vnp_Url, vnp_HashSecret);

            var result = new PreorderResultDto
            {
                PreorderId = preorder.Id,
                RoomId = preorder.RoomId,
                DepositAmount = preorder.DepositAmount,
                Payment = new PaymentLinkDataDto
                {
                    Provider = "VNPAY",
                    OrderCode = order.Id.ToString(),
                    CheckoutUrl = paymentUrl,
                    Status = "PENDING"
                }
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

        public async Task CreditLandlordForPreorderAsync(Guid preorderId)
        {
            var preorder = await _preorderRepository.GetByIdAsync(preorderId);
            if (preorder == null) return;

            await CreditLandlordAsync(preorder, null);
            await _unitOfWork.SaveChangesAsync();
        }

        private async Task CreditLandlordAsync(Preorder preorder, Room? room)
        {
            var targetRoom = room ?? await _roomRepository.GetByIdAsync(preorder.RoomId);
            if (targetRoom == null) return;

            var rental = await _rentalRepository.GetByIdAsync(targetRoom.RentalId);
            if (rental == null) return;

            var credited = await WalletOperations.CreditLandlordPreorderAsync(
                _walletRepository,
                _walletTransactionRepository,
                _platformLedgerRepository,
                preorder,
                rental.OwnerId,
                targetRoom.RoomName ?? targetRoom.Title);

            if (credited)
            {
                _preorderRepository.Update(preorder);
            }
        }
    }
}
