using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;

namespace DotnetBoilerplate.Application.Services.Catalog
{
    public class CatalogService : ICatalogService
    {
        private readonly IAmenityRepository _amenityRepository;

        public CatalogService(IAmenityRepository amenityRepository)
        {
            _amenityRepository = amenityRepository;
        }

        public async Task<ApiResponse<List<AmenityItemDto>>> GetAmenitiesAsync()
        {
            var amenities = await _amenityRepository.ToListAsync(orderBy: q => q.OrderBy(a => a.Name));
            return ApiResponse<List<AmenityItemDto>>.Ok(amenities.Select(a => a.ToAmenityItemDto()).ToList());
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
                version = "2.0.0",
                homeBanner = new
                {
                    enabled = true,
                    title = "Tìm Phòng Trọ & Ở Ghép Thông Minh, Dễ Dàng",
                    subtitle = "Khám phá hàng ngàn phòng trọ chất lượng, căn hộ hiện đại và không gian sống lý tưởng dành riêng cho bạn.",
                    imageUrl = "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80",
                    ctaText = "Khám phá ngay",
                    ctaLink = "/rooms"
                },
                homeLayout = new
                {
                    sections = new[]
                    {
                        new { key = "hero", enabled = true },
                        new { key = "aiFeature", enabled = true },
                        new { key = "featuredRooms", enabled = true },
                        new { key = "recommendedRooms", enabled = true },
                        new { key = "popularAreas", enabled = true },
                        new { key = "whyrentmate", enabled = true }
                    }
                },
                updatedAt = DateTime.UtcNow.ToString("o")
            };
            return Task.FromResult(ApiResponse<object>.Ok(config));
        }
    }
}
