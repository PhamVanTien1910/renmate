using AutoMapper;
using RentMate.Application.Dtos;
using RentMate.Application.Repositories;
using RentMate.Application.Services.CurrentUser;
using RentMate.Application.Utils;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RentMate.Application.Services.VNPayOrder
{
    public class VNPayOrderService : IVNPayOrderService
    {
        private readonly IMapper _mapper;
        private readonly ICurrentUserService _currentUserService;
        private readonly IOrderRepositoty _orderRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly IConfiguration _configuration;
        private readonly string _vnp_Url;
        private readonly string _vnp_HashSecret;
        private readonly string _vnp_TmnCode;

        public VNPayOrderService(
            IMapper mapper,
            ICurrentUserService currentUserService,
            IOrderRepositoty orderRepositoty,
            IUnitOfWork unitOfWork,
            IConfiguration configuration,
            IHttpContextAccessor httpContextAccessor)
        {
            _mapper = mapper;
            _currentUserService = currentUserService;
            _orderRepository = orderRepositoty;
            _unitOfWork = unitOfWork;
            _configuration = configuration;
            _httpContextAccessor = httpContextAccessor;
            _vnp_Url = _configuration["VNPaySettings:VnPayUrl"] ?? "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
            _vnp_HashSecret = _configuration["VNPaySettings:VnPayHashSecret"] ?? "HCNOCVAYFBXXIQETFNDMDEYRYYUWQCGM";
            _vnp_TmnCode = _configuration["VNPaySettings:VnPayTmnCode"] ?? "454LEG2R";
        }

        public async Task<PaymentResponse> CreateOrderWithPaymentUrl(PaymentRequest paymentRequest)
        {
            Order order = _mapper.Map<Order>(paymentRequest) ?? new Order();
            order.CustomerName = string.IsNullOrWhiteSpace(paymentRequest.CustomerName) ? "Khách hàng RentMate" : paymentRequest.CustomerName;
            order.CustomerPhone = string.IsNullOrWhiteSpace(paymentRequest.CustomerPhone) ? "0901234567" : paymentRequest.CustomerPhone;
            order.Currency = string.IsNullOrWhiteSpace(paymentRequest.Currency) ? "VND" : paymentRequest.Currency;
            order.Amount = paymentRequest.Amount;
            order.Status = OrderStatusEnum.WaitingForPayment;
            order.PaymentMethodId = (int)PaymentMethodEnum.VNPay;
            order.UserId = _currentUserService.CurrentUserId ?? Guid.Empty;
            order.CreatedAt = DateTime.UtcNow;
            order.UpdatedAt = DateTime.UtcNow;

            await _orderRepository.AddAsync(order);
            await _unitOfWork.SaveChangesAsync();

            var returnUrl = !string.IsNullOrWhiteSpace(paymentRequest.ReturnUrl)
                ? paymentRequest.ReturnUrl
                : "http://localhost:5283/vnpay/callback";

            var vnPayLibrary = new VnPayLibrary();
            vnPayLibrary.AddRequestData("vnp_Version", VnPayLibrary.VERSION);
            vnPayLibrary.AddRequestData("vnp_Command", "pay");
            vnPayLibrary.AddRequestData("vnp_TmnCode", _vnp_TmnCode);
            vnPayLibrary.AddRequestData("vnp_Amount", (paymentRequest.Amount * 100).ToString());
            vnPayLibrary.AddRequestData("vnp_CurrCode", order.Currency);
            vnPayLibrary.AddRequestData("vnp_TxnRef", order.Id.ToString());
            vnPayLibrary.AddRequestData("vnp_OrderInfo", "Nạp tiền ví RentMate #" + order.Id);
            vnPayLibrary.AddRequestData("vnp_ReturnUrl", returnUrl);
            vnPayLibrary.AddRequestData("vnp_IpAddr", PayLibUtils.GetIpAddress(_httpContextAccessor.HttpContext));
            vnPayLibrary.AddRequestData("vnp_CreateDate", DateTime.Now.ToString("yyyyMMddHHmmss"));
            vnPayLibrary.AddRequestData("vnp_ExpireDate", DateTime.Now.AddMinutes(15).ToString("yyyyMMddHHmmss"));
            vnPayLibrary.AddRequestData("vnp_Locale", paymentRequest.Locale ?? "vn");
            vnPayLibrary.AddRequestData("vnp_OrderType", paymentRequest.OrderType ?? "billpayment");

            string paymentUrl = vnPayLibrary.CreateRequestUrl(_vnp_Url, _vnp_HashSecret);

            return new PaymentResponse
            {
                OrderId = order.Id,
                PaymentUrl = paymentUrl,
            };
        }
    }
}
