using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Tenant;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("notifications")]
    [Route("api/notifications")]
    public class NotificationsController : ControllerBase
    {
        private readonly ITenantService _tenantService;

        public NotificationsController(ITenantService tenantService)
        {
            _tenantService = tenantService;
        }

        [HttpGet]
        public async Task<IActionResult> GetNotifications(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 20)
        {
            var result = await _tenantService.GetNotificationsAsync(page, limit);
            return Ok(result);
        }

        [HttpGet("unread-count")]
        public async Task<IActionResult> GetUnreadCount()
        {
            var result = await _tenantService.GetUnreadNotificationCountAsync();
            return Ok(new
            {
                success = result.Success,
                unreadCount = result.Data
            });
        }

        [HttpPatch("{id:guid}/read")]
        public async Task<IActionResult> MarkRead(Guid id)
        {
            var result = await _tenantService.MarkNotificationReadAsync(id);
            return Ok(result);
        }

        [HttpPatch("read-all")]
        public async Task<IActionResult> MarkAllRead()
        {
            var result = await _tenantService.MarkAllNotificationsReadAsync();
            return Ok(result);
        }
    }
}
