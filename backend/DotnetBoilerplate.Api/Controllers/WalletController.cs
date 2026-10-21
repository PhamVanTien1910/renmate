using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Wallets;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("wallet")]
    [Route("api/wallet")]
    public class WalletController : ControllerBase
    {
        private readonly IWalletService _walletService;

        public WalletController(IWalletService walletService)
        {
            _walletService = walletService;
        }

        [HttpGet]
        public async Task<IActionResult> GetMyWallet()
        {
            var result = await _walletService.GetMyWalletAsync();
            return Ok(result);
        }

        [HttpGet("transactions")]
        public async Task<IActionResult> GetTransactions(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? type = null)
        {
            var result = await _walletService.GetWalletTransactionsAsync(page, limit, type);
            return Ok(result);
        }

        [HttpPost("deposit")]
        public async Task<IActionResult> Deposit([FromBody] WalletDepositDto dto)
        {
            var result = await _walletService.DepositWalletAsync(dto);
            return Ok(result);
        }

        [HttpPost("withdraw")]
        public async Task<IActionResult> Withdraw([FromBody] WalletWithdrawDto dto)
        {
            var result = await _walletService.WithdrawWalletAsync(dto);
            return Ok(result);
        }

        [HttpGet("verify-deposit")]
        public async Task<IActionResult> VerifyDeposit([FromQuery] string orderCode)
        {
            var result = await _walletService.VerifyWalletDepositAsync(orderCode);
            return Ok(result);
        }
    }
}
