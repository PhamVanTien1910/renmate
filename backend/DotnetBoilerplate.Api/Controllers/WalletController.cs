using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Tenant;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("wallet")]
    [Route("api/wallet")]
    public class WalletController : ControllerBase
    {
        private readonly ITenantService _tenantService;

        public WalletController(ITenantService tenantService)
        {
            _tenantService = tenantService;
        }

        [HttpGet]
        public async Task<IActionResult> GetMyWallet()
        {
            var result = await _tenantService.GetMyWalletAsync();
            return Ok(result);
        }

        [HttpGet("transactions")]
        public async Task<IActionResult> GetTransactions(
            [FromQuery] int page = 1,
            [FromQuery] int limit = 10,
            [FromQuery] string? type = null)
        {
            var result = await _tenantService.GetWalletTransactionsAsync(page, limit, type);
            return Ok(result);
        }

        [HttpPost("deposit")]
        public async Task<IActionResult> Deposit([FromBody] WalletDepositDto dto)
        {
            var result = await _tenantService.DepositWalletAsync(dto);
            return Ok(result);
        }

        [HttpGet("verify-deposit")]
        public async Task<IActionResult> VerifyDeposit([FromQuery] string orderCode)
        {
            var result = await _tenantService.VerifyWalletDepositAsync(orderCode);
            return Ok(result);
        }
    }
}
