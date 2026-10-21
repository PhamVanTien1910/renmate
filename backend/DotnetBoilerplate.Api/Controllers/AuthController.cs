using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Auth;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Hosting;

namespace DotnetBoilerplate.Api.Controllers
{
    [ApiController]
    [Route("auth")]
    [Route("api/auth")]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly IWebHostEnvironment _environment;

        public AuthController(IAuthService authService, IWebHostEnvironment environment)
        {
            _authService = authService;
            _environment = environment;
        }

        [HttpPost("login")]
        public async Task<IActionResult> LoginAsync([FromBody] LoginRequestDto dto)
        {
            var result = await _authService.LoginUserAsync(dto);
            return Ok(result);
        }

        [HttpPost("register")]
        public async Task<IActionResult> RegisterAsync([FromBody] RegisterRequestDto dto)
        {
            var result = await _authService.RegisterUserAsync(dto);
            return StatusCode(StatusCodes.Status201Created, result);
        }

        [HttpPost("register-oauth")]
        public async Task<IActionResult> RegisterOAuthAsync([FromBody] RegisterRequestDto dto)
        {
            var result = await _authService.RegisterOAuthAsync(dto);
            return StatusCode(StatusCodes.Status201Created, result);
        }

        [HttpGet("me")]
        [HttpGet("profile")]
        public async Task<IActionResult> GetProfileAsync()
        {
            var user = await _authService.GetProfileAsync();
            return Ok(new { success = true, user });
        }

        [HttpPatch("profile")]
        [HttpPut("profile")]
        public async Task<IActionResult> UpdateProfileAsync([FromBody] UpdateProfileDto dto)
        {
            var user = await _authService.UpdateProfileAsync(dto);
            return Ok(new { success = true, message = "Cập nhật thông tin thành công", user });
        }

        [HttpPatch("change-password")]
        [HttpPost("change-password")]
        public async Task<IActionResult> ChangePasswordAsync([FromBody] ChangePasswordRequestDto dto)
        {
            await _authService.ChangePasswordAsync(dto);
            return Ok(new { success = true, message = "Đổi mật khẩu thành công" });
        }

        [HttpGet("suggest-password")]
        public IActionResult SuggestPassword()
        {
            var suggestedPassword = _authService.SuggestPassword();
            return Ok(new { success = true, suggestedPassword });
        }

        [HttpPost("logout")]
        public IActionResult Logout()
        {
            return Ok(new { success = true, message = "Đăng xuất thành công" });
        }

        [HttpPost("logout-all")]
        public IActionResult LogoutAll()
        {
            return Ok(new { success = true, message = "Đã đăng xuất khỏi tất cả phiên làm việc" });
        }

        [HttpPost("refresh")]
        public async Task<IActionResult> RefreshTokenAsync()
        {
            var user = await _authService.GetProfileAsync();
            return Ok(new { success = true, user });
        }

        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPasswordAsync([FromBody] ForgotPasswordRequestDto dto)
        {
            // No email sender exists: the reset link is only returned to the caller in Development
            var result = await _authService.ForgotPasswordAsync(dto, _environment.IsDevelopment());
            return Ok(result);
        }

        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPasswordAsync([FromBody] ResetPasswordRequestDto dto)
        {
            var result = await _authService.ResetPasswordAsync(dto);
            return Ok(result);
        }
    }
}
