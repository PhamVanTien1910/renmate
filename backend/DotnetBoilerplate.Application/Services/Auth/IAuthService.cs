using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Payloads;

namespace DotnetBoilerplate.Application.Services.Auth
{
    public interface IAuthService
    {
        Task<AuthResponseDto> LoginUserAsync(LoginRequestDto dto);
        Task<AuthResponseDto> RegisterUserAsync(RegisterRequestDto dto);
        Task<AuthResponseDto> RegisterOAuthAsync(RegisterRequestDto dto);
        Task<UserResponseDto> GetProfileAsync(Guid? userId = null);
        Task<UserResponseDto> UpdateProfileAsync(UpdateProfileDto dto, Guid? userId = null);
        Task<bool> ChangePasswordAsync(ChangePasswordRequestDto dto, Guid? userId = null);
        string SuggestPassword();

        // Legacy compatibility
        Task<UserDto> RegisterAsync(RegistrationDto registrationDto);
        Task<TokenPayLoad> LoginAsync(TokenObtainPairDto tokenObtainPairDto);
    }
}
