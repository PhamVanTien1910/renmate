using RentMate.Application.Dtos;
using RentMate.Application.Mapper;
using RentMate.Application.Repositories;
using RentMate.Application.Services.AdminManagement;

namespace RentMate.Application.Services.Catalog
{
    public class CatalogService : ICatalogService
    {
        private readonly IAmenityRepository _amenityRepository;
        private readonly ISystemSettingsService _systemSettingsService;

        public CatalogService(
            IAmenityRepository amenityRepository,
            ISystemSettingsService systemSettingsService)
        {
            _amenityRepository = amenityRepository;
            _systemSettingsService = systemSettingsService;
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

        public async Task<ApiResponse<object>> GetSiteConfigAsync()
        {
            var effective = await _systemSettingsService.GetEffectiveSettingsAsync();
            var banner = effective.Settings.HomeBanner;
            var layout = effective.Settings.HomeLayout;

            var config = new
            {
                siteName = "RentMate / RentMate",
                tagline = "Nền tảng tìm phòng trọ & bạn cùng phòng thông minh",
                supportEmail = "support@rentmate.vn",
                supportPhone = "1900 6868",
                version = "2.0.0",
                homeBanner = new
                {
                    enabled = banner?.Enabled ?? true,
                    title = string.IsNullOrWhiteSpace(banner?.Title) ? "Tìm Phòng Trọ & Ở Ghép Thông Minh, Dễ Dàng" : banner.Title,
                    subtitle = string.IsNullOrWhiteSpace(banner?.Subtitle) ? "Khám phá hàng ngàn phòng trọ chất lượng, căn hộ hiện đại và không gian sống lý tưởng dành riêng cho bạn." : banner.Subtitle,
                    imageUrl = string.IsNullOrWhiteSpace(banner?.ImageUrl) ? "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80" : banner.ImageUrl,
                    ctaText = string.IsNullOrWhiteSpace(banner?.CtaText) ? "Khám phá ngay" : banner.CtaText,
                    ctaLink = string.IsNullOrWhiteSpace(banner?.CtaLink) ? "/rooms" : banner.CtaLink
                },
                homeLayout = new
                {
                    sections = layout?.Sections?.Select(s => new
                    {
                        key = s.Key,
                        enabled = s.Enabled
                    }) ?? new[]
                    {
                        new { key = "hero", enabled = true },
                        new { key = "aiFeature", enabled = true },
                        new { key = "featuredRooms", enabled = true },
                        new { key = "recommendedRooms", enabled = true },
                        new { key = "popularAreas", enabled = true },
                        new { key = "whyRentMate", enabled = true }
                    }.AsEnumerable()
                },
                updatedAt = DateTime.UtcNow.ToString("o")
            };
            return ApiResponse<object>.Ok(config);
        }
    }
}
