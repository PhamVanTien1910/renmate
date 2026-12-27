using System.Linq.Expressions;
using RentMate.Domain.Entities;

namespace RentMate.Domain.Specifications.Users
{
    public class UserCreatedRangeSpecification : Specification<User>
    {
        private readonly DateTime? _fromUtc;
        private readonly DateTime? _toUtcExclusive;

        public UserCreatedRangeSpecification(DateTime? fromUtc, DateTime? toUtcExclusive)
        {
            _fromUtc = fromUtc;
            _toUtcExclusive = toUtcExclusive;
        }

        public override Expression<Func<User, bool>> ToExpression()
        {
            return u =>
                (!_fromUtc.HasValue || u.CreatedAt >= _fromUtc.Value) &&
                (!_toUtcExclusive.HasValue || u.CreatedAt < _toUtcExclusive.Value);
        }
    }
}
