using System;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Storage;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;

namespace DotnetBoilerplate.Application.Services.Upload
{
    public class UploadService : IUploadService
    {
        private static readonly Dictionary<string, string> ImageTypes = new()
        {
            [".jpg"] = "image/jpeg",
            [".jpeg"] = "image/jpeg",
            [".png"] = "image/png",
            [".gif"] = "image/gif",
            [".webp"] = "image/webp",
            [".svg"] = "image/svg+xml",
        };

        private static readonly Dictionary<string, string> DocumentTypes = new(ImageTypes)
        {
            [".pdf"] = "application/pdf",
            [".doc"] = "application/msword",
            [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            [".xls"] = "application/vnd.ms-excel",
            [".xlsx"] = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        };

        private readonly IFileStorageService _storage;
        private readonly StorageSettings _settings;

        public UploadService(IFileStorageService storage, IOptions<StorageSettings> options)
        {
            _storage = storage;
            _settings = options.Value;
        }

        public Task<ApiResponse<UploadImageResultDto>> UploadImageAsync(IFormFile? file)
        {
            return SaveImageAsync(file, "images");
        }

        public Task<ApiResponse<UploadImageResultDto>> UploadRentalImageAsync(IFormFile? file)
        {
            return SaveImageAsync(file, "images/rentals");
        }

        public async Task<ApiResponse<UploadImageResultDto>> UploadFileAsync(IFormFile? file, string folder = "documents")
        {
            if (file == null || file.Length == 0)
            {
                return ApiResponse<UploadImageResultDto>.Fail("Không có file nào được tải lên");
            }

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!DocumentTypes.TryGetValue(extension, out var contentType))
            {
                return ApiResponse<UploadImageResultDto>.Fail("Định dạng file không được hỗ trợ. Chỉ hỗ trợ PDF, Word, Excel và ảnh.");
            }
            if (file.Length > _settings.MaxFileBytes)
            {
                return ApiResponse<UploadImageResultDto>.Fail($"File vượt quá {_settings.MaxFileBytes / 1024 / 1024}MB");
            }

            var url = await StoreAsync(file, contentType, folder);
            return ApiResponse<UploadImageResultDto>.Ok(new UploadImageResultDto { Url = url }, "Tải file lên thành công");
        }

        private async Task<ApiResponse<UploadImageResultDto>> SaveImageAsync(IFormFile? file, string folder)
        {
            if (file == null || file.Length == 0)
            {
                return ApiResponse<UploadImageResultDto>.Fail("Không có file nào được tải lên");
            }

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!ImageTypes.TryGetValue(extension, out var contentType))
            {
                return ApiResponse<UploadImageResultDto>.Fail("Định dạng file không được hỗ trợ. Chỉ hỗ trợ ảnh JPG, PNG, GIF, WEBP, SVG.");
            }
            if (file.Length > _settings.MaxImageBytes)
            {
                return ApiResponse<UploadImageResultDto>.Fail($"Ảnh vượt quá {_settings.MaxImageBytes / 1024 / 1024}MB");
            }

            var url = await StoreAsync(file, contentType, folder);
            return ApiResponse<UploadImageResultDto>.Ok(new UploadImageResultDto { Url = url }, "Tải ảnh lên thành công");
        }

        private async Task<string> StoreAsync(IFormFile file, string contentType, string folder)
        {
            using var stream = file.OpenReadStream();
            return await _storage.UploadAsync(stream, file.Length, file.FileName, contentType, folder);
        }
    }
}
