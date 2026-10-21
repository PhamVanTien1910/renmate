using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.RentalPeriods
{
    public class RentalPeriodByRoomSpecification : Specification<RoomRentalPeriod>
    {
        private readonly Guid _roomId;

        public RentalPeriodByRoomSpecification(Guid roomId)
        {
            _roomId = roomId;
        }

        public override Expression<Func<RoomRentalPeriod, bool>> ToExpression()
        {
            return period => period.RoomId == _roomId;
        }
    }
}
