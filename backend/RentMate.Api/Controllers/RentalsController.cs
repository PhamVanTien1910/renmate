using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using RentMate.Application.Dtos;
using RentMate.Application.Services.Landlord;
using RentMate.Application.Services.Rentals;
using RentMate.Application.Services.Upload;
using Microsoft.AspNetCore.Mvc;

namespace RentMate.Api.Controllers
{
    [ApiController]
    [Route("rentals")]
    [Route("api/rentals")]
    public class RentalsController : ControllerBase
    {
        private readonly IRentalQueryService _rentalQueryService;
        private readonly ILandlordService _landlordService;
        private readonly IRejectionInfoService _rejectionInfoService;
        private readonly IUploadService _uploadService;

        public RentalsController(IRentalQueryService rentalQueryService, ILandlordService landlordService, IRejectionInfoService rejectionInfoService, IUploadService uploadService)
        {
            _rentalQueryService = rentalQueryService;
            _landlordService = landlordService;
            _rejectionInfoService = rejectionInfoService;
            _uploadService = uploadService;
        }

        [HttpGet("rejection-info")]
        public async Task<IActionResult> GetRejectionInfo([FromQuery] string? targetType, [FromQuery] Guid? targetId)
        {
            var result = await _rejectionInfoService.GetRejectionInfoAsync(targetType, targetId);
            return Ok(result);
        }

        // ==================== LANDLORD RENTALS MANAGEMENT ====================

        [HttpPost]
        [Consumes("multipart/form-data", "application/json")]
        public async Task<IActionResult> CreateRental()
        {
            CreateRentalDto dto;
            List<string> fileUrls = new();
            List<string> documentTypes = new();

            if (Request.HasFormContentType)
            {
                var form = await Request.ReadFormAsync();
                dto = new CreateRentalDto
                {
                    Title = form["title"].ToString(),
                    Description = form["description"].ToString(),
                    City = form["city"].ToString(),
                    District = form["district"].ToString(),
                    Address = form["address"].ToString(),
                    PropertyType = form["property_type"].ToString(),
                    AvailableRooms = int.TryParse(form["available_room"], out var ar) ? ar : 1
                };

                var imagesRaw = form["images"].ToString();
                if (!string.IsNullOrWhiteSpace(imagesRaw))
                {
                    try
                    {
                        var imgs = JsonSerializer.Deserialize<List<string>>(imagesRaw);
                        if (imgs != null) dto.Images = imgs;
                    }
                    catch { }
                }

                var types = form["document_type"].ToList();
                if (form.Files != null && form.Files.Count > 0)
                {
                    for (int i = 0; i < form.Files.Count; i++)
                    {
                        var upload = await _uploadService.UploadFileAsync(form.Files[i], "documents/rentals");
                        if (!upload.Success || upload.Data == null)
                        {
                            return BadRequest(upload);
                        }
                        fileUrls.Add(upload.Data.Url);
                        documentTypes.Add(i < types.Count ? types[i] ?? "OTHER" : "OTHER");
                    }
                }
            }
            else
            {
                using var reader = new StreamReader(Request.Body);
                var body = await reader.ReadToEndAsync();
                dto = JsonSerializer.Deserialize<CreateRentalDto>(body, new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
                      ?? new CreateRentalDto();
            }

            var result = await _landlordService.CreateRentalAsync(dto, fileUrls, documentTypes);
            return Ok(result);
        }

        [HttpGet("my-rentals")]
        public async Task<IActionResult> GetMyRentals([FromQuery] int page = 1, [FromQuery] int limit = 10, [FromQuery] string? status = null)
        {
            var result = await _landlordService.GetMyRentalsAsync(page, limit, status);
            return Ok(result);
        }

        [HttpGet("{id:guid}/landlord-documents")]
        public async Task<IActionResult> GetLandlordRentalDocuments(Guid id)
        {
            var result = await _landlordService.GetLandlordRentalDocumentsAsync(id);
            return Ok(result);
        }

        [HttpGet("dashboard")]
        public async Task<IActionResult> GetLandlordDashboardStats(
            [FromQuery] string? month = null,
            [FromQuery] string? startMonth = null,
            [FromQuery] string? endMonth = null)
        {
            var result = await _landlordService.GetLandlordDashboardStatsAsync(month, startMonth, endMonth);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpGet("performance")]
        public async Task<IActionResult> GetLandlordPerformanceMetrics(
            [FromQuery] string? month = null,
            [FromQuery] string? startMonth = null,
            [FromQuery] string? endMonth = null)
        {
            var result = await _landlordService.GetLandlordPerformanceMetricsAsync(month, startMonth, endMonth);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpGet("top-searched")]
        public async Task<IActionResult> GetTopSearchedRooms([FromQuery] int limit = 5)
        {
            var result = await _landlordService.GetTopSearchedRoomsAsync(limit);
            return Ok(new
            {
                success = true,
                data = new { rooms = result.Data }
            });
        }

        [HttpPut("{id:guid}")]
        public async Task<IActionResult> UpdateRental(Guid id, [FromBody] UpdateRentalDto dto)
        {
            var result = await _landlordService.UpdateRentalAsync(id, dto);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpDelete("{id:guid}")]
        public async Task<IActionResult> DeleteRental(Guid id)
        {
            var result = await _landlordService.DeleteRentalAsync(id);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        // ==================== PUBLIC / TENANT RENTALS ENDPOINTS ====================

        [HttpGet]
        [HttpGet("/public/rentals")]
        [HttpGet("/api/public/rentals")]
        public async Task<IActionResult> GetRentals([FromQuery] RentalFilterDto filter)
        {
            var result = await _rentalQueryService.GetRentalsAsync(filter);
            return Ok(result);
        }

        [HttpGet("{id:guid}")]
        [HttpGet("/public/rentals/{id:guid}")]
        [HttpGet("/api/public/rentals/{id:guid}")]
        public async Task<IActionResult> GetRentalById(Guid id)
        {
            // First check landlord service to get owner/location object format for landlord pages
            var landlordResult = await _landlordService.GetRentalDetailAsync(id);
            if (landlordResult.Success)
            {
                return Ok(landlordResult);
            }

            var result = await _rentalQueryService.GetRentalByIdAsync(id);
            if (!result.Success)
            {
                return NotFound(result);
            }
            return Ok(result);
        }

        [HttpGet("/public/landlord/{userId:guid}")]
        [HttpGet("/api/public/landlord/{userId:guid}")]
        public async Task<IActionResult> GetLandlordProfile(Guid userId)
        {
            var result = await _rentalQueryService.GetLandlordProfileAsync(userId);
            if (!result.Success)
            {
                return NotFound(result);
            }
            return Ok(result);
        }
    }
}
