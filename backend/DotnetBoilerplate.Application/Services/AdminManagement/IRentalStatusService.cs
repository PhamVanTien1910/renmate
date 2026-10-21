using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    /// <summary>PATCH /rentals/{id}/status — staff (any status) or the owner (visibility statuses only).</summary>
    public interface IRentalStatusService
    {
        Task<ApiResponse<AdminRentalStatusResultDto>> UpdateRentalStatusAsync(Guid rentalId, AdminUpdateRentalStatusDto dto);
    }
}
