using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Catalog
{
    // Public lookup data: amenities, room types, site configuration.
    public interface ICatalogService
    {
        Task<ApiResponse<List<AmenityItemDto>>> GetAmenitiesAsync();
        Task<ApiResponse<List<RoomTypeOptionDto>>> GetRoomTypesAsync();
        Task<ApiResponse<object>> GetSiteConfigAsync();
    }
}
