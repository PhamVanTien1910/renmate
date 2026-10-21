using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IRentalRepository : IBaseRepository<Rental>
    {
        Task<PaginatedResult<Rental>> GetPagedWithDetailsAsync(Specification<Rental> spec, int page, int limit);
        Task<Rental?> GetPublicDetailAsync(Guid rentalId);
    }
}
