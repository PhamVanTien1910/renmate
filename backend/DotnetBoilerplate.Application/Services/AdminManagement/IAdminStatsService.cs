using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    // Dashboard aggregates: platform stats, rental stats, moderator KPIs.
    public interface IAdminStatsService
    {
        Task<ApiResponse<AdminStatsDto>> GetAdminStatsAsync();
        Task<ApiResponse<AdminRentalStatsDto>> GetRentalStatsAsync();
        Task<ApiResponse<AdminModeratorKpiDataDto>> GetModeratorKpisAsync(string? from, string? to);
    }
}
