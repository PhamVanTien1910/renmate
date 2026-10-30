using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Payments
{
    // Creates checkout links for the payment gateway (PayOS).
    public interface IPaymentLinkProvider
    {
        PaymentLinkDataDto CreatePreorderPayment(Guid preorderId, bool includeQrCode = true);
        PaymentLinkDataDto CreateWalletDepositPayment();
    }
}
