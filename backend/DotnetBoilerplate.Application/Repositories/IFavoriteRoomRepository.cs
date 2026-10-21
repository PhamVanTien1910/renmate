using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IFavoriteRoomRepository : IBaseRepository<FavoriteRoom>
    {
        Task<List<FavoriteRoom>> GetByUserWithRoomAsync(Guid userId);
        Task<List<Guid>> GetRoomIdsByUserAsync(Guid userId);
        Task<FavoriteRoom?> GetAsync(Guid userId, Guid roomId);
    }
}
