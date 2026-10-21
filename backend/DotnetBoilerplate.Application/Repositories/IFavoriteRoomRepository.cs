using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IFavoriteRoomRepository : IBaseRepository<FavoriteRoom>
    {
        Task<List<FavoriteRoom>> GetWithRoomAsync(Specification<FavoriteRoom> spec);
    }
}
