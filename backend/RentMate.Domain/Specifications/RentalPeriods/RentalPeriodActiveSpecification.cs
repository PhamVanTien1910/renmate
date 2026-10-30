using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.RentalPeriods
{
    public class RentalPeriodActiveSpecification : Specification<RoomRentalPeriod>
    {
        public override Expression<Func<RoomRentalPeriod, bool>> ToExpression()
        {
            return period => period.Status == RentalPeriodStatusEnum.ACTIVE;
        }
    }
}
