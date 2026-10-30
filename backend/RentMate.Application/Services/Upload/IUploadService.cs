using System.Threading.Tasks;
using RentMate.Application.Dtos;
using Microsoft.AspNetCore.Http;

namespace RentMate.Application.Services.Upload
{
    public interface IUploadService
    {
        Task<ApiResponse<UploadImageResultDto>> UploadImageAsync(IFormFile? file);

        // Same validation as UploadImageAsync; stored under images/rentals.
        Task<ApiResponse<UploadImageResultDto>> UploadRentalImageAsync(IFormFile? file);

        // Documents (PDF, Word, Excel) or images; stored under the given folder.
        Task<ApiResponse<UploadImageResultDto>> UploadFileAsync(IFormFile? file, string folder = "documents");
    }
}
