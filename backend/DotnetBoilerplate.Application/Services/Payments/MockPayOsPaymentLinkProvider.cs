using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Payments;

namespace DotnetBoilerplate.Infrastructure.Services.Payments
{
    /// <summary>
    /// Mock PayOS link provider for demo & development: returns links that land directly on the
    /// frontend's success page. Swap for a real PayOS implementation via DI.
    /// </summary>
    public class MockPayOsPaymentLinkProvider : IPaymentLinkProvider
    {
        private const string Provider = "PAYOS";
        private const string ResultPageUrl = "http://localhost:5173/payment-result";
        private const string MockQrCode = "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=PAYOS_MOCK_QR";

        public PaymentLinkDataDto CreatePreorderPayment(Guid preorderId, bool includeQrCode = true)
        {
            var orderCode = NewOrderCode();
            return new PaymentLinkDataDto
            {
                Provider = Provider,
                OrderCode = orderCode,
                CheckoutUrl = $"{ResultPageUrl}?orderCode={orderCode}&status=success&preorderId={preorderId}",
                QrCode = includeQrCode ? MockQrCode : null,
                Status = "PENDING"
            };
        }

        public PaymentLinkDataDto CreateWalletDepositPayment()
        {
            var orderCode = NewOrderCode();
            return new PaymentLinkDataDto
            {
                Provider = Provider,
                OrderCode = orderCode,
                CheckoutUrl = $"{ResultPageUrl}?orderCode={orderCode}&status=success",
                Status = "PAID"
            };
        }

        private static string NewOrderCode() => DateTime.UtcNow.Ticks.ToString()[^8..];
    }
}
