using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Wallets
{
    public class WalletByUserSpecification : Specification<Wallet>
    {
        private readonly Guid _userId;

        public WalletByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<Wallet, bool>> ToExpression()
        {
            return wallet => wallet.UserId == _userId;
        }
    }
}
