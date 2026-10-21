using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Messages;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("messages")]
    [Route("api/messages")]
    public class MessagesController : ControllerBase
    {
        private readonly IMessageService _messageService;

        public MessagesController(IMessageService messageService)
        {
            _messageService = messageService;
        }

        [HttpPost]
        public async Task<IActionResult> SendMessage([FromBody] SendMessageDto dto)
        {
            var result = await _messageService.SendMessageAsync(dto);
            return Ok(result);
        }

        [HttpGet("conversations")]
        public async Task<IActionResult> GetConversations()
        {
            var result = await _messageService.GetConversationsAsync();
            return Ok(result);
        }

        [HttpGet("with/{userId:guid}")]
        public async Task<IActionResult> GetThread(
            Guid userId,
            [FromQuery] int limit = 50,
            [FromQuery] string? before = null)
        {
            var result = await _messageService.GetThreadAsync(userId, limit, before);
            return Ok(result);
        }
    }
}
