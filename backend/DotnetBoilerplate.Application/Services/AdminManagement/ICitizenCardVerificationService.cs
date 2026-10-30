using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    // Staff review of citizen card (CCCD) verifications.
    public interface ICitizenCardVerificationService
    {
        Task<ApiResponse<List<CitizenCardVerificationItemDto>>> GetVerificationsAsync(int page, int limit, string? status, string? search);
        Task<ApiResponse<CitizenCardVerificationItemDto>> ReviewAsync(Guid verificationId, ReviewCitizenCardDto dto);
    }
}
