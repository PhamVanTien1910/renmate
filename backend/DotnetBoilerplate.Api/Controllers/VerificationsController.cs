using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.AdminManagement;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("verifications")]
    [Route("api/verifications")]
    public class VerificationsController : ControllerBase
    {
        private readonly ICitizenCardVerificationService _citizenCardVerificationService;

        public VerificationsController(ICitizenCardVerificationService citizenCardVerificationService)
        {
            _citizenCardVerificationService = citizenCardVerificationService;
        }

        [HttpGet("citizen-cards")]
        public async Task<IActionResult> GetCitizenCards(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 20,
            [FromQuery] string? status = null,
            [FromQuery] string? search = null)
        {
            var result = await _citizenCardVerificationService.GetVerificationsAsync(page, limit, status, search);
            return Ok(result);
        }

        [HttpPatch("citizen-cards/{id:guid}/review")]
        public async Task<IActionResult> ReviewCitizenCard(Guid id, [FromBody] ReviewCitizenCardDto dto)
        {
            var result = await _citizenCardVerificationService.ReviewAsync(id, dto);
            return Ok(result);
        }
    }
}
