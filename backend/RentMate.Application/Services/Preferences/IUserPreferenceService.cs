using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Preferences
{
    public interface IUserPreferenceService
    {
        Task<ApiResponse<UserPreferenceDto>> GetPreferenceAsync();
        Task<ApiResponse<UserPreferenceDto>> UpsertPreferenceAsync(UserPreferenceDto dto);
    }
}
