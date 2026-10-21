using System;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Landlord;
using DotnetBoilerplate.Application.Services.Preorders;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("preorders")]
    [Route("api/preorders")]
    public class PreordersController : ControllerBase
    {
        private readonly ITenantPreorderService _preorderService;
        private readonly ILandlordService _landlordService;

        public PreordersController(ITenantPreorderService preorderService, ILandlordService landlordService)
        {
            _preorderService = preorderService;
            _landlordService = landlordService;
        }

        // ==========================================
        // LANDLORD PREORDER REQUESTS
        // ==========================================

        [HttpGet("landlord")]
        public async Task<IActionResult> GetLandlordRequests(
            [FromQuery] string? status = null,
            [FromQuery] string? search = null,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 20)
        {
            var result = await _landlordService.GetLandlordRequestsAsync(status, search, page, limit);
            return Ok(result);
        }

        [HttpPatch("{id:guid}/confirm")]
        [HttpPost("{id:guid}/confirm")]
        public async Task<IActionResult> ConfirmPreorder(Guid id)
        {
            var result = await _landlordService.ConfirmPreorderAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPatch("{id:guid}/reject")]
        [HttpPost("{id:guid}/reject")]
        public async Task<IActionResult> RejectPreorder(Guid id, [FromBody] CancelPreorderDto? body)
        {
            var result = await _landlordService.RejectPreorderAsync(id, body?.Reason);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        // ==========================================
        // TENANT PREORDERS
        // ==========================================

        [HttpPost("deposit/pay")]
        public async Task<IActionResult> CreateDepositPayment([FromBody] CreatePreorderDepositDto dto)
        {
            var result = await _preorderService.CreatePreorderDepositAsync(dto);
            return Ok(result);
        }

        [HttpGet("verify-payment")]
        public async Task<IActionResult> VerifyPayment([FromQuery] string? orderCode, [FromQuery] Guid? preorderId)
        {
            var result = await _preorderService.VerifyPreorderPaymentAsync(orderCode, preorderId);
            return Ok(result);
        }

        [HttpGet("{id:guid}/resume-payment")]
        public async Task<IActionResult> ResumePayment(Guid id)
        {
            var result = await _preorderService.ResumePreorderPaymentAsync(id);
            return Ok(result);
        }

        [HttpPatch("{id:guid}/cancel")]
        public async Task<IActionResult> CancelPreorder(Guid id, [FromBody] CancelPreorderDto? body)
        {
            var result = await _preorderService.CancelPreorderAsync(id, body?.Reason);
            return Ok(result);
        }

        [HttpGet("mine")]
        public async Task<IActionResult> GetMyPreorders(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? status = null,
            [FromQuery] string? paymentStatus = null)
        {
            var result = await _preorderService.GetMyPreordersAsync(page, limit, status, paymentStatus);
            return Ok(result);
        }
    }

    public class CancelPreorderDto
    {
        public string? Reason { get; set; }
    }
}
