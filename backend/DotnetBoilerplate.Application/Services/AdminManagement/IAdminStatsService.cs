using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    /// <summary>Dashboard aggregates: platform stats, rental stats, moderator KPIs.</summary>
    public interface IAdminStatsService
    {
        Task<ApiResponse<AdminStatsDto>> GetAdminStatsAsync();
        Task<ApiResponse<AdminRentalStatsDto>> GetRentalStatsAsync();
        Task<ApiResponse<AdminModeratorKpiDataDto>> GetModeratorKpisAsync(string? from, string? to);
    }
}
