using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Payloads;

namespace DotnetBoilerplate.Application.Services.Auth
{
    public interface IAuthService
    {
        Task<AuthResponseDto> LoginUserAsync(LoginRequestDto dto);
        Task<AuthResponseDto> RegisterUserAsync(RegisterRequestDto dto);
        Task<AuthResponseDto> RegisterOAuthAsync(RegisterRequestDto dto);
        Task<AuthResponseDto> RefreshTokenAsync();
        Task<UserResponseDto> GetProfileAsync(Guid? userId = null);
        Task<UserResponseDto> UpdateProfileAsync(UpdateProfileDto dto, Guid? userId = null);
        Task<bool> ChangePasswordAsync(ChangePasswordRequestDto dto, Guid? userId = null);
        string SuggestPassword();

        /// <summary>POST /auth/forgot-password. Always a generic success; Data carries the reset link only when <paramref name="includeResetLink"/> (Development).</summary>
        Task<ApiResponse<PasswordResetDebugDto?>> ForgotPasswordAsync(ForgotPasswordRequestDto dto, bool includeResetLink);

        /// <summary>POST /auth/reset-password.</summary>
        Task<ApiResponse<object?>> ResetPasswordAsync(ResetPasswordRequestDto dto);

        // Legacy compatibility
        Task<UserDto> RegisterAsync(RegistrationDto registrationDto);
        Task<TokenPayLoad> LoginAsync(TokenObtainPairDto tokenObtainPairDto);
    }
}
