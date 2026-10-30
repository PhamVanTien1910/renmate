using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Contracts
{
    // Landlord-side management of who rents / wants a room.
    public interface IRoomTenancyService
    {
        // POST /rooms/{roomId}/contracts – landlord adds a tenant (ACTIVE rental period).
        Task<ApiResponse<RoomContractCreatedDto>> CreateContractAsync(Guid roomId, CreateRoomContractDto dto);

        // GET /rooms/{roomId}/tenants – rental periods and preorders of an owned room.
        Task<ApiResponse<RoomTenantsDto>> GetRoomTenantsAsync(Guid roomId);

        // GET /rooms/search-tenants?q= – find TENANT accounts by name, email or phone.
        Task<ApiResponse<List<TenantSearchResultDto>>> SearchTenantsAsync(string? q);

        // GET /favorites/room/{roomId}/wishers – users who favorited an owned room.
        Task<ApiResponse<List<RoomWisherDto>>> GetRoomWishersAsync(Guid roomId);
    }
}
