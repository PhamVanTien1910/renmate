using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    /// <summary>Key/value system settings (system_settings table) with typed defaults.</summary>
    public interface ISystemSettingsService
    {
        /// <summary>GET /admin/settings (ADMIN).</summary>
        Task<ApiResponse<SystemSettingsDataDto>> GetSettingsAsync();

        /// <summary>PATCH /admin/settings (ADMIN) — partial update of known keys.</summary>
        Task<ApiResponse<SystemSettingsDataDto>> UpdateSettingsAsync(UpdateSystemSettingsDto dto);

        /// <summary>Effective settings (DB values merged over defaults) without any role check — for internal reuse
        /// (e.g. public site-config, preorder deposit / commission rules).</summary>
        Task<SystemSettingsDataDto> GetEffectiveSettingsAsync();
    }
}
