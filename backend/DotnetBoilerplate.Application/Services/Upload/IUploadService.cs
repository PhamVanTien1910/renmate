using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Upload
{
    public interface IUploadService
    {
        Task<ApiResponse<UploadImageResultDto>> UploadImageAsync(IFormFile? file);

        /// <summary>Same validation as UploadImageAsync; stored under /uploads/rentals.</summary>
        Task<ApiResponse<UploadImageResultDto>> UploadRentalImageAsync(IFormFile? file);
    }
}
