using RentMate.Application.Dtos;
using RentMate.Application.Repositories;
using RentMate.Application.Services.Preorders;
using RentMate.Application.Services.VNPayOrder;
using RentMate.Application.Utils;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Domain.Specifications.Wallets;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using System;
using System.Threading.Tasks;

namespace RentMate.Api.Controllers
{
    [Route("vnpay")]
    [ApiController]
    public class VNPayOrderController : ControllerBase
    {
        private readonly IVNPayOrderService _orderService;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly IConfiguration _configuration;
        private readonly IOrderRepositoty _orderRepository;
        private readonly IWalletRepository _walletRepository;
        private readonly IWalletTransactionRepository _transactionRepository;
        private readonly IPreorderRepository _preorderRepository;
        private readonly ITenantPreorderService _preorderService;
        private readonly IUnitOfWork _unitOfWork;

        public VNPayOrderController(
            IVNPayOrderService orderService,
            IHttpContextAccessor httpContextAccessor,
            IConfiguration configuration,
            IOrderRepositoty orderRepository,
            IWalletRepository walletRepository,
            IWalletTransactionRepository transactionRepository,
            IPreorderRepository preorderRepository,
            ITenantPreorderService preorderService,
            IUnitOfWork unitOfWork)
        {
            _orderService = orderService;
            _httpContextAccessor = httpContextAccessor;
            _configuration = configuration;
            _orderRepository = orderRepository;
            _walletRepository = walletRepository;
            _transactionRepository = transactionRepository;
            _preorderRepository = preorderRepository;
            _preorderService = preorderService;
            _unitOfWork = unitOfWork;
        }

        [HttpPost("create-payment-url")]
        public async Task<IActionResult> ProcessPayment([FromBody] PaymentRequest request)
        {
            var response = await _orderService.CreateOrderWithPaymentUrl(request);
            return Ok(response);
        }

        [HttpGet("callback")]
        public async Task<IActionResult> PaymentCallback()
        {
            var queryString = Request.Query;
            var vnPayLibrary = new VnPayLibrary();

            foreach (var (key, value) in queryString)
            {
                if (!string.IsNullOrEmpty(key) && key.StartsWith("vnp_"))
                {
                    vnPayLibrary.AddResponseData(key, value.ToString());
                }
            }

            var vnp_HashSecret = _configuration["VNPaySettings:VnPayHashSecret"] ?? "HCNOCVAYFBXXIQETFNDMDEYRYYUWQCGM";
            var vnp_SecureHash = queryString["vnp_SecureHash"].ToString();

            bool isValidSignature = vnPayLibrary.ValidateSignature(vnp_SecureHash, vnp_HashSecret);
            var vnp_ResponseCode = queryString["vnp_ResponseCode"].ToString();
            var vnp_TxnRef = queryString["vnp_TxnRef"].ToString();
            long vnp_Amount = 0;
            if (long.TryParse(queryString["vnp_Amount"], out var rawAmount))
            {
                vnp_Amount = rawAmount / 100;
            }

            var frontendUrl = PayLibUtils.GetFrontendBaseUrl(HttpContext, _configuration);

            if (isValidSignature && vnp_ResponseCode == "00")
            {
                if (int.TryParse(vnp_TxnRef, out int orderId))
                {
                    var order = await _orderRepository.GetByIdAsync(orderId);
                    if (order != null && order.Status != OrderStatusEnum.Success)
                    {
                        order.Status = OrderStatusEnum.Success;
                        _orderRepository.Update(order);

                        // Xử lý nếu đây là đơn ĐẶT CỌC GIỮ PHÒNG (PREORDER)
                        if (!string.IsNullOrEmpty(order.PaymentOrderId) && order.PaymentOrderId.StartsWith("PREORDER:"))
                        {
                            var preorderIdStr = order.PaymentOrderId.Substring("PREORDER:".Length);
                            if (Guid.TryParse(preorderIdStr, out var preorderId))
                            {
                                var preorder = await _preorderRepository.GetByIdAsync(preorderId);
                                if (preorder != null)
                                {
                                    preorder.PaymentStatus = PreorderPaymentEnum.PAID;
                                    preorder.Status = PreorderStatusEnum.PENDING; // Chờ chủ trọ duyệt
                                    preorder.UpdatedAt = DateTime.UtcNow;
                                    _preorderRepository.Update(preorder);

                                    // Ghi log giao dịch ví người thuê nếu có ví
                                    var spec = new WalletByUserSpecification(order.UserId);
                                    var wallet = await _walletRepository.FristOrDefaultAsync(spec);
                                    if (wallet != null)
                                    {
                                        var tx = new WalletTransaction
                                        {
                                            Id = Guid.NewGuid(),
                                            WalletId = wallet.Id,
                                            TransactionType = TransactionTypeEnum.PAYMENT,
                                            Amount = -vnp_Amount,
                                            Status = TransactionStatusEnum.SUCCESS,
                                            Description = $"Đặt cọc phòng qua VNPay (Đơn #{order.Id})",
                                            CreatedAt = DateTime.UtcNow,
                                            RefType = "PREORDER",
                                            RefId = preorder.Id
                                        };
                                        await _transactionRepository.AddAsync(tx);
                                    }

                                    await _unitOfWork.SaveChangesAsync();
                                    await _preorderService.CreditLandlordForPreorderAsync(preorder.Id);
                                }

                                return Redirect($"{frontendUrl}/payment/payos-result?orderCode={order.Id}&status=success&preorderId={preorderId}&amount={vnp_Amount}");
                            }
                        }

                        // Mặc định: Nạp tiền vào ví
                        var walletSpec = new WalletByUserSpecification(order.UserId);
                        var userWallet = await _walletRepository.FristOrDefaultAsync(walletSpec);
                        if (userWallet == null)
                        {
                            userWallet = new Wallet
                            {
                                Id = Guid.NewGuid(),
                                UserId = order.UserId,
                                Balance = 0,
                                CreatedAt = DateTime.UtcNow,
                                UpdatedAt = DateTime.UtcNow,
                            };
                            await _walletRepository.AddAsync(userWallet);
                        }

                        userWallet.Balance += vnp_Amount;
                        userWallet.UpdatedAt = DateTime.UtcNow;
                        _walletRepository.Update(userWallet);

                        var depositTx = new WalletTransaction
                        {
                            Id = Guid.NewGuid(),
                            WalletId = userWallet.Id,
                            TransactionType = TransactionTypeEnum.DEPOSIT,
                            Amount = vnp_Amount,
                            Status = TransactionStatusEnum.SUCCESS,
                            Description = $"Nạp tiền qua VNPay QR (Đơn #{order.Id})",
                            CreatedAt = DateTime.UtcNow,
                            RefType = "VNPAY",
                        };
                        await _transactionRepository.AddAsync(depositTx);
                        await _unitOfWork.SaveChangesAsync();
                    }
                    else if (order != null && !string.IsNullOrEmpty(order.PaymentOrderId) && order.PaymentOrderId.StartsWith("PREORDER:"))
                    {
                        var preorderIdStr = order.PaymentOrderId.Substring("PREORDER:".Length);
                        return Redirect($"{frontendUrl}/payment/payos-result?orderCode={order.Id}&status=success&preorderId={preorderIdStr}&amount={vnp_Amount}");
                    }
                }

                return Redirect($"{frontendUrl}/payment-success?orderId={vnp_TxnRef}&amount={vnp_Amount}&status=PAID");
            }

            // Xử lý trường hợp hủy hoặc thanh toán không thành công
            if (int.TryParse(vnp_TxnRef, out int failOrderId))
            {
                var failOrder = await _orderRepository.GetByIdAsync(failOrderId);
                if (failOrder != null && !string.IsNullOrEmpty(failOrder.PaymentOrderId) && failOrder.PaymentOrderId.StartsWith("PREORDER:"))
                {
                    var preorderIdStr = failOrder.PaymentOrderId.Substring("PREORDER:".Length);
                    return Redirect($"{frontendUrl}/payment/payos-result?orderCode={failOrder.Id}&status=cancel&preorderId={preorderIdStr}");
                }
            }

            return Redirect($"{frontendUrl}/payment-cancel?orderId={vnp_TxnRef}&code={vnp_ResponseCode}");
        }
    }
}
