using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IRoomRepository : IBaseRepository<Room>
    {
        Task<PaginatedResult<Room>> GetPagedWithDetailsAsync(Specification<Room> spec, Func<IQueryable<Room>, IOrderedQueryable<Room>> orderBy, int page, int limit);
        Task<Room?> GetDetailAsync(Guid roomId);
        Task<List<Room>> GetWithLocationAndImagesAsync(int take);
        Task<int> CountByOwnerAsync(Guid ownerId);
    }
}
