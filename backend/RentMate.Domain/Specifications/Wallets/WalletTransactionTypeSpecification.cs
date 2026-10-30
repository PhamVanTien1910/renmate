using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Wallets
{
    public class WalletTransactionTypeSpecification : Specification<WalletTransaction>
    {
        private readonly TransactionTypeEnum _type;

        public WalletTransactionTypeSpecification(TransactionTypeEnum type)
        {
            _type = type;
        }

        public override Expression<Func<WalletTransaction, bool>> ToExpression()
        {
            return transaction => transaction.TransactionType == _type;
        }
    }
}
