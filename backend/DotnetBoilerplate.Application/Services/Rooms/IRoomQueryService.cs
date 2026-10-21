using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Rooms
{
    /// <summary>Public (tenant-facing) room browsing.</summary>
    public interface IRoomQueryService
    {
        Task<ApiResponse<List<PublicRoomItemDto>>> GetRoomsAsync(RoomFilterDto filter);
        Task<ApiResponse<RoomDetailDto>> GetRoomByIdAsync(Guid roomId);
    }
}
