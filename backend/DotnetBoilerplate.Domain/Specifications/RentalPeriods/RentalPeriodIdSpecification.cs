using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.RentalPeriods
{
    public class RentalPeriodIdSpecification : Specification<RoomRentalPeriod>
    {
        private readonly Guid _id;

        public RentalPeriodIdSpecification(Guid id)
        {
            _id = id;
        }

        public override Expression<Func<RoomRentalPeriod, bool>> ToExpression()
        {
            return period => period.Id == _id;
        }
    }
}
