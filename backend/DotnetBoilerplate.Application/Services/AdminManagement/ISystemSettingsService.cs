using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    // Key/value system settings (system_settings table) with typed defaults.
    public interface ISystemSettingsService
    {
        // GET /admin/settings (ADMIN).
        Task<ApiResponse<SystemSettingsDataDto>> GetSettingsAsync();

        // PATCH /admin/settings (ADMIN) — partial update of known keys.
        Task<ApiResponse<SystemSettingsDataDto>> UpdateSettingsAsync(UpdateSystemSettingsDto dto);

        // Effective settings (DB values over defaults) with no role check, for internal use.
        Task<SystemSettingsDataDto> GetEffectiveSettingsAsync();
    }
}
