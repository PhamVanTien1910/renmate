using RentMate.Application.Dtos;
using RentMate.Application.Services.Finance;
using Microsoft.AspNetCore.Mvc;

namespace RentMate.Api.Controllers
{
    [ApiController]
    [Route("admin/finance")]
    [Route("api/admin/finance")]
    public class AdminFinanceController : ControllerBase
    {
        private readonly IAdminFinanceService _financeService;

        public AdminFinanceController(IAdminFinanceService financeService)
        {
            _financeService = financeService;
        }

        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary([FromQuery] DateTime? from = null, [FromQuery] DateTime? to = null)
        {
            var result = await _financeService.GetFinanceSummaryAsync(from, to);
            return Ok(result);
        }

        [HttpGet("pending-orders")]
        public async Task<IActionResult> GetPendingOrders([FromQuery] PendingOrdersQuery query)
        {
            var result = await _financeService.GetPendingPaymentOrdersAsync(query);
            return Ok(result);
        }

        [HttpPatch("pending-orders/{source}/{itemId:guid}/cancel")]
        public async Task<IActionResult> CancelPendingOrder(string source, Guid itemId, [FromBody] CancelPendingOrderDto dto)
        {
            var result = await _financeService.CancelPendingPaymentOrderAsync(source, itemId, dto);
            return Ok(result);
        }

        [HttpGet("reconciliation")]
        public async Task<IActionResult> GetReconciliation(
            [FromQuery] DateTime? from = null,
            [FromQuery] DateTime? to = null,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 50)
        {
            var result = await _financeService.GetFinanceReconciliationAsync(from, to, page, limit);
            return Ok(result);
        }

        [HttpPost("reconciliation/run")]
        public async Task<IActionResult> RunReconciliation([FromBody] RunReconciliationDto dto)
        {
            var result = await _financeService.RunReconciliationAsync(dto);
            return Ok(result);
        }

        [HttpGet("ledger")]
        public async Task<IActionResult> GetPlatformLedger(
            [FromQuery] DateTime? from = null,
            [FromQuery] DateTime? to = null,
            [FromQuery] string? entryType = null,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 20)
        {
            var result = await _financeService.GetPlatformLedgerAsync(from, to, entryType, page, limit);
            return Ok(result);
        }
    }
}
