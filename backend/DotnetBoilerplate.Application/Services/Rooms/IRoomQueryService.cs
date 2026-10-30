using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Rooms
{
    // Public (tenant-facing) room browsing.
    public interface IRoomQueryService
    {
        Task<ApiResponse<List<PublicRoomItemDto>>> GetRoomsAsync(RoomFilterDto filter);
        Task<ApiResponse<RoomDetailDto>> GetRoomByIdAsync(Guid roomId);
    }
}
