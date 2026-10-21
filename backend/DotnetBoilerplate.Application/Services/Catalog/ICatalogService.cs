using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Catalog
{
    /// <summary>Public lookup data: amenities, room types, site configuration.</summary>
    public interface ICatalogService
    {
        Task<ApiResponse<List<AmenityItemDto>>> GetAmenitiesAsync();
        Task<ApiResponse<List<RoomTypeOptionDto>>> GetRoomTypesAsync();
        Task<ApiResponse<object>> GetSiteConfigAsync();
    }
}
