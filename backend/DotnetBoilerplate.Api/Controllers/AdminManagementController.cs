using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.AdminManagement;
using Microsoft.AspNetCore.Mvc;

namespace DotnetBoilerplate.Api.Controllers
{
    /// <summary>Admin console: user detail/role/status, dashboard stats, moderator KPIs, system settings, rental status.</summary>
    [ApiController]
    [Route("admin")]
    [Route("api/admin")]
    public class AdminManagementController : ControllerBase
    {
        private readonly IAdminUserManagementService _userManagementService;
        private readonly IAdminStatsService _statsService;
        private readonly ISystemSettingsService _systemSettingsService;
        private readonly IRentalStatusService _rentalStatusService;

        public AdminManagementController(
            IAdminUserManagementService userManagementService,
            IAdminStatsService statsService,
            ISystemSettingsService systemSettingsService,
            IRentalStatusService rentalStatusService)
        {
            _userManagementService = userManagementService;
            _statsService = statsService;
            _systemSettingsService = systemSettingsService;
            _rentalStatusService = rentalStatusService;
        }

        // ---------- Users (GET /admin/users list lives in UserController) ----------

        [HttpGet("users/{id:guid}")]
        public async Task<IActionResult> GetUserDetail(Guid id)
        {
            var result = await _userManagementService.GetUserDetailAsync(id);
            return Ok(result);
        }

        [HttpPatch("users/{id:guid}/role")]
        public async Task<IActionResult> UpdateUserRole(Guid id, [FromBody] AdminUpdateUserRoleDto dto)
        {
            var result = await _userManagementService.UpdateUserRoleAsync(id, dto);
            return Ok(result);
        }

        [HttpPatch("users/{id:guid}/status")]
        public async Task<IActionResult> UpdateUserStatus(Guid id, [FromBody] AdminUpdateUserStatusDto dto)
        {
            var result = await _userManagementService.UpdateUserStatusAsync(id, dto);
            return Ok(result);
        }

        // ---------- Stats & KPIs ----------

        [HttpGet("stats")]
        public async Task<IActionResult> GetAdminStats()
        {
            var result = await _statsService.GetAdminStatsAsync();
            return Ok(result);
        }

        [HttpGet("/rentals/stats")]
        [HttpGet("/api/rentals/stats")]
        public async Task<IActionResult> GetRentalStats()
        {
            var result = await _statsService.GetRentalStatsAsync();
            return Ok(result);
        }

        [HttpGet("moderators/kpis")]
        public async Task<IActionResult> GetModeratorKpis([FromQuery] string? from = null, [FromQuery] string? to = null)
        {
            var result = await _statsService.GetModeratorKpisAsync(from, to);
            return Ok(result);
        }

        // ---------- System settings ----------

        [HttpGet("settings")]
        public async Task<IActionResult> GetSettings()
        {
            var result = await _systemSettingsService.GetSettingsAsync();
            return Ok(result);
        }

        [HttpPatch("settings")]
        public async Task<IActionResult> UpdateSettings([FromBody] UpdateSystemSettingsDto dto)
        {
            var result = await _systemSettingsService.UpdateSettingsAsync(dto);
            return Ok(result);
        }

        // ---------- Rental status (admin, moderator or owner) ----------

        [HttpPatch("/rentals/{id:guid}/status")]
        [HttpPatch("/api/rentals/{id:guid}/status")]
        public async Task<IActionResult> UpdateRentalStatus(Guid id, [FromBody] AdminUpdateRentalStatusDto dto)
        {
            var result = await _rentalStatusService.UpdateRentalStatusAsync(id, dto);
            return Ok(result);
        }

        [HttpPost("seed-danang")]
        [HttpPost("/api/seed-danang")]
        public async Task<IActionResult> SeedDaNang([FromServices] DotnetBoilerplate.Infrastructure.Migrations.Data.DataContext context, [FromQuery] bool force = true)
        {
            await DotnetBoilerplate.Infrastructure.Migrations.Data.DatabaseSeeder.SeedAsync(context, force);
            return Ok(new { success = true, message = "Seed dữ liệu toàn bộ khu vực Đà Nẵng thành công!" });
        }
    }
}