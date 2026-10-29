using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Upload
{
    public interface IUploadService
    {
        Task<ApiResponse<UploadImageResultDto>> UploadImageAsync(IFormFile? file);

        /// <summary>Same validation as UploadImageAsync; stored under images/rentals.</summary>
        Task<ApiResponse<UploadImageResultDto>> UploadRentalImageAsync(IFormFile? file);

        /// <summary>Documents (PDF, Word, Excel) or images; stored under the given folder.</summary>
        Task<ApiResponse<UploadImageResultDto>> UploadFileAsync(IFormFile? file, string folder = "documents");
    }
}
