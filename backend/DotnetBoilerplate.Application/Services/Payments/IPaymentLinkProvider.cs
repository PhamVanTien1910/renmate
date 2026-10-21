using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Payments
{
    /// <summary>Creates checkout links for the payment gateway (PayOS).</summary>
    public interface IPaymentLinkProvider
    {
        PaymentLinkDataDto CreatePreorderPayment(Guid preorderId, bool includeQrCode = true);
        PaymentLinkDataDto CreateWalletDepositPayment();
    }
}
