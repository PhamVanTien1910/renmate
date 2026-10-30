using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Lifestyles
{
    public interface ILifestyleService
    {
        Task<ApiResponse<LifestyleProfileDto>> GetLifestyleAsync();
        Task<ApiResponse<LifestyleProfileDto>> UpsertLifestyleAsync(LifestyleProfileDto dto);
    }
}
