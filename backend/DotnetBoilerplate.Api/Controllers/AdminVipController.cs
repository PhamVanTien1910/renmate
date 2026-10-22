using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Vip;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("admin/vip")]
    [Route("api/admin/vip")]
    public class AdminVipController : ControllerBase
    {
        private readonly IAdminVipService _adminVipService;

        public AdminVipController(IAdminVipService adminVipService)
        {
            _adminVipService = adminVipService;
        }

        [HttpGet("packages")]
        public async Task<IActionResult> GetPackages(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? status = null,
            [FromQuery] string? targetRole = null,
            [FromQuery] string? search = null)
        {
            var result = await _adminVipService.GetPackagesAsync(page, limit, status, targetRole, search);
            return Ok(result);
        }

        [HttpPost("packages")]
        public async Task<IActionResult> CreatePackage([FromBody] CreateVipPackageDto dto)
        {
            var result = await _adminVipService.CreatePackageAsync(dto);
            return Ok(result);
        }

        [HttpPatch("packages/{packageId:guid}")]
        [HttpPut("packages/{packageId:guid}")]
        public async Task<IActionResult> UpdatePackage(Guid packageId, [FromBody] UpdateVipPackageDto dto)
        {
            var result = await _adminVipService.UpdatePackageAsync(packageId, dto);
            return Ok(result);
        }

        [HttpGet("purchases")]
        public async Task<IActionResult> GetPurchases([FromQuery] AdminVipPurchaseQuery query)
        {
            var result = await _adminVipService.GetPurchasesAsync(query);
            return Ok(result);
        }

        [HttpPatch("purchases/{orderId:guid}/refund")]
        public async Task<IActionResult> RefundPurchase(Guid orderId, [FromBody] RefundVipPurchaseDto dto)
        {
            var result = await _adminVipService.RefundPurchaseAsync(orderId, dto);
            return Ok(result);
        }
    }
}
