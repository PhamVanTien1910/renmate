using RentMate.Application.Dtos;

namespace RentMate.Application.Services.AdminManagement
{
    // Admin user management: list/filter, detail, role and status changes.
    public interface IAdminUserManagementService
    {
        Task<ApiResponse<List<AdminUserItemDto>>> GetUsersAsync(int page, int limit, string? role, string? status, string? search, string? createdFrom = null, string? createdTo = null);
        Task<ApiResponse<AdminUserDetailDto>> GetUserDetailAsync(Guid userId);
        Task<ApiResponse<AdminUserChangeResultDto>> UpdateUserRoleAsync(Guid userId, AdminUpdateUserRoleDto dto);
        Task<ApiResponse<AdminUserChangeResultDto>> UpdateUserStatusAsync(Guid userId, AdminUpdateUserStatusDto dto);
    }
}
