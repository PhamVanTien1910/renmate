using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IRoomRepository : IBaseRepository<Room>
    {
        Task<PaginatedResult<Room>> GetAvailableRoomsAsync(RoomQuery query, int page, int limit);
        Task<Room?> GetDetailAsync(Guid roomId);
        Task<List<Room>> GetWithLocationAndImagesAsync(int take);
    }
}
