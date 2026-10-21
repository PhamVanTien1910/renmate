using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    /// <summary>Staff review of citizen card (CCCD) verifications.</summary>
    public interface ICitizenCardVerificationService
    {
        Task<ApiResponse<List<CitizenCardVerificationItemDto>>> GetVerificationsAsync(int page, int limit, string? status, string? search);
        Task<ApiResponse<CitizenCardVerificationItemDto>> ReviewAsync(Guid verificationId, ReviewCitizenCardDto dto);
    }
}
