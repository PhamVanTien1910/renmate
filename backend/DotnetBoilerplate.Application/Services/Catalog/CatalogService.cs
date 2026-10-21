using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.Catalog;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Services.Catalog
{
    public class CatalogService : ICatalogService
    {
        private readonly DataContext _context;

        public CatalogService(DataContext context)
        {
            _context = context;
        }

        public async Task<ApiResponse<List<AmenityItemDto>>> GetAmenitiesAsync()
        {
            var amenities = await _context.Amenities
                .AsNoTracking()
                .OrderBy(a => a.Name)
                .Select(a => new AmenityItemDto
                {
                    Id = a.Id,
                    Name = a.Name,
                    Icon = a.Icon
                })
                .ToListAsync();

            return ApiResponse<List<AmenityItemDto>>.Ok(amenities);
        }

        public Task<ApiResponse<List<RoomTypeOptionDto>>> GetRoomTypesAsync()
        {
            var list = new List<RoomTypeOptionDto>
            {
                new RoomTypeOptionDto { Value = "single", Label = "Phòng riêng" },
                new RoomTypeOptionDto { Value = "shared", Label = "Phòng ghép" },
                new RoomTypeOptionDto { Value = "studio", Label = "Studio" },
                new RoomTypeOptionDto { Value = "apartment", Label = "Căn hộ" }
            };
            return Task.FromResult(ApiResponse<List<RoomTypeOptionDto>>.Ok(list));
        }

        public Task<ApiResponse<object>> GetSiteConfigAsync()
        {
            var config = new
            {
                siteName = "RentMate / RentMate",
                tagline = "Nền tảng tìm phòng trọ & bạn cùng phòng thông minh",
                supportEmail = "support@rentmate.vn",
                supportPhone = "1900 6868",
                version = "2.0.0"
            };
            return Task.FromResult(ApiResponse<object>.Ok(config));
        }
    }
}
