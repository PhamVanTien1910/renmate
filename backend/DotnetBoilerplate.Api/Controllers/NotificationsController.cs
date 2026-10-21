using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Notifications;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("notifications")]
    [Route("api/notifications")]
    public class NotificationsController : ControllerBase
    {
        private readonly INotificationService _notificationService;

        public NotificationsController(INotificationService notificationService)
        {
            _notificationService = notificationService;
        }

        [HttpGet]
        public async Task<IActionResult> GetNotifications(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 20)
        {
            var result = await _notificationService.GetNotificationsAsync(page, limit);
            return Ok(result);
        }

        [HttpGet("unread-count")]
        public async Task<IActionResult> GetUnreadCount()
        {
            var result = await _notificationService.GetUnreadNotificationCountAsync();
            return Ok(new
            {
                success = result.Success,
                unreadCount = result.Data
            });
        }

        [HttpPatch("{id:guid}/read")]
        public async Task<IActionResult> MarkRead(Guid id)
        {
            var result = await _notificationService.MarkNotificationReadAsync(id);
            return Ok(result);
        }

        [HttpPatch("read-all")]
        public async Task<IActionResult> MarkAllRead()
        {
            var result = await _notificationService.MarkAllNotificationsReadAsync();
            return Ok(result);
        }
    }
}
