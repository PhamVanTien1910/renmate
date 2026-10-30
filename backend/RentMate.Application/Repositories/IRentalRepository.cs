using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IRentalRepository : IBaseRepository<Rental>
    {
        Task<PaginatedResult<Rental>> GetPagedWithDetailsAsync(Specification<Rental> spec, int page, int limit);
        Task<Rental?> GetPublicDetailAsync(Guid rentalId);
        Task<List<Rental>> GetByOwnerAsync(Guid ownerId);
    }
}
