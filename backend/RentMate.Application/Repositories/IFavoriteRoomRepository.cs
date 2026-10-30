using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IFavoriteRoomRepository : IBaseRepository<FavoriteRoom>
    {
        Task<List<FavoriteRoom>> GetWithRoomAsync(Specification<FavoriteRoom> spec);
    }
}
