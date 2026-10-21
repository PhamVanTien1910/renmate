using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Infrastructure.Services.Common
{
    public static class NotificationFactory
    {
        public const string Unread = "UNREAD";
        public const string Read = "READ";

        public static Notification Create(Guid userId, string title, string body, string type, string relatedEntityType, Guid relatedEntityId)
        {
            return new Notification
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Title = title,
                Body = body,
                Type = type,
                Status = Unread,
                RelatedEntityType = relatedEntityType,
                RelatedEntityId = relatedEntityId,
                CreatedAt = DateTime.UtcNow
            };
        }
    }
}
