using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Wallets;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("admin/wallets")]
    [Route("api/admin/wallets")]
    public class AdminWalletsController : ControllerBase
    {
        private readonly IAdminWalletService _adminWalletService;

        public AdminWalletsController(IAdminWalletService adminWalletService)
        {
            _adminWalletService = adminWalletService;
        }

        [HttpGet]
        public async Task<IActionResult> GetWallets(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? search = null,
            [FromQuery] decimal? minBalance = null,
            [FromQuery] decimal? maxBalance = null)
        {
            var result = await _adminWalletService.GetWalletsAsync(page, limit, search, minBalance, maxBalance);
            return Ok(result);
        }

        [HttpGet("stats")]
        public async Task<IActionResult> GetWalletStats()
        {
            var result = await _adminWalletService.GetWalletStatsAsync();
            return Ok(result);
        }

        [HttpGet("{walletId:guid}/transactions")]
        public async Task<IActionResult> GetWalletTransactions(
            Guid walletId,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 20,
            [FromQuery] string? type = null,
            [FromQuery] string? status = null)
        {
            var result = await _adminWalletService.GetWalletTransactionsAsync(walletId, page, limit, type, status);
            return Ok(result);
        }

        [HttpGet("withdrawals/pending")]
        public async Task<IActionResult> GetPendingWithdrawals([FromQuery] PendingWithdrawalQuery query)
        {
            var result = await _adminWalletService.GetPendingWithdrawalsAsync(query);
            return Ok(result);
        }

        [HttpPatch("withdrawals/{transactionId:guid}/approve")]
        public async Task<IActionResult> ApproveWithdrawal(Guid transactionId)
        {
            var result = await _adminWalletService.ApproveWithdrawalAsync(transactionId);
            return Ok(result);
        }

        [HttpPatch("withdrawals/{transactionId:guid}/reject")]
        public async Task<IActionResult> RejectWithdrawal(Guid transactionId, [FromBody] RejectWithdrawalDto? dto)
        {
            var result = await _adminWalletService.RejectWithdrawalAsync(transactionId, dto?.Reason);
            return Ok(result);
        }

        [HttpPatch("withdrawals/batch-approve")]
        public async Task<IActionResult> BatchApproveWithdrawals([FromBody] BatchWithdrawalDto dto)
        {
            var result = await _adminWalletService.BatchApproveWithdrawalsAsync(dto);
            return Ok(result);
        }

        [HttpPatch("withdrawals/batch-reject")]
        public async Task<IActionResult> BatchRejectWithdrawals([FromBody] BatchWithdrawalDto dto)
        {
            var result = await _adminWalletService.BatchRejectWithdrawalsAsync(dto);
            return Ok(result);
        }
    }
}
