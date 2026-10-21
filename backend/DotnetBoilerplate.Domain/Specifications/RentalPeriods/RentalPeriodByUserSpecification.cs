using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.RentalPeriods
{
    public class RentalPeriodByUserSpecification : Specification<RoomRentalPeriod>
    {
        private readonly Guid _userId;

        public RentalPeriodByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<RoomRentalPeriod, bool>> ToExpression()
        {
            return period => period.UserId == _userId;
        }
    }
}
