using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Tenant;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("reports")]
    [Route("api/reports")]
    public class ReportsController : ControllerBase
    {
        private readonly ITenantService _tenantService;

        public ReportsController(ITenantService tenantService)
        {
            _tenantService = tenantService;
        }

        [HttpPost]
        public async Task<IActionResult> CreateReport([FromBody] CreateReportDto dto)
        {
            var result = await _tenantService.CreateReportAsync(dto);
            return Ok(result);
        }
    }
}
