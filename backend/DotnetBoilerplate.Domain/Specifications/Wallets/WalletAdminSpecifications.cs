using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Wallets
{
    /// <summary>Wallet whose owner name, email or phone contains the keyword.</summary>
    public class WalletOwnerSearchSpecification : Specification<Wallet>
    {
        private readonly string _keyword;

        public WalletOwnerSearchSpecification(string keyword)
        {
            _keyword = keyword.Trim().ToLower();
        }

        public override Expression<Func<Wallet, bool>> ToExpression()
        {
            return w => w.User.FullName.ToLower().Contains(_keyword)
                || w.User.Email.ToLower().Contains(_keyword)
                || (w.User.Phone != null && w.User.Phone.Contains(_keyword));
        }
    }

    public class WalletBalanceRangeSpecification : Specification<Wallet>
    {
        private readonly decimal? _min;
        private readonly decimal? _max;

        public WalletBalanceRangeSpecification(decimal? min, decimal? max)
        {
            _min = min;
            _max = max;
        }

        public override Expression<Func<Wallet, bool>> ToExpression()
        {
            return w => (_min == null || w.Balance >= _min) && (_max == null || w.Balance <= _max);
        }
    }

    public class WalletTransactionStatusSpecification : Specification<WalletTransaction>
    {
        private readonly TransactionStatusEnum _status;

        public WalletTransactionStatusSpecification(TransactionStatusEnum status)
        {
            _status = status;
        }

        public override Expression<Func<WalletTransaction, bool>> ToExpression()
        {
            return t => t.Status == _status;
        }
    }

    public class WalletTransactionByIdsSpecification : Specification<WalletTransaction>
    {
        private readonly List<Guid> _ids;

        public WalletTransactionByIdsSpecification(IEnumerable<Guid> ids)
        {
            _ids = ids.Distinct().ToList();
        }

        public override Expression<Func<WalletTransaction, bool>> ToExpression()
        {
            return t => _ids.Contains(t.Id);
        }
    }

    /// <summary>Transactions referencing one of the given entities (e.g. refunds for payment orders).</summary>
    public class WalletTransactionByRefSpecification : Specification<WalletTransaction>
    {
        private readonly string _refType;
        private readonly List<Guid> _refIds;

        public WalletTransactionByRefSpecification(string refType, IEnumerable<Guid> refIds)
        {
            _refType = refType;
            _refIds = refIds.Distinct().ToList();
        }

        public override Expression<Func<WalletTransaction, bool>> ToExpression()
        {
            return t => t.RefType == _refType && t.RefId != null && _refIds.Contains(t.RefId.Value);
        }
    }

    public class WalletTransactionAmountRangeSpecification : Specification<WalletTransaction>
    {
        private readonly decimal? _min;
        private readonly decimal? _max;

        public WalletTransactionAmountRangeSpecification(decimal? min, decimal? max)
        {
            _min = min;
            _max = max;
        }

        public override Expression<Func<WalletTransaction, bool>> ToExpression()
        {
            return t => (_min == null || t.Amount >= _min) && (_max == null || t.Amount <= _max);
        }
    }

    /// <summary>Created in [from, to) — either bound optional; bounds must be UTC.</summary>
    public class WalletTransactionCreatedRangeSpecification : Specification<WalletTransaction>
    {
        private readonly DateTime? _from;
        private readonly DateTime? _to;

        public WalletTransactionCreatedRangeSpecification(DateTime? from, DateTime? to)
        {
            _from = from;
            _to = to;
        }

        public override Expression<Func<WalletTransaction, bool>> ToExpression()
        {
            return t => (_from == null || t.CreatedAt >= _from) && (_to == null || t.CreatedAt < _to);
        }
    }

    /// <summary>Transaction whose wallet owner name, email or phone contains the keyword, or whose description does.</summary>
    public class WalletTransactionOwnerSearchSpecification : Specification<WalletTransaction>
    {
        private readonly string _keyword;

        public WalletTransactionOwnerSearchSpecification(string keyword)
        {
            _keyword = keyword.Trim().ToLower();
        }

        public override Expression<Func<WalletTransaction, bool>> ToExpression()
        {
            return t => t.Wallet.User.FullName.ToLower().Contains(_keyword)
                || t.Wallet.User.Email.ToLower().Contains(_keyword)
                || (t.Wallet.User.Phone != null && t.Wallet.User.Phone.Contains(_keyword))
                || (t.Description != null && t.Description.ToLower().Contains(_keyword));
        }
    }
}
