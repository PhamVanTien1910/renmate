using DotnetBoilerplate.Domain.Entities;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Notifications
{
    public class NotificationByUserSpecification : Specification<Notification>
    {
        private readonly Guid _userId;

        public NotificationByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<Notification, bool>> ToExpression()
        {
            return notification => notification.UserId == _userId;
        }
    }
}
