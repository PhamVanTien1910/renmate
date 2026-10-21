using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    /// <summary>Admin user management: list/filter, detail, role and status changes.</summary>
    public interface IAdminUserManagementService
    {
        Task<ApiResponse<List<AdminUserItemDto>>> GetUsersAsync(int page, int limit, string? role, string? status, string? search);
        Task<ApiResponse<AdminUserDetailDto>> GetUserDetailAsync(Guid userId);
        Task<ApiResponse<AdminUserChangeResultDto>> UpdateUserRoleAsync(Guid userId, AdminUpdateUserRoleDto dto);
        Task<ApiResponse<AdminUserChangeResultDto>> UpdateUserStatusAsync(Guid userId, AdminUpdateUserStatusDto dto);
    }
}
