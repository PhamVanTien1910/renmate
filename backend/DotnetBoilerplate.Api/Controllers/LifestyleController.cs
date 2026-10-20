using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Tenant;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("auth")]
    [Route("api/auth")]
    public class LifestyleController : ControllerBase
    {
        private readonly ITenantService _tenantService;

        public LifestyleController(ITenantService tenantService)
        {
            _tenantService = tenantService;
        }

        [HttpGet("lifestyle")]
        public async Task<IActionResult> GetLifestyle()
        {
            var result = await _tenantService.GetLifestyleAsync();
            return Ok(result);
        }

        [HttpPut("lifestyle")]
        public async Task<IActionResult> UpsertLifestyle([FromBody] LifestyleProfileDto dto)
        {
            var result = await _tenantService.UpsertLifestyleAsync(dto);
            return Ok(result);
        }

        [HttpGet("preference")]
        public async Task<IActionResult> GetPreference()
        {
            var result = await _tenantService.GetPreferenceAsync();
            return Ok(result);
        }

        [HttpPut("preference")]
        public async Task<IActionResult> UpsertPreference([FromBody] UserPreferenceDto dto)
        {
            var result = await _tenantService.UpsertPreferenceAsync(dto);
            return Ok(result);
        }

        [HttpGet("/lifestyle/options")]
        [HttpGet("/api/lifestyle/options")]
        public IActionResult GetLifestyleOptions()
        {
            var options = new
            {
                sleep_schedules = new[] { "EARLY_BIRD", "NIGHT_OWL", "FLEXIBLE" },
                cleanliness_levels = new[] { "VERY_CLEAN", "CLEAN", "MODERATE", "RELAXED" },
                noise_tolerances = new[] { "QUIET", "MODERATE", "TOLERANT" },
                cooking_frequencies = new[] { "NEVER", "OCCASIONALLY", "DAILY" },
                guest_frequencies = new[] { "NEVER", "RARELY", "SOMETIMES", "OFTEN" },
                social_levels = new[] { "INTROVERT", "EXTROVERT", "BALANCED" }
            };
            return Ok(ApiResponse<object>.Ok(options));
        }
    }
}
