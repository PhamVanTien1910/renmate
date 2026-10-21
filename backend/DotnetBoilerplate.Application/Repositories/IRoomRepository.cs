using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IRoomRepository : IBaseRepository<Room>
    {
        Task<PaginatedResult<Room>> GetPagedWithDetailsAsync(Specification<Room> spec, Func<IQueryable<Room>, IOrderedQueryable<Room>> orderBy, int page, int limit);
        Task<Room?> GetDetailAsync(Guid roomId);
        Task<List<Room>> GetWithLocationAndImagesAsync(int take);
    }
}
