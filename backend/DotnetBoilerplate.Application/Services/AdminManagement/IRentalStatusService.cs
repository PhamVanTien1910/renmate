using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    // PATCH /rentals/{id}/status — staff (any status) or the owner (visibility statuses only).
    public interface IRentalStatusService
    {
        Task<ApiResponse<AdminRentalStatusResultDto>> UpdateRentalStatusAsync(Guid rentalId, AdminUpdateRentalStatusDto dto);
    }
}
