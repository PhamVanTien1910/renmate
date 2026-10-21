using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Contracts
{
    /// <summary>Landlord-side management of who rents / wants a room.</summary>
    public interface IRoomTenancyService
    {
        /// <summary>POST /rooms/{roomId}/contracts – landlord adds a tenant (ACTIVE rental period).</summary>
        Task<ApiResponse<RoomContractCreatedDto>> CreateContractAsync(Guid roomId, CreateRoomContractDto dto);

        /// <summary>GET /rooms/{roomId}/tenants – rental periods and preorders of an owned room.</summary>
        Task<ApiResponse<RoomTenantsDto>> GetRoomTenantsAsync(Guid roomId);

        /// <summary>GET /rooms/search-tenants?q= – find TENANT accounts by name, email or phone.</summary>
        Task<ApiResponse<List<TenantSearchResultDto>>> SearchTenantsAsync(string? q);

        /// <summary>GET /favorites/room/{roomId}/wishers – users who favorited an owned room.</summary>
        Task<ApiResponse<List<RoomWisherDto>>> GetRoomWishersAsync(Guid roomId);
    }
}
