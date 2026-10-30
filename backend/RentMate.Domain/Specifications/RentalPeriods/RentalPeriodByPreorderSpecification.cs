using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.RentalPeriods
{
    public class RentalPeriodByPreorderSpecification : Specification<RoomRentalPeriod>
    {
        private readonly Guid _preorderId;

        public RentalPeriodByPreorderSpecification(Guid preorderId)
        {
            _preorderId = preorderId;
        }

        public override Expression<Func<RoomRentalPeriod, bool>> ToExpression()
        {
            return period => period.PreorderId == _preorderId;
        }
    }
}
