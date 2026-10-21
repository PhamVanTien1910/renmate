using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Lifestyles
{
    public interface ILifestyleService
    {
        Task<ApiResponse<LifestyleProfileDto>> GetLifestyleAsync();
        Task<ApiResponse<LifestyleProfileDto>> UpsertLifestyleAsync(LifestyleProfileDto dto);
    }
}
