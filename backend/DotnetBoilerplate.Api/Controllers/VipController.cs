using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Vip;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("vip")]
    [Route("api/vip")]
    public class VipController : ControllerBase
    {
        private readonly IVipService _vipService;

        public VipController(IVipService vipService)
        {
            _vipService = vipService;
        }

        [HttpGet("packages")]
        public async Task<IActionResult> GetActivePackages([FromQuery] string? targetRole = null)
        {
            var result = await _vipService.GetActivePackagesAsync(targetRole);
            return Ok(result);
        }

        [HttpPost("purchase")]
        public async Task<IActionResult> CreatePurchase([FromBody] VipPurchaseRequestDto dto)
        {
            var result = await _vipService.CreatePurchaseAsync(dto);
            return Ok(result);
        }

        [HttpGet("verify")]
        public async Task<IActionResult> VerifyPurchase([FromQuery] string orderCode)
        {
            var result = await _vipService.VerifyPurchaseAsync(orderCode);
            return Ok(result);
        }

        [HttpGet("my-status")]
        public async Task<IActionResult> GetMyStatus()
        {
            var result = await _vipService.GetMyStatusAsync();
            return Ok(result);
        }
    }
}
