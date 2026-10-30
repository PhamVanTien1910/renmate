using RentMate.Application.Dtos;
using RentMate.Application.Repositories;
using RentMate.Application.Services.VNPayOrder;
using RentMate.Application.Utils;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Domain.Specifications.Wallets;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;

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
        private readonly IUnitOfWork _unitOfWork;

        public VNPayOrderController(
            IVNPayOrderService orderService,
            IHttpContextAccessor httpContextAccessor,
            IConfiguration configuration,
            IOrderRepositoty orderRepository,
            IWalletRepository walletRepository,
            IWalletTransactionRepository transactionRepository,
            IUnitOfWork unitOfWork)
        {
            _orderService = orderService;
            _httpContextAccessor = httpContextAccessor;
            _configuration = configuration;
            _orderRepository = orderRepository;
            _walletRepository = walletRepository;
            _transactionRepository = transactionRepository;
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

            var vnp_HashSecret = _configuration["VNPaySettings:VnPayHashSecret"] ?? "";
            var vnp_SecureHash = queryString["vnp_SecureHash"].ToString();

            bool isValidSignature = vnPayLibrary.ValidateSignature(vnp_SecureHash, vnp_HashSecret);
            var vnp_ResponseCode = queryString["vnp_ResponseCode"].ToString();
            var vnp_TxnRef = queryString["vnp_TxnRef"].ToString();
            long vnp_Amount = 0;
            if (long.TryParse(queryString["vnp_Amount"], out var rawAmount))
            {
                vnp_Amount = rawAmount / 100;
            }

            if (isValidSignature && vnp_ResponseCode == "00")
            {
                if (int.TryParse(vnp_TxnRef, out int orderId))
                {
                    var order = await _orderRepository.GetByIdAsync(orderId);
                    if (order != null && order.Status != OrderStatusEnum.Success)
                    {
                        order.Status = OrderStatusEnum.Success;
                        _orderRepository.Update(order);

                        var spec = new WalletByUserSpecification(order.UserId);
                        var wallet = await _walletRepository.FristOrDefaultAsync(spec);
                        if (wallet == null)
                        {
                            wallet = new Wallet
                            {
                                Id = Guid.NewGuid(),
                                UserId = order.UserId,
                                Balance = 0,
                                CreatedAt = DateTime.UtcNow,
                                UpdatedAt = DateTime.UtcNow,
                            };
                            await _walletRepository.AddAsync(wallet);
                        }

                        wallet.Balance += vnp_Amount;
                        wallet.UpdatedAt = DateTime.UtcNow;
                        _walletRepository.Update(wallet);

                        var tx = new WalletTransaction
                        {
                            Id = Guid.NewGuid(),
                            WalletId = wallet.Id,
                            TransactionType = TransactionTypeEnum.DEPOSIT,
                            Amount = vnp_Amount,
                            Status = TransactionStatusEnum.SUCCESS,
                            Description = $"Nạp tiền qua VNPay QR (Đơn #{order.Id})",
                            CreatedAt = DateTime.UtcNow,
                            RefType = "VNPAY",
                        };
                        await _transactionRepository.AddAsync(tx);
                        await _unitOfWork.SaveChangesAsync();
                    }
                }

                return Redirect($"http://localhost:5173/payment-success?orderId={vnp_TxnRef}&amount={vnp_Amount}&status=PAID");
            }

            return Redirect($"http://localhost:5173/payment-cancel?orderId={vnp_TxnRef}&code={vnp_ResponseCode}");
        }
    }
}
