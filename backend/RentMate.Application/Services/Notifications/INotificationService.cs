using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Notifications
{
    public interface INotificationService
    {
        Task<ApiResponse<List<NotificationItemDto>>> GetNotificationsAsync(int page, int limit);
        Task<ApiResponse<int>> GetUnreadNotificationCountAsync();
        Task<ApiResponse<object>> MarkNotificationReadAsync(Guid id);
        Task<ApiResponse<object>> MarkAllNotificationsReadAsync();
    }
}
