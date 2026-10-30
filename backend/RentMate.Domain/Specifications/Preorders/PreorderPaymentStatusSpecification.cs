using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Preorders
{
    public class PreorderPaymentStatusSpecification : Specification<Preorder>
    {
        private readonly PreorderPaymentEnum _paymentStatus;

        public PreorderPaymentStatusSpecification(PreorderPaymentEnum paymentStatus)
        {
            _paymentStatus = paymentStatus;
        }

        public override Expression<Func<Preorder, bool>> ToExpression()
        {
            return preorder => preorder.PaymentStatus == _paymentStatus;
        }
    }
}
