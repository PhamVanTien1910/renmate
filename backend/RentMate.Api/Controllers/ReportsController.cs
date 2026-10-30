using RentMate.Application.Dtos;
using RentMate.Application.Services.Reports;
using Microsoft.AspNetCore.Mvc;

namespace RentMate.Api.Controllers
{
    [ApiController]
    [Route("reports")]
    [Route("api/reports")]
    public class ReportsController : ControllerBase
    {
        private readonly IReportService _reportService;

        public ReportsController(IReportService reportService)
        {
            _reportService = reportService;
        }

        [HttpPost]
        public async Task<IActionResult> CreateReport([FromBody] CreateReportDto dto)
        {
            var result = await _reportService.CreateReportAsync(dto);
            return Ok(result);
        }
    }
}
