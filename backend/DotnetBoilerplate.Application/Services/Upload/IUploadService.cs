using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Upload
{
    public interface IUploadService
    {
        Task<ApiResponse<UploadImageResultDto>> UploadImageAsync(IFormFile? file);
    }
}
