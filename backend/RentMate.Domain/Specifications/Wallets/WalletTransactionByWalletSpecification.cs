using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Wallets
{
    public class WalletTransactionByWalletSpecification : Specification<WalletTransaction>
    {
        private readonly Guid _walletId;

        public WalletTransactionByWalletSpecification(Guid walletId)
        {
            _walletId = walletId;
        }

        public override Expression<Func<WalletTransaction, bool>> ToExpression()
        {
            return transaction => transaction.WalletId == _walletId;
        }
    }
}
