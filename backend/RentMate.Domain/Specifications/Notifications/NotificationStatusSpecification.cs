using RentMate.Domain.Entities;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Notifications
{
    public class NotificationStatusSpecification : Specification<Notification>
    {
        private readonly string _status;

        public NotificationStatusSpecification(string status)
        {
            _status = status;
        }

        public override Expression<Func<Notification, bool>> ToExpression()
        {
            return notification => notification.Status == _status;
        }
    }
}
