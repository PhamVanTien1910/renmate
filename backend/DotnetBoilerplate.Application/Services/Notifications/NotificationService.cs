using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Notifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Infrastructure.Services.Common;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Services.Notifications
{
    public class NotificationService : INotificationService
    {
        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;

        public NotificationService(DataContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<NotificationItemDto>>> GetNotificationsAsync(int page, int limit)
        {
            var userId = _currentUserService.GetEffectiveUserId();

            var (items, meta) = await _context.Notifications
                .AsNoTracking()
                .Where(n => n.UserId == userId)
                .OrderByDescending(n => n.CreatedAt)
                .ToPageAsync(page, limit);

            var dtos = items.Select(n => new NotificationItemDto
            {
                Id = n.Id,
                Title = n.Title,
                Body = n.Body,
                Type = n.Type,
                Status = n.Status,
                CreatedAt = n.CreatedAt
            }).ToList();

            return ApiResponse<List<NotificationItemDto>>.Ok(dtos, pagination: meta);
        }

        public async Task<ApiResponse<int>> GetUnreadNotificationCountAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var count = await _context.Notifications
                .AsNoTracking()
                .CountAsync(n => n.UserId == userId && n.Status == NotificationFactory.Unread);

            return ApiResponse<int>.Ok(count);
        }

        public async Task<ApiResponse<object>> MarkNotificationReadAsync(Guid id)
        {
            var n = await _context.Notifications.FindAsync(id);
            if (n != null)
            {
                n.Status = NotificationFactory.Read;
                await _context.SaveChangesAsync();
            }
            return ApiResponse<object>.Ok(new { id = id.ToString(), status = NotificationFactory.Read });
        }

        public async Task<ApiResponse<object>> MarkAllNotificationsReadAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var unread = await _context.Notifications
                .Where(n => n.UserId == userId && n.Status == NotificationFactory.Unread)
                .ToListAsync();

            foreach (var n in unread)
            {
                n.Status = NotificationFactory.Read;
            }
            await _context.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { updatedCount = unread.Count });
        }
    }
}
