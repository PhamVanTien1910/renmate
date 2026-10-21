using System;
using System.IO;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.Upload
{
    public class UploadService : IUploadService
    {
        public Task<ApiResponse<UploadImageResultDto>> UploadImageAsync(IFormFile? file)
        {
            return SaveImageAsync(file, null);
        }

        public Task<ApiResponse<UploadImageResultDto>> UploadRentalImageAsync(IFormFile? file)
        {
            return SaveImageAsync(file, "rentals");
        }

        private static async Task<ApiResponse<UploadImageResultDto>> SaveImageAsync(IFormFile? file, string? subFolder)
        {
            if (file == null || file.Length == 0)
            {
                return ApiResponse<UploadImageResultDto>.Fail("Không có file nào được tải lên");
            }

            var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg" };
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

            if (Array.IndexOf(allowedExtensions, extension) < 0)
            {
                return ApiResponse<UploadImageResultDto>.Fail("Định dạng file không được hỗ trợ. Chỉ hỗ trợ ảnh JPG, PNG, GIF, WEBP, SVG.");
            }

            var uploadsDir = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads");
            if (!string.IsNullOrEmpty(subFolder))
            {
                uploadsDir = Path.Combine(uploadsDir, subFolder);
            }
            if (!Directory.Exists(uploadsDir))
            {
                Directory.CreateDirectory(uploadsDir);
            }

            var safeFileName = $"{Guid.NewGuid()}_{Path.GetFileName(file.FileName)}";
            var filePath = Path.Combine(uploadsDir, safeFileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            var relativeUrl = string.IsNullOrEmpty(subFolder)
                ? $"/uploads/{safeFileName}"
                : $"/uploads/{subFolder}/{safeFileName}";
            return ApiResponse<UploadImageResultDto>.Ok(new UploadImageResultDto { Url = relativeUrl }, "Tải ảnh lên thành công");
        }
    }
}
