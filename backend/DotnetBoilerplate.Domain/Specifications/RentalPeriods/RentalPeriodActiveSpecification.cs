using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.RentalPeriods
{
    public class RentalPeriodActiveSpecification : Specification<RoomRentalPeriod>
    {
        public override Expression<Func<RoomRentalPeriod, bool>> ToExpression()
        {
            return period => period.Status == RentalPeriodStatusEnum.ACTIVE;
        }
    }
}
