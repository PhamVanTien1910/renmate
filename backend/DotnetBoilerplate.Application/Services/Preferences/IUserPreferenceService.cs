using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Preferences
{
    public interface IUserPreferenceService
    {
        Task<ApiResponse<UserPreferenceDto>> GetPreferenceAsync();
        Task<ApiResponse<UserPreferenceDto>> UpsertPreferenceAsync(UserPreferenceDto dto);
    }
}
